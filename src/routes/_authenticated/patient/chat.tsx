import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { Bot, Eraser, Loader2, SendHorizonal, Sparkles } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { clearChat, getChatHistory, sendChatMessage } from "@/lib/chat.functions";
import type { ChatMessageDto } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/patient/chat")({
  component: ChatPage,
});

const SUGGESTIONS = [
  "Summarize my latest report",
  "Which of my values are abnormal?",
  "What diet should I follow?",
  "What did my doctor recommend?",
];

function ChatPage() {
  const queryClient = useQueryClient();
  const fetchHistory = useServerFn(getChatHistory);
  const send = useServerFn(sendChatMessage);
  const clear = useServerFn(clearChat);

  const [input, setInput] = useState("");
  const [pendingUser, setPendingUser] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["chat-history"],
    queryFn: () => fetchHistory(),
  });

  const messages = (data?.messages ?? []) as ChatMessageDto[];

  const sendMutation = useMutation({
    mutationFn: (message: string) => send({ data: { message } }),
    onMutate: (message) => setPendingUser(message),
    onSettled: () => {
      setPendingUser(null);
      queryClient.invalidateQueries({ queryKey: ["chat-history"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const clearMutation = useMutation({
    mutationFn: () => clear(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["chat-history"] }),
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, pendingUser, sendMutation.isPending]);

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sendMutation.isPending) return;
    setInput("");
    sendMutation.mutate(trimmed);
  }

  return (
    <DashboardLayout role="patient" title="AI Health Assistant">
      <div className="mx-auto flex h-[calc(100vh-11rem)] max-w-3xl flex-col">
        <div className="mb-3 flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" /> Answers are grounded in your reports and doctor reviews only.
          </p>
          {messages.length > 0 && (
            <button
              onClick={() => {
                if (confirm("Clear the entire conversation?")) clearMutation.mutate();
              }}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted"
            >
              <Eraser className="h-3.5 w-3.5" /> Clear chat
            </button>
          )}
        </div>

        <div className="glass-card flex-1 overflow-y-auto rounded-2xl p-4 md:p-6">
          {isLoading ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : messages.length === 0 && !pendingUser ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl gradient-hero text-primary-foreground">
                <Bot className="h-7 w-7" />
              </span>
              <h3 className="mt-4 text-lg font-bold text-foreground">Ask about your health data</h3>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                I can explain your reports, abnormal values, and doctor recommendations in simple language.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => submit(s)}
                    className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/5"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((m) => (
                <MessageBubble key={m.id} role={m.role} content={m.content} />
              ))}
              {pendingUser && <MessageBubble role="user" content={pendingUser} />}
              {sendMutation.isPending && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Bot className="h-4 w-4" />
                  </span>
                  <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <input
            className="input-base flex-1"
            placeholder="Ask about your reports, values, diet…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            disabled={sendMutation.isPending}
          />
          <button
            type="submit"
            disabled={!input.trim() || sendMutation.isPending}
            className="flex items-center justify-center rounded-xl bg-primary px-4 text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50"
            aria-label="Send message"
          >
            <SendHorizonal className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}

function MessageBubble({ role, content }: { role: "user" | "assistant"; content: string }) {
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          {content}
        </div>
      </div>
    );
  }
  return (
    <div className="flex gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Bot className="h-4 w-4" />
      </span>
      <div className="prose prose-sm max-w-[85%] rounded-2xl rounded-tl-md bg-muted px-4 py-2.5 text-sm text-foreground prose-headings:text-foreground prose-strong:text-foreground">
        <ReactMarkdown>{content}</ReactMarkdown>
      </div>
    </div>
  );
}
