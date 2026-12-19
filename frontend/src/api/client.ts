import type {
  Course,
  StudyProvider,
  StudyTask,
  StudyTaskPayload,
} from "../types/study";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

async function readErrorMessage(response: Response): Promise<string> {
  const body = await response.text();
  const fallback = `Request failed with status ${response.status}`;
  if (!body.trim()) return fallback;
  try {
    const payload = JSON.parse(body) as {
      detail?: string | Array<{ msg?: string }>;
      message?: string;
    } | null;
    if (typeof payload?.detail === "string") return payload.detail;
    if (Array.isArray(payload?.detail)) {
      return (
        payload.detail
          .map((item) => item?.msg)
          .filter((message) => typeof message === "string")
          .join(" ") || fallback
      );
    }
    return typeof payload?.message === "string" ? payload.message : fallback;
  } catch {
    return body.trimStart().startsWith("<") ? fallback : body;
  }
}

async function authenticatedFetch(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (init?.method) headers.set("X-Study-Request", "1");
  const response = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
  });
  if (response.status === 401 && !url.includes("/auth/"))
    window.dispatchEvent(new Event("session-expired"));
  return response;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await authenticatedFetch(`${API_BASE_URL}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json() as Promise<T>;
}

export function listCourses(): Promise<Course[]> {
  return request<Course[]>("/courses");
}

export function createCourse(
  payload: Pick<Course, "name" | "description">,
): Promise<Course> {
  return request<Course>("/courses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listStudyTasks(): Promise<StudyTask[]> {
  return request<StudyTask[]>("/study-tasks");
}

export function getStudyTask(taskId: string): Promise<StudyTask> {
  return request<StudyTask>(`/study-tasks/${taskId}`);
}

export function getStudyAssetUrl(taskId: string, assetId: string): string {
  return `${API_BASE_URL}/study-tasks/${encodeURIComponent(taskId)}/assets/${encodeURIComponent(assetId)}`;
}

export function createStudyTask(payload: StudyTaskPayload): Promise<StudyTask> {
  return request<StudyTask>("/study-tasks", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteStudyTask(taskId: string): Promise<void> {
  const response = await authenticatedFetch(
    `${API_BASE_URL}/study-tasks/${taskId}`,
    {
      credentials: "include",
      method: "DELETE",
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
}

export async function uploadStudyMaterial(payload: {
  file: File;
  title: string;
  prompt: string;
  provider: StudyProvider;
  output_language: "en" | "sq";
  summaryPointCount: number;
  quizQuestionCount: number;
  studyDayCount: number;
  courseId?: string;
}): Promise<StudyTask> {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("title", payload.title);
  formData.append("prompt", payload.prompt);
  formData.append("provider", payload.provider);
  formData.append("output_language",payload.output_language);
  formData.append("summary_point_count", String(payload.summaryPointCount));
  formData.append("quiz_question_count", String(payload.quizQuestionCount));
  formData.append("study_day_count", String(payload.studyDayCount));
  if (payload.courseId) {
    formData.append("course_id", payload.courseId);
  }

  const response = await authenticatedFetch(
    `${API_BASE_URL}/study-tasks/upload`,
    {
      method: "POST",
      credentials: "include",
      body: formData,
    },
  );

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return response.json() as Promise<StudyTask>;
}

export type User = { id: string; name: string; email: string };
export function getSession(): Promise<User> {
  return request<User>("/auth/me");
}
export function authenticate(
  mode: "login" | "register",
  payload: { email: string; password: string; name?: string },
): Promise<User> {
  return request<User>(`/auth/${mode}`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
export async function logout(): Promise<void> {
  const response = await authenticatedFetch(`${API_BASE_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
  if (!response.ok) throw new Error(await readErrorMessage(response));
}

import type { components } from "./generated";
export type Attempt = components["schemas"]["Attempt"];
export type Activity = components["schemas"]["Activity"];
export const recentPractice = () => request<Activity[]>("/quizzes");
export const getAttempt = (id: string, number?: number) =>
  request<Attempt>(
    "/quizzes/" + encodeURIComponent(id) + (number ? "?number=" + number : ""),
  );
export const putAnswer = (
  id: string,
  number: number,
  key: string,
  selection: number,
) =>
  request<Attempt>(
    "/quizzes/" +
      encodeURIComponent(id) +
      "/attempts/" +
      number +
      "/answers/" +
      encodeURIComponent(key),
    { method: "PUT", body: JSON.stringify({ selection }) },
  );

export type Material = components["schemas"]["Material"];
export type Evidence = components["schemas"]["Evidence"];
export const listMaterials = (id: string) =>
  request<Material[]>("/courses/" + encodeURIComponent(id) + "/materials");
export const getEvidence = (id: string) =>
  request<Record<string, Evidence>>(
    "/study-tasks/" + encodeURIComponent(id) + "/evidence",
  );
export const pageUrl = (source: Evidence) =>
  API_BASE_URL +
  "/materials/" +
  source.material_id +
  "/pages/" +
  source.page +
  "#page=" +
  source.page;
export const generateFromFiles = (
  id: string,
  data: components["schemas"]["FromMaterials"],
) =>
  request<StudyTask>("/courses/" + encodeURIComponent(id) + "/packages", {
    method: "POST",
    body: JSON.stringify(data),
  });
export async function addMaterial(
  course: string,
  file: File,
): Promise<Material> {
  const body = new FormData();
  body.append("file", file);
  const result = await authenticatedFetch(
    API_BASE_URL + "/courses/" + encodeURIComponent(course) + "/materials",
    { method: "POST", body },
  );
  if (!result.ok) throw new Error(await readErrorMessage(result));
  return result.json();
}
export async function removeMaterial(id: string) {
  const result = await authenticatedFetch(
    API_BASE_URL + "/materials/" + encodeURIComponent(id),
    { method: "DELETE" },
  );
  if (!result.ok) throw new Error(await readErrorMessage(result));
}
