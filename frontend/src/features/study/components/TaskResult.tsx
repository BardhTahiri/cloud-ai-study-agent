import { CloudRoute } from "../../../shared/ui/CloudRoute";
import { type KeyboardEvent, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  CircleHelp,
  CloudCog,
  Download,
  FileQuestion,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Lightbulb,
  ListChecks,
  LoaderCircle,
  RotateCcw,
  Sparkles,
  Target,
  X,
} from "lucide-react";

import type { StudyTask } from "../../../types/study";
import { getStudyAssetUrl } from "../../../api/client";
import { LearningOrbit } from "./LearningOrbit";

type TaskResultProps = {
  task: StudyTask | null;
  isLoading?: boolean;
};

type ResultTab = "overview" | "summary" | "quiz" | "plan";

const resultTabs: Array<{
  id: ResultTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "summary", label: "Summary", icon: FileText },
  { id: "quiz", label: "Quiz", icon: CircleHelp },
  { id: "plan", label: "Study Plan", icon: CalendarDays },
];

export function TaskResult({ task, isLoading = false }: TaskResultProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<string, string>
  >({});
  const [activeTab, setActiveTab] = useState<ResultTab>("overview");

  useEffect(() => {
    setSelectedAnswers({});
    setActiveTab("overview");
  }, [task?.id]);

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex = currentIndex;
    if (event.key === "ArrowRight")
      nextIndex = (currentIndex + 1) % resultTabs.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (currentIndex - 1 + resultTabs.length) % resultTabs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = resultTabs.length - 1;
    else return;

    event.preventDefault();
    const nextTab = resultTabs[nextIndex];
    setActiveTab(nextTab.id);
    window.requestAnimationFrame(() =>
      document.getElementById(`result-tab-${nextTab.id}`)?.focus(),
    );
  }

  function downloadPackage() {
    if (!task?.result) return;
    const result = task.result;
    const content = [
      `# ${result.title}`,
      `## Learning goal\n${task.prompt}`,
      `## Important topics\n${result.important_topics.map((topic) => `- ${topic}`).join("\n")}`,
      `## Summary\n${result.summary.map((point, index) => `${index + 1}. ${point}`).join("\n")}`,
      `## Practice quiz\n${result.quiz.map((question, index) => `### ${index + 1}. ${question.question}\n${(question.options ?? []).map((option) => `- ${option}`).join("\n")}\n\nAnswer: ${question.correct_option ?? question.answer}`).join("\n\n")}`,
      `## Study plan\n${result.study_plan.map((day) => `### Day ${day.day}: ${day.focus}\n${day.tasks.map((item) => `- ${item}`).join("\n")}`).join("\n\n")}`,
    ].join("\n\n");
    const url = URL.createObjectURL(
      new Blob([content], { type: "text/markdown;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${
      result.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "study-package"
    }.md`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  if (isLoading && !task) {
    return (
      <section
        className="result-panel result-loading"
        aria-busy="true"
        aria-label="Loading study package"
      >
        <LearningOrbit />
        <p role="status">
          <LoaderCircle
            size={16}
            className="rotating-icon"
            aria-hidden="true"
          />{" "}
          Getting your workspace ready…
        </p>
      </section>
    );
  }

  if (!task) {
    return (
      <section className="result-panel empty-state">
        <div className="empty-panel-label">
          <span className="section-indicator" aria-hidden="true" /> THE
          POSSIBILITIES START HERE
          <span className="panel-step">02</span>
        </div>
        <div className="empty-state-content">
          <LearningOrbit />
          <span className="eyebrow">Made for your next aha moment</span>
          <h2>
            A little curiosity.
            <br />
            <em>A whole new understanding.</em>
          </h2>
          <p>
            Add your material and let your agent connect the dots. Your
            personalized study package will take shape here.
          </p>
        </div>
        <div className="empty-features">
          <div>
            <span className="feature-icon violet">
              <Lightbulb size={19} aria-hidden="true" />
            </span>
            <span>
              <strong>The essentials, distilled</strong>
              <small>Clear summaries. The concepts that count.</small>
            </span>
            <span className="feature-number">01</span>
          </div>
          <div>
            <span className="feature-icon cyan">
              <FileQuestion size={19} aria-hidden="true" />
            </span>
            <span>
              <strong>Knowledge that sticks</strong>
              <small>Interactive questions to put ideas into practice.</small>
            </span>
            <span className="feature-number">02</span>
          </div>
          <div>
            <span className="feature-icon peach">
              <ListChecks size={19} aria-hidden="true" />
            </span>
            <span>
              <strong>Your next steps, mapped</strong>
              <small>A day-by-day plan to keep moving forward.</small>
            </span>
            <span className="feature-number">03</span>
          </div>
        </div>
        <div className="empty-bottom-note">
          <span className="status-dot" aria-hidden="true" /> Built around your
          material. Shaped by your goals.
        </div>
      </section>
    );
  }

  if (task.status === "failed") {
    return (
      <section className="result-panel">
        <div className="result-header">
          <div>
            <span className="eyebrow">Package generation</span>
            <h2>{task.title}</h2>
          </div>
          <span className="status-pill failed">
            <AlertTriangle size={14} /> Failed
          </span>
        </div>
        <div className="failed-state" role="alert">
          <span className="failed-icon">
            <AlertTriangle size={24} />
          </span>
          <div>
            <h3>The agent could not finish this package</h3>
            <p>
              {task.error ??
                "The study task failed. Check the worker logs and try again."}
            </p>
            <a className="text-button" href="#composer">
              Return to your material{" "}
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    );
  }

  if (!task.result) {
    const isProcessing = task.status === "processing";

    return (
      <section className="result-panel">
        <div className="result-header">
          <div>
            <span className="eyebrow">Cloud generation</span>
            <h2>{task.title}</h2>
          </div>
          <span className={`status-pill ${task.status}`}>
            <LoaderCircle size={14} className="rotating-icon" />
            {task.status}
          </span>
        </div>

        <div className="processing-state">
          <CloudRoute compact progress={isProcessing ? 0.6 : 0.35} />
          <span className="eyebrow">Background agent active</span>
          <h3>
            {isProcessing
              ? "Creating your learning materials"
              : "Your request is in the queue"}
          </h3>
          <p>
            Azure keeps processing if you close this page or turn off this
            computer. Temporary model outages are retried automatically.
          </p>

          <div className="progress-block">
            <div className="progress-label">
              <span>
                {isProcessing ? "Generating package" : "Waiting for worker"}
              </span>
              <strong>{task.progress}%</strong>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Study package generation"
              aria-valuenow={task.progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="progress-bar"
                style={{ width: `${task.progress}%` }}
              />
            </div>
          </div>

          <div className="processing-steps">
            <div className="processing-step complete">
              <CheckCircle2 size={18} />
              <span>
                <strong>Request saved</strong>
                <small>Material stored locally</small>
              </span>
            </div>
            <div
              className={
                isProcessing ? "processing-step active" : "processing-step"
              }
            >
              {isProcessing ? (
                <LoaderCircle size={18} className="rotating-icon" />
              ) : (
                <span className="step-number">2</span>
              )}
              <span>
                <strong>Agent processing</strong>
                <small>Analyzing important concepts</small>
              </span>
            </div>
            <div className="processing-step">
              <span className="step-number">3</span>
              <span>
                <strong>Package ready</strong>
                <small>Summary, quiz, and plan</small>
              </span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const overviewImages = task.result.overview_images ?? [];

  return (
    <section className="result-panel">
      <div className="result-header completed-header">
        <div>
          <span className="eyebrow">Completed package</span>
          <h2>{task.result.title}</h2>
          {task.result.generation && (
            <div className="generation-meta">
              <span
                className={`generation-tier ${task.result.generation.tier}`}
              >
                {task.result.generation.tier}
              </span>
              <span>
                <CloudCog size={14} /> {task.result.generation.provider}
              </span>
              <span>{task.result.generation.model}</span>
            </div>
          )}
        </div>
        <div className="result-header-actions">
          <span className="status-pill completed">
            <Check size={14} aria-hidden="true" /> Ready to study
          </span>
          <button
            type="button"
            className="export-button"
            onClick={downloadPackage}
            aria-label="Download study package as Markdown"
          >
            <Download size={15} aria-hidden="true" /> Export
          </button>
        </div>
      </div>

      {task.result.generation?.fallback_reason && (
        <div className="notice-text">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>
            The configured model was unavailable, so the offline generator
            completed this package.
          </span>
        </div>
      )}

      <nav className="result-tabs" aria-label="Study package sections">
        <div role="tablist" aria-label="Study package sections">
          {resultTabs.map((tab, index) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`result-tab-${tab.id}`}
                className={isActive ? "result-tab active" : "result-tab"}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`result-panel-${tab.id}`}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <Icon size={16} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {activeTab === "overview" && (
        <div
          id="result-panel-overview"
          role="tabpanel"
          aria-labelledby="result-tab-overview"
        >
          <section className="section-block overview-section">
            <div className="package-overview" aria-label="Package contents">
              <div>
                <FileText size={17} />
                <span>
                  <strong>{task.result.summary.length}</strong> key points
                </span>
              </div>
              <div>
                <CircleHelp size={17} />
                <span>
                  <strong>{task.result.quiz.length}</strong> questions
                </span>
              </div>
              <div>
                <CalendarDays size={17} />
                <span>
                  <strong>{task.result.study_plan.length}</strong> study days
                </span>
              </div>
            </div>
            <div className="learning-objective">
              <span className="eyebrow">Your north star</span>
              <p>{task.prompt}</p>
            </div>
            <div className="content-heading overview-heading">
              <span className="content-icon">
                <Target size={18} />
              </span>
              <div>
                <span className="eyebrow">Exam focus</span>
                <h3>Important topics</h3>
              </div>
            </div>
            <div className="topic-list">
              {task.result.important_topics.map((topic) => (
                <span key={topic} className="topic-pill">
                  {topic}
                </span>
              ))}
            </div>
            <div className="overview-next-step">
              <div>
                <strong>Understanding starts with the essentials.</strong>
                <p>Take a closer look, then put your knowledge to the test.</p>
              </div>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setActiveTab("summary");
                  window.requestAnimationFrame(() =>
                    document.getElementById("result-tab-summary")?.focus(),
                  );
                }}
              >
                Explore summary <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>

            {overviewImages.length > 0 && (
              <div className="overview-images-section">
                <div className="content-heading">
                  <span className="content-icon">
                    <ImageIcon size={18} />
                  </span>
                  <div>
                    <span className="eyebrow">From your PDF</span>
                    <h3>Important figures</h3>
                  </div>
                </div>
                <div className="overview-image-grid">
                  {overviewImages.map((image) => {
                    const imageUrl = getStudyAssetUrl(task.id, image.asset_id);
                    return (
                      <figure
                        className="overview-image-card"
                        key={image.asset_id}
                      >
                        <a
                          href={imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open full-size image"
                        >
                          <img
                            src={imageUrl}
                            alt={image.caption}
                            loading="lazy"
                          />
                        </a>
                        <figcaption>
                          <span className="image-page">
                            Page {image.page_number}
                          </span>
                          <strong>{image.caption}</strong>
                          <p>{image.relevance}</p>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </div>
            )}

            {task.requested_image_count > 0 && overviewImages.length === 0 && (
              <div className="image-empty-note">
                <ImageIcon size={17} aria-hidden="true" />
                <span>
                  No extractable figures matching this request were found in the
                  PDF.
                </span>
              </div>
            )}
          </section>
        </div>
      )}

      {activeTab === "summary" && (
        <section
          className="section-block tab-section"
          id="result-panel-summary"
          role="tabpanel"
          aria-labelledby="result-tab-summary"
        >
          <div className="content-heading">
            <span className="content-icon">
              <Lightbulb size={18} />
            </span>
            <div>
              <span className="eyebrow">Core material</span>
              <h3>Summary</h3>
            </div>
          </div>
          <ol className="summary-list">
            {task.result.summary.map((item, index) => (
              <li key={`${index}-${item}`}>
                <span className="summary-number">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p>{item}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {activeTab === "quiz" && (
        <section
          className="section-block tab-section"
          id="result-panel-quiz"
          role="tabpanel"
          aria-labelledby="result-tab-quiz"
        >
          <div className="content-heading split-heading">
            <span className="content-icon">
              <CircleHelp size={18} />
            </span>
            <div>
              <span className="eyebrow">Knowledge check</span>
              <h3>Practice quiz</h3>
            </div>
            <span className="section-count">
              {task.result.quiz.length} questions
            </span>
          </div>
          <div className="quiz-progress" role="status">
            <span>
              <strong>{Object.keys(selectedAnswers).length}</strong> of{" "}
              {task.result.quiz.length} answered
              <span aria-hidden="true"> · </span>
              <strong>
                {
                  task.result.quiz.filter(
                    (question) =>
                      selectedAnswers[question.question] ===
                      (question.correct_option ?? question.answer),
                  ).length
                }
              </strong>{" "}
              correct
            </span>
            <button
              type="button"
              className="text-button"
              disabled={Object.keys(selectedAnswers).length === 0}
              onClick={() => setSelectedAnswers({})}
            >
              <RotateCcw size={14} aria-hidden="true" /> Start over
            </button>
          </div>
          <div className="quiz-list">
            {task.result.quiz.map((question, questionIndex) => {
              const options = question.options?.length
                ? question.options
                : [question.answer];
              const correctOption = question.correct_option ?? question.answer;
              const selectedAnswer = selectedAnswers[question.question];
              const isCorrect = selectedAnswer === correctOption;

              return (
                <article key={question.question} className="quiz-card">
                  <div className="quiz-question-heading">
                    <span>{String(questionIndex + 1).padStart(2, "0")}</span>
                    <div>
                      <small>{question.topic}</small>
                      <h4>{question.question}</h4>
                    </div>
                  </div>
                  <div className="quiz-options">
                    {options.map((option, optionIndex) => {
                      const isSelected = selectedAnswer === option;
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
                          key={option}
                          className={optionClass}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() =>
                            setSelectedAnswers((current) => ({
                              ...current,
                              [question.question]: option,
                            }))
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
                        isCorrect
                          ? "feedback correct-text"
                          : "feedback wrong-text"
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
                          ? "Correct. Nice work."
                          : `Not quite. The correct answer is ${correctOption}.`}
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === "plan" && (
        <section
          className="section-block tab-section"
          id="result-panel-plan"
          role="tabpanel"
          aria-labelledby="result-tab-plan"
        >
          <div className="content-heading split-heading">
            <span className="content-icon">
              <ListChecks size={18} />
            </span>
            <div>
              <span className="eyebrow">Your schedule</span>
              <h3>Study plan</h3>
            </div>
            <span className="section-count">
              {task.result.study_plan.length} days
            </span>
          </div>
          <div className="plan-grid">
            {task.result.study_plan.map((day) => (
              <article key={day.day} className="plan-card">
                <div className="plan-card-heading">
                  <span className="day-number">
                    Day {String(day.day).padStart(2, "0")}
                  </span>
                  <Sparkles size={16} aria-hidden="true" />
                </div>
                <h4>{day.focus}</h4>
                <ul>
                  {day.tasks.map((item, index) => (
                    <li key={`${index}-${item}`}>
                      <Check size={14} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
