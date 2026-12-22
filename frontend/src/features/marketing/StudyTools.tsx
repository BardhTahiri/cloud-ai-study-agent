import { useState, type KeyboardEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { PracticeExample, type usePracticeExample } from "./PracticeExample";

const tools = ["Summary", "Practice quiz", "Study plan"];
const subjects = [
  ["On-demand access", "Start a server or request storage when you need it."],
  ["Elastic capacity", "Scale resources up or down as demand changes."],
  [
    "Resource pooling",
    "A provider allocates shared infrastructure to different users.",
  ],
  [
    "Background work",
    "A queue holds requests until a worker is available to process them.",
  ],
];
const days = [
  [
    "Understand",
    "Define on-demand access and shared resources in your own words.",
  ],
  ["Connect", "Explain what happens to server capacity during exam week."],
  ["Practice", "Try the quiz again and explain the answers you missed."],
];

function PlanExample() {
  const [completed, setCompleted] = useState(() => days.map(() => false));
  return (
    <>
      <h3>Three days of review</h3>
      <div className="example-days">
        {days.map(([name, action], i) => (
          <button
            key={name}
            aria-pressed={completed[i]}
            onClick={() =>
              setCompleted((done) =>
                done.map((value, day) => (day === i ? !value : value)),
              )
            }
          >
            <span className="day-check">
              {completed[i] && <Check size={16} />}
            </span>
            <span>
              <strong>
                Day {i + 1} · {name}
              </strong>
              {action}
            </span>
          </button>
        ))}
      </div>
      <p className="example-feedback" role="status">
        {completed.filter(Boolean).length} of {days.length} days checked in this
        example.
      </p>
    </>
  );
}

type Props = {
  quiz: ReturnType<typeof usePracticeExample>;
  output: number;
  setOutput: (index: number) => void;
};

export function StudyTools({ quiz, output, setOutput }: Props) {
  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = tools.length;
    let next;
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        next = (index + 1) % count;
        break;
      case "ArrowUp":
      case "ArrowLeft":
        next = (index - 1 + count) % count;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    setOutput(next);
    document.getElementById("tool-tab-" + next)?.focus();
  }
  return (
    <section
      className="study-tools landing-section"
      id="study-tools"
      aria-labelledby="tools-title"
    >
      <div className="wrap landing-split">
        <div>
          <span className="lesson-label">Study tools</span>
          <h2 id="tools-title">
            One lecture,
            <br />
            <em>three ways in.</em>
          </h2>
          <p>
            Explore a sample package on cloud computing. Read the key ideas,
            test your recall or work through the plan.
          </p>
          <div
            className="tool-nav"
            role="tablist"
            aria-label="Explore study tools"
            aria-orientation="vertical"
          >
            {tools.map((label, index) => (
              <button
                role="tab"
                key={label}
                id={"tool-tab-" + index}
                aria-selected={index === output}
                tabIndex={index === output ? 0 : -1}
                aria-controls={"tool-panel-" + index}
                onClick={() => setOutput(index)}
                onKeyDown={(e) => handleKey(e, index)}
              >
                <span>0{index + 1}</span>
                {label}
                <ArrowRight size={17} />
              </button>
            ))}
          </div>
        </div>
        <div className="tool-sample" id="tool-preview">
          <span className="lesson-label">
            Cloud computing · {tools[output]}
          </span>
          <div
            id="tool-panel-0"
            role="tabpanel"
            aria-labelledby="tool-tab-0"
            hidden={output !== 0}
            tabIndex={0}
          >
            <h3>Cloud fundamentals</h3>
            <ol className="example-ideas">
              {subjects.map(([label, content]) => (
                <li key={label}>
                  <strong>{label}</strong>
                  <p>{content}</p>
                </li>
              ))}
            </ol>
          </div>
          <div
            id="tool-panel-1"
            role="tabpanel"
            aria-labelledby="tool-tab-1"
            hidden={output !== 1}
          >
            <PracticeExample quiz={quiz} />
          </div>
          <div
            id="tool-panel-2"
            role="tabpanel"
            aria-labelledby="tool-tab-2"
            hidden={output !== 2}
          >
            <PlanExample />
          </div>
        </div>
      </div>
    </section>
  );
}
