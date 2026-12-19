export type Course = {
  id: string;
  name: string;
  description: string;
  created_at: string;
};

export type StudyProvider = "free" | "codex" | "offline";

export type QuizQuestion = {
  question: string;
  answer: string;
  topic: string;
  options?: string[];
  correct_option?: string;
};

export type StudyPlanDay = {
  day: number;
  focus: string;
  tasks: string[];
};

export type OverviewImage = {
  asset_id: string;
  caption: string;
  relevance: string;
  page_number: number;
};

export type StudyResult = {
  title: string;
  important_topics: string[];
  summary: string[];
  quiz: QuizQuestion[];
  study_plan: StudyPlanDay[];
  overview_images?: OverviewImage[];
  generation?: {
    tier: "offline" | "free" | "codex";
    provider: string;
    model: string;
    fallback_reason?: string | null;
  };
};

export type StudyTask = {
  id: string;
  title: string;
  course_id: string | null;
  prompt: string;
  provider: StudyProvider | null;
  output_language?: "en" | "sq";
  summary_point_count: number;
  quiz_question_count: number;
  study_day_count: number;
  requested_image_count: number;
  source_type: string;
  source_name: string | null;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  result: StudyResult | null;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type StudyTaskPayload = {
  title: string;
  course_id?: string;
  prompt: string;
  provider: StudyProvider;
  output_language?: "en" | "sq";
  summary_point_count: number;
  quiz_question_count: number;
  study_day_count: number;
  material_text: string;
  source_type: "prompt" | "text" | "pdf";
  source_name?: string;
};
