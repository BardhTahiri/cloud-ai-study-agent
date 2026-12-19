import { CloudJourney } from "./CloudJourney";
import { Brand, StudyPreview } from "../../shared/ui/StudyPreview";
import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";

type Navigate = (path: string) => void;
export function Welcome({
  navigate,
  signedIn,
}: {
  navigate: Navigate;
  signedIn: boolean;
}) {
  const [output, setOutput] = useState(0);
  const start = () => navigate(signedIn ? "/workspace" : "/register");
  return (
    <div className="welcome">
      <header className="portal-nav nav">
        <div className="wrap">
          <a className="skip-link" href="#top">
            Skip to content
          </a>
          <Brand
            onClick={() => {
              window.scrollTo(0, 0);
            }}
          />
          <nav aria-label="Main navigation">
            <a className="portal-link" href="#cloud-journey">
              How it works <ArrowDown size={13} />
            </a>
          </nav>
          <button
            className="portal-link"
            onClick={() => navigate(signedIn ? "/workspace" : "/login")}
          >
            {signedIn ? "Open workspace" : "Sign in"}
            <ArrowUpRight size={16} />
          </button>
        </div>
      </header>
      <main id="top">
        <section className="arrival-hero" aria-labelledby="hero-h">
          <div className="wrap">
            <div className="arrival-copy">
              <h1 id="hero-h">
                Your AI
                <br />
                study workspace.
              </h1>
              <p>
                Turn your course material into summaries, quizzes, and a study
                plan. One place for your next chapter.
              </p>
              <div className="arrival-actions">
                <button className="portal-button" onClick={start}>
                  {signedIn ? "Open workspace" : "Create an account"}
                  <ArrowRight size={20} />
                </button>
                <a href="#cloud-journey">
                  Follow your notes <ArrowDown size={18} />
                </a>
              </div>
              <div className="arrival-formats">
                <span>PDF & text in.</span>
                <span>Summary, quiz & plan out.</span>
              </div>
            </div>
            <div className="arrival-product">
              <div className="arrival-product-top">
                <span>Your next study session</span>
                <span>Cloud computing</span>
              </div>
              <StudyPreview />
            </div>
            <a className="arrival-bottom" href="#cloud-journey">
              <span>Your notes have somewhere to go.</span>
              <ArrowDown size={20} />
            </a>
          </div>
        </section>
        <CloudJourney onStart={start} />
        <section className="product-tour section" id="workspace-tour">
          <div className="wrap">
            <h2>
              A workspace for
              <br />
              <span>the way you learn.</span>
            </h2>
            <div className="tour-layout split">
              <div className="tour-copy">
                <p>
                  Go from a folder of course material to a study session with a
                  clear direction.
                </p>
                <div className="tour-feature">
                  <span>01</span>
                  <div>
                    <h3>Your course library.</h3>
                    <p>
                      Organize packages by course and return to your library
                      whenever you need it.
                    </p>
                  </div>
                </div>
                <div className="tour-feature">
                  <span>02</span>
                  <div>
                    <h3>Your study settings.</h3>
                    <p>
                      Set a learning goal, choose your package size, and let
                      your material guide the output.
                    </p>
                  </div>
                </div>
                <button className="portal-link" onClick={start}>
                  Open your study studio <ArrowUpRight size={18} />
                </button>
              </div>
              <StudyPreview />
            </div>
          </div>
        </section>
        <section className="output-tour section" id="study-tools">
          <div className="wrap">
            <h2>Your connected study tools.</h2>
            <div className="output-layout split">
              <div
                className="output-options"
                role="tablist"
                aria-label="Explore study tools"
              >
                {[
                  "Find the key ideas.",
                  "Check what you know.",
                  "Give your time a plan.",
                ].map((label, index) => (
                  <button
                    role="tab"
                    id={`tool-tab-${index}`}
                    aria-controls="tool-preview"
                    aria-selected={output === index}
                    tabIndex={output === index ? 0 : -1}
                    onKeyDown={(event) => {
                      let next = index;
                      if (
                        event.key === "ArrowDown" ||
                        event.key === "ArrowRight"
                      )
                        next = (index + 1) % 3;
                      else if (
                        event.key === "ArrowUp" ||
                        event.key === "ArrowLeft"
                      )
                        next = (index + 2) % 3;
                      else if (event.key === "Home") next = 0;
                      else if (event.key === "End") next = 2;
                      else return;
                      event.preventDefault();
                      setOutput(next);
                      document.getElementById(`tool-tab-${next}`)?.focus();
                    }}
                    key={label}
                    onClick={() => setOutput(index)}
                  >
                    <span>0{index + 1}</span>
                    <strong>{label}</strong>
                    <ArrowUpRight size={21} />
                  </button>
                ))}
              </div>
              <div
                data-visual
                className="output-example app-frame"
                id="tool-preview"
                role="tabpanel"
                aria-labelledby={`tool-tab-${output}`}
              >
                <span className="portal-kicker">
                  CLOUD COMPUTING /{" "}
                  {["SUMMARY", "PRACTICE", "STUDY PLAN"][output]}
                </span>
                {output === 0 ? (
                  <>
                    <p className="output-title">
                      The key ideas,
                      <br />
                      ready to review.
                    </p>
                    <ol>
                      <li>
                        <strong>On-demand resources</strong>
                        <p>
                          Access computing power and storage when you need them.
                        </p>
                      </li>
                      <li>
                        <strong>Elastic capacity</strong>
                        <p>Scale resources up or down as demand changes.</p>
                      </li>
                      <li>
                        <strong>Shared infrastructure</strong>
                        <p>
                          Serve multiple users from a common pool of resources.
                        </p>
                      </li>
                    </ol>
                  </>
                ) : output === 1 ? (
                  <>
                    <p className="output-title">
                      A question turns
                      <br />
                      reading into recall.
                    </p>
                    <StudyPreview compact />
                  </>
                ) : (
                  <>
                    <p className="output-title">
                      A little structure.
                      <br />
                      Every study day.
                    </p>
                    <ol>
                      <li>
                        <strong>Day 01 / Understand</strong>
                        <p>
                          Review on-demand access and shared resources. Write a
                          definition of each.
                        </p>
                      </li>
                      <li>
                        <strong>Day 02 / Connect</strong>
                        <p>
                          Compare elasticity and scalability using an
                          application you know.
                        </p>
                      </li>
                      <li>
                        <strong>Day 03 / Practice</strong>
                        <p>
                          Answer the quiz, revisit uncertain concepts, and
                          explain them in your own words.
                        </p>
                      </li>
                    </ol>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
        <section id="method" className="method-section section">
          <div className="wrap">
            <h2>
              Your material.
              <br />
              Your questions.
              <br />
              <strong>Your next chapter.</strong>
            </h2>
            <div className="method-steps grid">
              <div className="span-4">
                <span>01 / Bring your material</span>
                <p>
                  Upload a PDF or paste your notes. Keep each subject in its own
                  course.
                </p>
              </div>
              <div className="span-4">
                <span>02 / Set your focus</span>
                <p>
                  Choose the summary length, quiz questions, and days in your
                  study plan.
                </p>
              </div>
              <div className="span-4">
                <span>03 / Make it stick</span>
                <p>
                  Review the key ideas, test your understanding, and return to
                  your saved packages.
                </p>
              </div>
            </div>
            <div className="method-close">
              <button
                className="portal-button btn btn--primary"
                onClick={start}
              >
                {signedIn ? "Open workspace" : "Create an account"}
                <ArrowRight size={18} />
              </button>
              <span>
                Cloud Study Agent <ArrowUpRight size={20} />
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
