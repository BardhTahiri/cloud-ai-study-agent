// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { getAttempt, putAnswer, type Attempt } from "../../../api/client";
import type { StudyTask } from "../../../types/study";
import { TaskResult } from "./TaskResult";

vi.mock("../../../api/client", () => ({
  getAttempt: vi.fn(),
  putAnswer: vi.fn(),
}));

const quiz = ["First", "Second", "Third"].map((question) => ({
  question,
  topic: "Processes",
  answer: "Kernel",
  options: ["Kernel", "Browser"],
}));
const task: StudyTask = {
  id: "course/quiz 1",
  title: "Scheduling",
  course_id: null,
  prompt: "Review scheduling",
  provider: "offline",
  summary_point_count: 1,
  quiz_question_count: quiz.length,
  study_day_count: 1,
  requested_image_count: 0,
  source_type: "text",
  source_name: null,
  status: "completed",
  progress: 100,
  result: {
    title: "Scheduling",
    quiz,
    important_topics: [],
    summary: [],
    study_plan: [],
  },
  error: null,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};
const saved = {
  selection: 0,
  correct: true,
  correct_index: 0,
  answered_at: task.updated_at,
};
const partial: Attempt = {
  number: 1,
  latest: 1,
  question_ids: ["a", "b", "c"],
  answers: { a: saved, c: { ...saved, selection: 1, correct: false } },
};
const complete = { ...partial, answers: { ...partial.answers, b: saved } };
const scroll = vi.fn();
const link = "#package/" + encodeURIComponent(task.id) + "/quiz";

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = scroll;
  vi.mocked(getAttempt).mockResolvedValue(partial);
});
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
  history.replaceState(null, "", "/");
});

it("follows a numbered link to a saved question and handles a new link while filtering", async () => {
  history.replaceState(null, "", link + "/3");
  const view = render(<TaskResult task={null} isLoading />);
  view.rerender(<TaskResult task={task} />);
  const third = await screen.findByRole("article", { name: "Third" });
  expect(document.activeElement).toBe(third);
  expect(scroll.mock.contexts).toEqual([third]);
  expect(scroll).toHaveBeenCalledWith({ block: "start" });

  fireEvent.click(screen.getByRole("button", { name: /Review mistakes/ }));
  expect(screen.queryByRole("article", { name: "First" })).toBeNull();
  history.replaceState(null, "", link + "/1");
  fireEvent(window, new HashChangeEvent("hashchange"));
  const first = await screen.findByRole("article", { name: "First" });
  expect(document.activeElement).toBe(first);
  expect(scroll).toHaveBeenCalledTimes(2);
});

it.each(["", "/0", "/99", "/invalid"])(
  "resumes at the first missing answer for /quiz%s and only scrolls once",
  async (suffix) => {
    history.replaceState(null, "", link + suffix);
    vi.mocked(putAnswer).mockResolvedValue(complete);
    render(<TaskResult task={task} />);
    const second = await screen.findByRole("article", { name: "Second" });
    expect(document.activeElement).toBe(second);
    fireEvent.click(second.querySelector("button")!);
    await screen.findByText(/3 of 3 answered/);
    fireEvent.click(screen.getByRole("button", { name: "Start retry" }));
    await screen.findByText(/0 of 3 answered/);
    expect(scroll).toHaveBeenCalledTimes(1);
  },
);

it("focuses the summary of a completed quiz after recovering from a failed load", async () => {
  history.replaceState(null, "", link);
  vi.mocked(getAttempt)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(complete);
  render(<TaskResult task={task} />);
  fireEvent.click(await screen.findByText("Reload answers"));
  await waitFor(() =>
    expect(document.activeElement?.className).toBe("quiz-progress"),
  );
  expect(scroll).toHaveBeenCalledTimes(1);
});

it("leaves focus on the Quiz tab when opened from the reader", async () => {
  render(<TaskResult task={task} />);
  const tab = screen.getByRole("tab", { name: "Quiz" });
  tab.focus();
  fireEvent.click(tab);
  await screen.findByRole("article", { name: "First" });
  expect(document.activeElement).toBe(tab);
  expect(scroll).not.toHaveBeenCalled();
});
