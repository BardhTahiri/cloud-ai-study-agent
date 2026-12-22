import { useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  CircleHelp,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { Brand } from "../../shared/ui/StudyPreview";
import { QuestionOrbit } from "../../shared/ui/QuestionOrbit";
import { CloudJourney } from "./CloudJourney";
import { PracticeExample, usePracticeExample } from "./PracticeExample";
import { SourceLesson } from "./SourceLesson";
import { SchedulingLesson } from "./SchedulingLesson";
import { StudyTools } from "./StudyTools";

type Navigate = (path: string) => void;

const faq = [
  [
    "What can I upload?",
    "Upload a PDF or TXT file, or paste your notes. For several lectures, add PDFs to a course and select up to ten for one package. PDFs need selectable text.",
  ],
  [
    "Can I choose what to study?",
    "Yes. Add a learning goal, then set the number of summary points, practice questions and days in your plan. You can choose English or Albanian for practice.",
  ],
  [
    "Do I need to keep the tab open?",
    "Once your request is submitted, processing continues in the background. Sign in and open My library to check its status or read the finished package.",
  ],
  [
    "Where do my quiz answers go?",
    "In your workspace, each saved answer belongs to a quiz attempt. Resume from Study studio, review mistakes, or start a new attempt without overwriting the last one. The examples on this page stay separate from your account.",
  ],
  [
    "Can I check the original lecture?",
    "When a summary point or answer matches text in a course PDF, follow its page link to check the source. Review unverified explanations against your lecture notes.",
  ],
];

export function Welcome({
  navigate,
  signedIn,
}: {
  navigate: Navigate;
  signedIn: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [output, setOutput] = useState(0);
  const [trying, setTrying] = useState(false);
  const quiz = usePracticeExample();
  const start = () => navigate(signedIn ? "/workspace" : "/register");
  const signIn = () => navigate(signedIn ? "/workspace" : "/login");

  function showQuestion(index: number) {
    quiz.select(index);
    setTrying(true);
    requestAnimationFrame(() => {
      const question = document.getElementById("sample-quiz");
      question?.focus({ preventScroll: true });
      question?.scrollIntoView({ block: "nearest" });
    });
  }

  function closeQuiz() {
    setTrying(false);
    document.getElementById("try-quiz")?.focus();
  }

  return (
    <div className="welcome">
      <header className="portal-nav">
        <div className="wrap">
          <a className="skip-link" href="#top">
            Skip to content
          </a>
          <Brand onClick={() => window.scrollTo(0, 0)} />
          <div
            className="landing-menu"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setMenuOpen(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && menuOpen) {
                setMenuOpen(false);
                document.getElementById("landing-menu-button")?.focus();
              }
            }}
          >
            <button
              className="menu-toggle"
              id="landing-menu-button"
              aria-label="Page sections"
              aria-expanded={menuOpen}
              aria-controls="landing-links"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <nav
              id="landing-links"
              aria-label="Main navigation"
              onClick={() => setMenuOpen(false)}
            >
              <a href="#cloud-journey">How it works</a>
              <a href="#study-tools">Study tools</a>
              <a href="#workspace-tour">Mini lesson</a>
              <a href="#sample-source">Sources</a>
              <a href="#questions">FAQ</a>
            </nav>
          </div>
          <button className="portal-link" onClick={signIn}>
            {signedIn ? "Open workspace" : "Sign in"}
            <ArrowUpRight size={16} />
          </button>
        </div>
      </header>
      <main id="top">
        <section
          className="arrival-hero"
          aria-labelledby="hero-h"
          onKeyDown={(event) => {
            if (trying && event.key === "Escape") closeQuiz();
          }}
        >
          <div className="wrap">
            <div className="arrival-stage">
              <div className="arrival-copy">
                <h1
                  id="hero-h"
                  className={trying ? "visually-hidden" : undefined}
                >
                  Your notes, <br />
                  <span>in practice.</span>
                </h1>
                {trying ? (
                  <div
                    id="sample-quiz"
                    tabIndex={-1}
                    role="region"
                    aria-label="Sample quiz on cloud computing"
                  >
                    <div className="sample-header">
                      <span className="lesson-label">Cloud computing</span>
                      <button onClick={closeQuiz}>
                        <X size={16} /> Close quiz
                      </button>
                    </div>
                    <PracticeExample quiz={quiz} />
                  </div>
                ) : (
                  <>
                    <p>
                      Turn lecture notes and PDFs into a focused summary, a
                      practice quiz and a study plan built around your goal.
                    </p>
                    <div className="arrival-actions">
                      <button className="portal-button" onClick={start}>
                        {signedIn ? "Open workspace" : "Create an account"}{" "}
                        <ArrowRight size={18} />
                      </button>
                      <a href="#cloud-journey">
                        How it works <ArrowDown size={16} />
                      </a>
                    </div>
                  </>
                )}
              </div>
              <div className="arrival-map">
                <QuestionOrbit
                  answered={quiz.answered}
                  current={trying ? quiz.index : quiz.current}
                  onSelect={showQuestion}
                >
                  <button
                    id="try-quiz"
                    className={
                      trying
                        ? "sample-active"
                        : quiz.count
                          ? "sample-long"
                          : undefined
                    }
                    onClick={() =>
                      showQuestion(trying ? quiz.index : quiz.current)
                    }
                  >
                    <span>{trying ? "Question" : "Sample quiz"}</span>
                    <strong>
                      {trying
                        ? String(quiz.index + 1).padStart(2, "0")
                        : quiz.complete
                          ? "Review"
                          : quiz.count
                            ? "Resume"
                            : "Try it"}
                    </strong>
                    <span>
                      {trying ? (
                        "of " + quiz.answered.length
                      ) : (
                        <ArrowUpRight size={21} />
                      )}
                    </span>
                  </button>
                </QuestionOrbit>
                <p>
                  Cloud computing <span>·</span>{" "}
                  {quiz.count
                    ? quiz.count + " of " + quiz.answered.length + " answered"
                    : quiz.answered.length + " questions"}
                </p>
              </div>
            </div>
            <nav className="arrival-links" aria-label="Sample study package">
              {[
                {
                  title: "Summary",
                  detail: "Find the key ideas",
                  Icon: BookOpen,
                },
                {
                  title: "Practice quiz",
                  detail: "Check what you know",
                  Icon: CircleHelp,
                },
                {
                  title: "Study plan",
                  detail: "Organize your next session",
                  Icon: CalendarDays,
                },
              ].map(({ title, detail, Icon }, i) => (
                <a key={title} href="#study-tools" onClick={() => setOutput(i)}>
                  <Icon size={23} strokeWidth={1.5} />
                  <span>
                    {title}
                    <small>{detail}</small>
                  </span>
                  <ArrowDown size={17} />
                </a>
              ))}
            </nav>
          </div>
        </section>
        <CloudJourney onStart={start} />
        <StudyTools quiz={quiz} output={output} setOutput={setOutput} />
        <SchedulingLesson />
        <SourceLesson />
        <section
          className="study-faq landing-section"
          id="questions"
          aria-labelledby="faq-title"
        >
          <div className="wrap landing-split">
            <div>
              <span className="lesson-label">FAQ</span>
              <h2 id="faq-title">Before you begin.</h2>
            </div>
            <div className="study-answers">
              {faq.map(([label, body]) => (
                <details key={label}>
                  <summary>
                    {label}
                    <Plus size={20} aria-hidden="true" />
                  </summary>
                  <p>{body}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section
          id="method"
          className="landing-end"
          aria-labelledby="end-title"
        >
          <div className="wrap">
            <h2 id="end-title">
              What are you
              <br />
              <em>studying next?</em>
            </h2>
            <p>
              Start with one lecture. Keep your notes, practice attempts and
              study plans together by course.
            </p>
            <button className="portal-button" onClick={start}>
              {signedIn ? "Open workspace" : "Create an account"}
              <ArrowRight size={18} />
            </button>
          </div>
        </section>
      </main>
      <footer className="study-footer">
        <div className="wrap">
          <Brand onClick={() => window.scrollTo(0, 0)} />
          <a href="#top">
            Back to top <ArrowUp size={16} />
          </a>
        </div>
      </footer>
    </div>
  );
}
