import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, RotateCcw, X } from "lucide-react";

// The public example is a short, hand-authored quiz. It never opens a private attempt.
const questions = [
  {
    prompt: "What makes cloud resources elastic?",
    options: [
      "A fixed server capacity",
      "Scaling with demand",
      "A longer billing cycle",
    ],
    correct: 1,
    feedback: "Capacity can grow when demand rises and shrink when it falls.",
  },
  {
    prompt: "Which action is an example of on-demand access?",
    options: [
      "Starting a server when you need it",
      "Waiting for a new computer to arrive",
      "Replacing a broken drive",
    ],
    correct: 0,
    feedback:
      "You can request resources directly without waiting for hardware to arrive.",
  },
  {
    prompt: "Which resource stores a PDF between sessions?",
    options: ["Processor time", "Network bandwidth", "Persistent storage"],
    correct: 2,
    feedback:
      "Persistent storage keeps a file even after the program that created it stops.",
  },
  {
    prompt: "What does resource pooling let a provider do?",
    options: [
      "Publish everyone’s files",
      "Allocate shared infrastructure to different users",
      "Keep every server idle",
    ],
    correct: 1,
    feedback:
      "A provider can assign capacity from a common pool while isolating each user’s data.",
  },
  {
    prompt: "What is the job of a task queue?",
    options: [
      "Hold work until a worker is available",
      "Grade a quiz answer",
      "Render a PDF on screen",
    ],
    correct: 0,
    feedback:
      "A queue separates submitting a task from the work of processing it.",
  },
  {
    prompt:
      "What can keep processing a submitted task after you close the tab?",
    options: [
      "A browser cookie",
      "The text on the page",
      "A background worker",
    ],
    correct: 2,
    feedback: "A server-side worker can run independently of the browser.",
  },
  {
    prompt: "Exam week traffic doubles. Which response adds capacity?",
    options: [
      "Stopping active servers",
      "Starting more servers",
      "Reducing the storage limit",
    ],
    correct: 1,
    feedback:
      "Adding servers distributes the extra requests across more machines.",
  },
  {
    prompt: "Traffic returns to normal. What could an elastic system do?",
    options: [
      "Release unused capacity",
      "Delete the students’ files",
      "Block new requests",
    ],
    correct: 0,
    feedback:
      "Releasing unused capacity lets the service match its resources to current demand.",
  },
];

export function usePracticeExample() {
  const [index, select] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() =>
    questions.map(() => null),
  );
  const answered = answers.map((answer) => answer !== null);
  const count = answered.filter(Boolean).length;
  const next = answered.findIndex((done) => !done);
  return {
    index,
    select,
    answered,
    count,
    current: next === -1 ? 0 : next,
    complete: count === questions.length,
    answer: answers[index],
    choose(option: number) {
      setAnswers((previous) =>
        previous.map((value, i) => (i === index ? option : value)),
      );
    },
    reset() {
      setAnswers(questions.map(() => null));
      select(0);
    },
  };
}

export function PracticeExample({
  quiz,
}: {
  quiz: ReturnType<typeof usePracticeExample>;
}) {
  const { index, answer, select } = quiz;
  const question = questions[index];
  const last = index === questions.length - 1;
  return (
    <div className="practice-example">
      <div className="example-count">
        <span>
          Question {index + 1} of {questions.length}
        </span>
        <span>{quiz.count} answered</span>
      </div>
      <h3 aria-live="polite">{question.prompt}</h3>
      <div className="preview-answers">
        {question.options.map((text, i) => (
          <button
            key={i}
            className={
              answer === i
                ? i === question.correct
                  ? "correct"
                  : "incorrect"
                : ""
            }
            aria-pressed={answer === i}
            onClick={() => quiz.choose(i)}
          >
            <span>
              {answer === i ? (
                i === question.correct ? (
                  <Check size={14} />
                ) : (
                  <X size={14} />
                )
              ) : (
                String.fromCharCode(65 + i)
              )}
            </span>
            {text}
          </button>
        ))}
      </div>
      <div className="example-feedback" role="status">
        {answer === null
          ? "Choose an answer. This example resets when you leave the page."
          : (question.correct === answer ? "Correct. " : "Try again. ") +
            question.feedback}
      </div>
      <div className="example-actions">
        <button disabled={!index} onClick={() => select(index - 1)}>
          <ArrowLeft size={16} />
          Previous
        </button>
        {last && quiz.complete ? (
          <button onClick={quiz.reset}>
            <RotateCcw size={15} />
            Start again
          </button>
        ) : (
          <button
            onClick={() => select(last ? quiz.current : index + 1)}
            disabled={last && quiz.current === index}
          >
            {last ? "First unanswered" : "Next question"}
            <ArrowRight size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
