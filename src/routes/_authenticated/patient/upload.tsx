import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { CloudUpload, FileText, Loader2, Sparkles, X } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { uploadReport } from "@/lib/patient.functions";
import { analyzeReport } from "@/lib/ai.functions";
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/patient/upload")({
  component: UploadPage,
});

type Phase = "idle" | "uploading" | "analyzing";

function UploadPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const doUpload = useServerFn(uploadReport);
  const doAnalyze = useServerFn(analyzeReport);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function pickFile(f: File | undefined) {
    if (!f) return;
    if (!ALLOWED_FILE_TYPES.includes(f.type)) {
      toast.error("Only PDF, PNG and JPG files are allowed.");
      return;
    }
    if (f.size > MAX_FILE_SIZE) {
      toast.error("File must be 10 MB or smaller.");
      return;
    }
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !title.trim() || phase !== "idle") return;

    try {
      setPhase("uploading");
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(",")[1] ?? "");
        reader.onerror = () => reject(new Error("Could not read the file."));
        reader.readAsDataURL(file);
      });

      const { reportId } = await doUpload({
        data: {
          title: title.trim(),
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          base64,
        },
      });

      setPhase("analyzing");
      toast.info("Report uploaded. AI analysis in progress…");
      try {
        await doAnalyze({ data: { reportId } });
        toast.success("AI analysis complete!");
      } catch (err) {
        console.error(err);
        toast.warning("Report saved, but AI analysis failed. You can retry from the report page.");
      }

      queryClient.invalidateQueries({ queryKey: ["patient-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["my-reports"] });
      navigate({ to: "/patient/reports/$reportId", params: { reportId } });
    } catch (err) {
      setPhase("idle");
      toast.error(err instanceof Error ? err.message : "Upload failed. Please try again.");
    }
  }

  return (
    <DashboardLayout role="patient" title="Upload Report">
      <div className="mx-auto max-w-2xl">
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="glass-card rounded-2xl p-6 md:p-8"
        >
          <h2 className="font-display text-xl font-bold text-foreground">Upload a Medical Report</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            PDF, PNG or JPG up to 10 MB. Our AI will extract the text and analyze it instantly.
          </p>

          <div className="mt-6">
            <label className="mb-1.5 block text-sm font-medium text-foreground">Report title</label>
            <input
              className="input-base"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Blood Test — June 2026"
              maxLength={150}
              required
            />
          </div>

          <div
            className={`mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition-colors ${
              dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
            }`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer.files?.[0]);
            }}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0] ?? undefined)}
            />
            {file ? (
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-6 w-6" />
                </span>
                <div className="text-left">
                  <p className="text-sm font-semibold text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setFile(null);
                  }}
                  className="ml-2 rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                  aria-label="Remove file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <CloudUpload className="h-7 w-7" />
                </span>
                <p className="mt-3 text-sm font-semibold text-foreground">
                  Drag & drop your report here, or click to browse
                </p>
                <p className="mt-1 text-xs text-muted-foreground">PDF · PNG · JPG · max 10 MB</p>
              </>
            )}
          </div>

          <button
            type="submit"
            disabled={!file || !title.trim() || phase !== "idle"}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl gradient-hero px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 disabled:opacity-50"
          >
            {phase === "idle" && (
              <>
                <Sparkles className="h-4 w-4" /> Upload & Analyze with AI
              </>
            )}
            {phase === "uploading" && (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Uploading securely…
              </>
            )}
            {phase === "analyzing" && (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> AI is analyzing your report…
              </>
            )}
          </button>

          {phase === "analyzing" && (
            <p className="mt-3 text-center text-xs text-muted-foreground">
              This usually takes 10–30 seconds. Please keep this tab open.
            </p>
          )}
        </motion.form>
      </div>
    </DashboardLayout>
  );
}
