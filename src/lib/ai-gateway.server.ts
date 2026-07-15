import { GoogleGenAI } from "@google/genai";

export const DEFAULT_MODEL = "gemini-2.5-flash";

export interface GatewayContentBlock {
  type: "text" | "image_url" | "file";
  text?: string;
  image_url?: { url: string };
  file?: { filename: string; file_data: string };
}

export interface GatewayMessage {
  role: "system" | "user" | "assistant";
  content: string | GatewayContentBlock[];
}

export interface GatewayOptions {
  /** Lower = more deterministic. Use ~0.2 for structured extraction, higher for chat. */
  temperature?: number;
  /** Force the model to return raw JSON (no markdown fences, no preamble). */
  json?: boolean;
  model?: string;
  maxOutputTokens?: number;
}

export class GatewayError extends Error {
  constructor(
    public code: "FAILED" | "NO_API_KEY" | "EMPTY_RESPONSE" | "BLOCKED",
    message: string,
  ) {
    super(message);
    this.name = "GatewayError";
  }
}

/** Parses a data URL ("data:<mime>;base64,<data>") into its parts. */
function parseDataUrl(url: string): { mimeType: string; data: string } {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(url);
  if (!match) {
    throw new GatewayError("FAILED", "Expected a base64 data URL for image/file content.");
  }
  return { mimeType: match[1], data: match[2] };
}

/** Converts our provider-agnostic message content into Gemini `Part[]`. */
function toParts(content: string | GatewayContentBlock[]): Array<Record<string, unknown>> {
  if (typeof content === "string") return [{ text: content }];

  return content.map((block) => {
    if (block.type === "text") {
      return { text: block.text ?? "" };
    }
    if (block.type === "image_url") {
      const { mimeType, data } = parseDataUrl(block.image_url?.url ?? "");
      return { inlineData: { mimeType, data } };
    }
    if (block.type === "file") {
      const { mimeType, data } = parseDataUrl(block.file?.file_data ?? "");
      return { inlineData: { mimeType, data } };
    }
    return { text: "" };
  });
}

/**
 * Calls Gemini via @google/genai with proper multimodal support.
 * - `system` messages become the model's systemInstruction (not just concatenated text).
 * - `image_url` / `file` blocks are sent as real inline media (inlineData), not stringified JSON,
 *   so the model can actually see and OCR/read the attached report.
 * - assistant role is mapped to Gemini's "model" role.
 */
export async function callGateway(
  messages: GatewayMessage[],
  options: GatewayOptions = {},
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new GatewayError("NO_API_KEY", "Missing GEMINI_API_KEY in .env");
  }

  const ai = new GoogleGenAI({ apiKey });

  const systemText = messages
    .filter((m) => m.role === "system")
    .map((m) => (typeof m.content === "string" ? m.content : toParts(m.content).map((p) => p.text ?? "").join("\n")))
    .join("\n\n");

  const contents = messages
    .filter((m) => m.role !== "system")
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: toParts(m.content),
    }));

  if (contents.length === 0) {
    throw new GatewayError("FAILED", "No user/assistant messages to send.");
  }

  try {
    const response = await ai.models.generateContent({
      model: options.model ?? DEFAULT_MODEL,
      contents,
      config: {
        ...(systemText ? { systemInstruction: systemText } : {}),
        temperature: options.temperature ?? 0.4,
        maxOutputTokens: options.maxOutputTokens ?? 8192,
        ...(options.json ? { responseMimeType: "application/json" } : {}),
      },
    });

    const blockReason = response.promptFeedback?.blockReason;
    if (blockReason) {
      throw new GatewayError("BLOCKED", `The request was blocked by the model provider (${blockReason}).`);
    }

    const text = response.text;
    if (!text || !text.trim()) {
      throw new GatewayError("EMPTY_RESPONSE", "The AI model returned an empty response. Please try again.");
    }

    return text;
  } catch (err) {
    if (err instanceof GatewayError) throw err;
    const message = err instanceof Error ? err.message : "Unknown error calling the AI model.";
    throw new GatewayError("FAILED", message);
  }
}

/**
 * Extracts a JSON object from a model response, tolerating markdown code fences
 * and any stray preamble/postamble text the model may add around the JSON.
 */
export function extractJson<T>(text: string): T {
  let cleaned = text.trim();

  // Strip ```json ... ``` or ``` ... ``` fences anywhere in the string.
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(cleaned);
  if (fenced) {
    cleaned = fenced[1].trim();
  }

  // Fall back to slicing between the first "{" and the last "}" in case the
  // model added commentary before/after the JSON object.
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new GatewayError(
      "FAILED",
      "The AI model did not return valid JSON. Please try analyzing this report again.",
    );
  }
}
