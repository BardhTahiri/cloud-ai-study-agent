// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { getAttempt, recentPractice, type Attempt } from "../../../api/client";
import { RecentPractice } from "./RecentPractice";

vi.mock("../../../api/client", () => ({
  recentPractice: vi.fn(),
  getAttempt: vi.fn(),
}));
vi.mock("../../../shared/ui/LightField", () => ({ LightField: () => null }));

const updated_at = "2026-01-01T00:00:00Z";
const activity = [
  {
    task_id: "finished",
    title: "A completed quiz",
    number: 1,
    answered: 3,
    total: 3,
    updated_at,
  },
  {
    task_id: "course/a b",
    title: "In progress",
    number: 2,
    answered: 2,
    total: 3,
    updated_at,
  },
];
const props = {
  tasks: activity.map((a) => ({
    id: a.task_id,
    status: "completed" as const,
    source_type: "pdf",
    course_id: "course",
  })),
  courses: [
    {
      id: "course",
      name: "Operating systems",
      description: "",
      created_at: updated_at,
    },
  ],
  loading: false,
  name: "Mira",
  onCreate: vi.fn(),
};
const saved = {
  selection: 0,
  correct: true,
  correct_index: 0,
  answered_at: updated_at,
};
const attempt: Attempt = {
  number: 2,
  latest: 2,
  question_ids: ["a", "b", "c"],
  answers: { a: saved, c: saved },
};
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  history.replaceState(null, "", "/");
});

it("selects an incomplete attempt and resumes at a gap even if later answers are saved", async () => {
  vi.mocked(recentPractice).mockResolvedValue(activity);
  vi.mocked(getAttempt).mockResolvedValue(attempt);
  render(<RecentPractice {...props} />);
  const gap = await screen.findByRole("button", {
    name: "Question 2, unanswered",
  });
  expect(gap.getAttribute("aria-current")).toBe("step");
  expect(
    screen
      .getByRole("link", { name: "Continue studying" })
      .getAttribute("href"),
  ).toBe("#package/course%2Fa%20b/quiz");
  expect(getAttempt).toHaveBeenCalledWith("course/a b");
  fireEvent.click(screen.getByRole("button", { name: "Question 3, answered" }));
  expect(location.hash).toBe("#package/course%2Fa%20b/quiz/3");
});

it("keeps the quiz accessible when a map request fails and supports retry", async () => {
  vi.mocked(recentPractice).mockResolvedValue(activity);
  vi.mocked(getAttempt)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(attempt);
  render(<RecentPractice {...props} />);
  const retry = await screen.findByText("Retry map");
  expect(screen.getByRole("link", { name: "Continue studying" })).toBeTruthy();
  fireEvent.click(retry);
  expect(
    await screen.findByRole("button", { name: "Question 1, answered" }),
  ).toBeTruthy();
});

it("does not replace a newer selection with a late response", async () => {
  let resolve!: (value: Attempt) => void;
  const late = new Promise<Attempt>((done) => {
    resolve = done;
  });
  vi.mocked(recentPractice).mockResolvedValue(activity);
  vi.mocked(getAttempt)
    .mockReturnValueOnce(late)
    .mockResolvedValueOnce({
      ...attempt,
      number: 1,
      latest: 1,
      answers: { a: saved, b: saved, c: saved },
    });
  render(<RecentPractice {...props} />);
  fireEvent.click(
    await screen.findByRole("button", { name: /A completed quiz/ }),
  );
  await screen.findByRole("button", { name: "Question 2, answered" });
  resolve(attempt);
  await late;
  expect(
    screen.getByRole("link", { name: "Review quiz" }).getAttribute("href"),
  ).toBe("#package/finished/quiz");
  expect(
    screen.queryByRole("button", { name: "Question 2, unanswered" }),
  ).toBeNull();
});

it("pages through a 30-question quiz while keeping absolute question links", async () => {
  const ids = Array.from({ length: 30 }, (_, i) => "q" + i);
  vi.mocked(recentPractice).mockResolvedValue([
    { ...activity[1], answered: 25, total: 30 },
  ]);
  vi.mocked(getAttempt).mockResolvedValue({
    ...attempt,
    question_ids: ids,
    answers: Object.fromEntries(ids.slice(0, 25).map((key) => [key, saved])),
  });
  render(<RecentPractice {...props} />);
  const previous = await screen.findByRole("button", {
    name: "Previous questions",
  });
  expect(
    screen
      .getByRole("button", { name: "Question 26, unanswered" })
      .getAttribute("aria-current"),
  ).toBe("step");
  fireEvent.click(previous);
  fireEvent.click(
    screen.getByRole("button", { name: "Question 13, answered" }),
  );
  expect(location.hash).toBe("#package/course%2Fa%20b/quiz/13");
});

it("offers creation without inventing activity or loading any attempts", async () => {
  vi.mocked(recentPractice).mockResolvedValue([]);
  render(<RecentPractice {...props} tasks={[]} />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Create a package" }),
  );
  expect(props.onCreate).toHaveBeenCalledOnce();
  expect(getAttempt).not.toHaveBeenCalled();
});
