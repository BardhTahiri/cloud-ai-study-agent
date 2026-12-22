import { useState } from "react";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import "./source-lesson.css";

// Authored excerpts for the public walkthrough. Private PDF links are resolved
// by the evidence API in the workspace.
const pages = [
  {
    heading: "The ready queue",
    term: "Ready queue",
    intro:
      "A running process uses the CPU. Other processes may be waiting for input or ready to run.",
    quote: "The scheduler selects a runnable process from the ready queue.",
    note: "A process waiting for a disk read must wait for that operation to finish before it can rejoin the queue.",
  },
  {
    heading: "Round-robin scheduling",
    term: "Time slice",
    intro:
      "Each job gets a turn. The time slice sets the maximum length of that turn.",
    quote:
      "When a job uses its full time slice and still has work to do, it returns to the back of the ready queue.",
    note: "A job that finishes early releases the processor immediately. The next job can start without waiting for the timer.",
  },
  {
    heading: "The cost of switching",
    term: "Context switches",
    intro:
      "Before the next job starts, the operating system saves the state of the current job and restores the next one.",
    quote: "Shorter time slices can increase the number of context switches.",
    note: "Each switch takes time. A scheduling policy has to balance responsiveness with the cost of switching.",
  },
];

export function SourceLesson() {
  const [index, setIndex] = useState(1);
  const page = pages[index];
  return (
    <section
      id="sample-source"
      className="source-lesson landing-section"
      aria-labelledby="source-title"
    >
      <div className="wrap">
        <div className="source-copy">
          <span className="lesson-label">
            Sample lecture · Operating systems
          </span>
          <h2 id="source-title">
            Find the line
            <br />
            <em>in your notes.</em>
          </h2>
          <p>
            When a summary point matches a passage in a course PDF, its page
            link takes you back to the lecture. Choose a topic to see the
            supporting text in this example.
          </p>
          <div
            className="source-topics"
            role="group"
            aria-label="Find a passage"
          >
            {pages.map(({ term }, i) => (
              <button
                key={term}
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
              >
                {term}
                <span>p. {i + 1}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="source-reading">
          <div className="source-sheet" aria-live="polite" aria-atomic="true">
            <header>
              <BookOpen size={17} /> Lecture 04 <span>Page {index + 1}</span>
            </header>
            <h3>{page.heading}</h3>
            <p>{page.intro}</p>
            <p>
              <mark>{page.quote}</mark>
            </p>
            <p>{page.note}</p>
          </div>
          <div className="source-pages">
            <button
              aria-label="Previous sample page"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              <ArrowLeft size={18} />
            </button>
            <span>
              Page {index + 1} of {pages.length}
            </span>
            <button
              aria-label="Next sample page"
              disabled={index === pages.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
