// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { PracticeQuiz } from "./PracticeQuiz";
import { getAttempt, putAnswer } from "../../../api/client";

vi.mock("../../../api/client", () => ({
  getAttempt: vi.fn(),
  putAnswer: vi.fn(),
}));
it("recovers saved feedback after losing a response", async () => {
  const attempt = { number: 1, latest: 1, question_ids: ["q"], answers: {} };
  vi.mocked(getAttempt)
    .mockResolvedValueOnce(attempt)
    .mockResolvedValueOnce({
      ...attempt,
      answers: {
        q: {
          selection: 1,
          correct: false,
          correct_index: 0,
          answered_at: "2026-01-01T00:00:00Z",
        },
      },
    });
  vi.mocked(putAnswer).mockRejectedValueOnce(new Error("disconnected"));
  render(
    <PracticeQuiz
      id="task"
      questions={[
        {
          question: "Who schedules processes?",
          topic: "OS",
          answer: "Kernel",
          options: ["Kernel", "Browser"],
        },
      ]}
    />,
  );
  fireEvent.click(await screen.findByText("Browser"));
  expect(putAnswer).toHaveBeenCalledWith("task", 1, "q", 1);
  fireEvent.click(await screen.findByText("Reload answers"));
  expect(await screen.findByText(/Not quite/)).toBeTruthy();
  expect(screen.getByText("Browser").closest("button")?.disabled).toBe(true);
});
