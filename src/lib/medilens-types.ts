// Client-safe shared types for MediLens.

export type AppRole = "patient" | "doctor" | "admin";

export type ReportStatus =
  | "uploaded"
  | "processing"
  | "ai_completed"
  | "doctor_reviewed"
  | "rejected";

export interface MeContext {
  userId: string;
  role: AppRole;
  profile: {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    avatar_url: string | null;
    specialization: string | null;
    date_of_birth: string | null;
    gender: string | null;
  } | null;
}

export interface MedicalParameter {
  name: string;
  value: string;
  unit: string;
  normal_range: string;
  status: "normal" | "high" | "low" | "abnormal";
}

export interface AiAnalysisDto {
  id: string;
  report_id: string;
  ocr_text: string | null;
  summary: string | null;
  detected_conditions: string[];
  abnormal_values: { name: string; value: string; expected: string; note: string }[];
  parameters: MedicalParameter[];
  severity: string | null;
  risk_level: string | null;
  explanation: string | null;
  diet_suggestions: string[];
  lifestyle_suggestions: string[];
  next_steps: string[];
  disclaimer: string | null;
  created_at: string;
}

export interface ReportDto {
  id: string;
  patient_id: string;
  doctor_id: string | null;
  title: string;
  file_path: string;
  file_type: string;
  file_size: number;
  status: ReportStatus;
  created_at: string;
  updated_at: string;
  patient_name?: string;
  doctor_name?: string;
}

export interface DoctorReviewDto {
  id: string;
  report_id: string;
  doctor_id: string;
  diagnosis: string;
  medicines: string | null;
  recommendations: string | null;
  diet_plan: string | null;
  follow_up_date: string | null;
  status: string;
  created_at: string;
  doctor_name?: string;
}

export interface NotificationDto {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  created_at: string;
}

export interface ChatMessageDto {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
}

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  uploaded: "Uploaded",
  processing: "Processing",
  ai_completed: "AI Completed",
  doctor_reviewed: "Doctor Reviewed",
  rejected: "Rejected",
};

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
];

export const MEDICAL_DISCLAIMER =
  "This AI-generated analysis is for informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always consult a qualified healthcare provider about your medical condition.";
