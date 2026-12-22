import { useEffect, useId, useRef, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, RotateCcw, X } from "lucide-react";
import { Citation } from "./CourseMaterials";
import {
  type Evidence,
  getAttempt,
  putAnswer,
  type Attempt,
} from "../../../api/client";
import type { QuizQuestion } from "../../../types/study";

export function PracticeQuiz({
  id,
  questions,
  sources,
  language = "en",
  startAt,
}: {
  id: string;
  questions: QuizQuestion[];
  language?: "en" | "sq";
  sources?: Record<string, Evidence>;
  startAt?: number | "resume";
}) {
  const sq = language === "sq";
  const [attempt, setAttempt] = useState<Attempt>();
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [mistakes, filter] = useState(false);
  const headingId = useId();
  const progress = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const followedLink = useRef(false);
  async function load(action: Promise<Attempt>) {
    setBusy(true);
    setError("");
    try {
      setAttempt(await action);
    } catch {
      setError(
        "Could not confirm saved progress. Reload your answers before continuing.",
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load(getAttempt(id));
  }, [id]);
  useEffect(() => {
    // Follow the link once, after saved answers arrive. A save or retry must
    // leave the student at the question they are working on.
    if (
      startAt === undefined ||
      followedLink.current ||
      !attempt ||
      busy ||
      error
    )
      return;
    const index =
      typeof startAt === "number" &&
      Number.isInteger(startAt) &&
      startAt >= 1 &&
      startAt <= questions.length
        ? startAt - 1
        : attempt.question_ids.findIndex((key) => !attempt.answers[key]);
    const target = index < 0 ? progress.current : list.current?.children[index];
    if (!(target instanceof HTMLElement)) return;
    followedLink.current = true;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }, [startAt, attempt, busy, error, questions.length]);
  if (error)
    return (
      <div role="alert" className="console-error">
        {error}
        <button
          onClick={() => {
            filter(false);
            void load(getAttempt(id));
          }}
        >
          Reload answers
        </button>
      </div>
    );
  if (!attempt) return <p role="status">Loading saved answers...</p>;
  const { number, latest, answers, question_ids: keys } = attempt;
  const saved = Object.values(answers);
  const reviewing = number < latest;
  const retry = number > latest;
  const missed = saved.filter((answer) => !answer.correct).length;
  function review(n: number) {
    filter(false);
    void load(getAttempt(id, n));
  }
  return (
    <>
      <div ref={progress} className="quiz-progress" role="status" tabIndex={-1}>
        <span>
          Attempt {number} · {saved.length} of {questions.length} answered ·{" "}
          {saved.length - missed} correct{" "}
          {busy
            ? " \u00b7 Saving..."
            : retry
              ? " \u00b7 Starts with your first answer"
              : saved.length
                ? " \u00b7 Saved"
                : ""}
        </span>
        {!reviewing && saved.length > 0 && (
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={() => {
              filter(false);
              setAttempt({ ...attempt, number: latest + 1, answers: {} });
            }}
          >
            <RotateCcw size={14} />
            Start retry
          </button>
        )}
      </div>
      <div className="attempt-actions">
        {number > 1 && (
          <button disabled={busy} onClick={() => review(number - 1)}>
            {retry ? "Cancel retry" : "Previous attempt"}
          </button>
        )}
        {reviewing && (
          <button disabled={busy} onClick={() => review(number + 1)}>
            Next attempt
          </button>
        )}
        {!!missed && (
          <button
            disabled={busy}
            aria-pressed={mistakes}
            onClick={() => filter(!mistakes)}
          >
            {mistakes ? "Show all questions" : `Review mistakes (${missed})`}
          </button>
        )}
        {!reviewing && saved.length > 0 && saved.length < questions.length && (
          <button
            disabled={busy}
            onClick={() => {
              filter(false);
              requestAnimationFrame(() =>
                list.current
                  ?.querySelector<HTMLButtonElement>(
                    ".quiz-option:not(:disabled)",
                  )
                  ?.focus(),
              );
            }}
          >
            Continue studying
          </button>
        )}
      </div>
      <div ref={list} className="quiz-list">
        {questions.map((question, questionIndex) => {
          const options = question.options?.length
            ? question.options
            : [question.answer];
          const key = keys[questionIndex];
          const answer = answers[key];
          if (mistakes && (!answer || answer.correct)) return null;
          const correctOption = answer && options[answer.correct_index];
          const selectedAnswer = answer && options[answer.selection];
          const isCorrect = answer?.correct;

          return (
            <article
              key={key}
              className="quiz-card"
              tabIndex={-1}
              aria-labelledby={`${headingId}-${questionIndex}`}
            >
              <div className="quiz-question-heading">
                <span>{String(questionIndex + 1).padStart(2, "0")}</span>
                <div>
                  <small>{question.topic}</small>
                  <h4 id={`${headingId}-${questionIndex}`}>
                    {question.question.replace(/^\d+\.\s+/, "")}
                  </h4>
                </div>
              </div>
              <div className="quiz-options">
                {options.map((option, optionIndex) => {
                  const isSelected = answer?.selection === optionIndex;
                  const isCorrectOption =
                    Boolean(selectedAnswer) && option === correctOption;
                  const optionClass = [
                    "quiz-option",
                    isSelected ? "selected" : "",
                    isCorrectOption ? "correct" : "",
                    isSelected && !isCorrect ? "wrong" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <button
                      key={optionIndex}
                      className={optionClass}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={busy || reviewing || !!answer}
                      onClick={() =>
                        void load(putAnswer(id, number, key, optionIndex))
                      }
                    >
                      <span className="option-letter">
                        {String.fromCharCode(65 + optionIndex)}
                      </span>
                      <span className="option-copy">{option}</span>
                      {isCorrectOption && (
                        <Check
                          size={17}
                          className="option-result-icon"
                          aria-hidden="true"
                        />
                      )}
                      {isSelected && !isCorrect && (
                        <X
                          size={17}
                          className="option-result-icon"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
              {selectedAnswer && (
                <div
                  className={
                    isCorrect ? "feedback correct-text" : "feedback wrong-text"
                  }
                  role="status"
                >
                  {isCorrect ? (
                    <CheckCircle2 size={17} />
                  ) : (
                    <AlertTriangle size={17} />
                  )}
                  <span>
                    {isCorrect
                      ? sq
                        ? "Sakt\u00eb. T\u00eb lumt\u00eb!"
                        : "Correct. Nice work."
                      : `${sq ? "P\u00ebrgjigjja e sakt\u00eb \u00ebsht\u00eb" : "Not quite. The correct answer is"} ${correctOption}`}
                    <Citation
                      evidence={
                        sources
                          ? (sources["quiz-" + questionIndex] ?? null)
                          : undefined
                      }
                    />
                  </span>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
