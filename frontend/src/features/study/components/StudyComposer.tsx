import { type DragEvent, type FormEvent, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Check,
  ChevronDown,
  FileText,
  LoaderCircle,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";

import { CourseMaterials } from "./CourseMaterials";
import {
  generateFromFiles,
  createStudyTask,
  uploadStudyMaterial,
} from "../../../api/client";
import type { Course, StudyProvider, StudyTask } from "../../../types/study";

type StudyComposerProps = {
  courses: Course[];
  courseId: string;
  onCourseChange: (id: string) => void;
  onTaskCreated: (task: StudyTask) => void;
};

const sampleMaterial =
  "Cloud computing provides on-demand access to shared computing resources such as servers, storage, databases, networking, and software. It allows applications to scale based on demand and reduces the need for local infrastructure. A cloud-based AI study agent can process academic materials in the background, store task progress, and generate summaries, quizzes, and study plans even when the user closes the browser. Important concepts include cloud storage, background workers, queues, databases, monitoring, and AI-generated learning support.";

export function StudyComposer({
  courses,
  courseId,
  onCourseChange,
  onTaskCreated,
}: StudyComposerProps) {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState(
    "Focus on the most important concepts for exam preparation.",
  );
  const [language, setLanguage] = useState<"sq" | "en">("en");
  const [provider, setProvider] = useState<StudyProvider>(
    import.meta.env.VITE_OFFLINE_DEMO === "true" ? "offline" : "free",
  );
  const [summaryPointCount, setSummaryPointCount] = useState(5);
  const [quizQuestionCount, setQuizQuestionCount] = useState(6);
  const [studyDayCount, setStudyDayCount] = useState(5);
  const [sourceMode, setSourceMode] = useState<"file" | "text">("file");
  const [materialText, setMaterialText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const [selection, setSelection] = useState<{ course: string; ids: string[] }>(
    { course: "", ids: [] },
  );
  const [uploading, setUploading] = useState(false);
  const selected = selection.course === courseId ? selection.ids : [];
  const hasSource =
    selected.length > 0 ||
    (sourceMode === "file" ? Boolean(file) : Boolean(materialText.trim()));

  function selectFile(nextFile: File | null) {
    if (nextFile && !/\.(pdf|txt)$/i.test(nextFile.name)) {
      setError("Choose a PDF or TXT file so the agent can read your material.");
      if (fileInput.current) fileInput.current.value = "";
      return;
    }
    setFile(nextFile);
    setError("");
    if (!nextFile && fileInput.current) fileInput.current.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    if (event.dataTransfer.files.length > 1) {
      setError("Choose one file per study package.");
      return;
    }
    selectFile(event.dataTransfer.files[0] ?? null);
  }

  function loadSample() {
    setSourceMode("text");
    setMaterialText(sampleMaterial);
    if (!title.trim()) setTitle("Cloud Computing Essentials");
    setError("");
  }

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (!hasSource) {
      setError(
        sourceMode === "file"
          ? "Add a PDF or TXT file to get started."
          : "Paste some study material to get started.",
      );
      return;
    }
    if (title.trim().length < 2 || !prompt.trim()) {
      setError(
        "Use at least two characters for the title and add a learning goal.",
      );
      return;
    }
    if (
      !selected.length &&
      sourceMode === "text" &&
      materialText.trim().length < 30
    ) {
      setError(
        "Add at least 30 characters of study material so your agent has enough context.",
      );
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      const task = selected.length
        ? await generateFromFiles(courseId, {
            title: title.trim(),
            prompt: prompt.trim(),
            provider,
            output_language: language,
            summary_point_count: summaryPointCount,
            quiz_question_count: quizQuestionCount,
            study_day_count: studyDayCount,
            materials: selected,
          })
        : sourceMode === "file" && file
          ? await uploadStudyMaterial({
              file,
              title: title.trim(),
              prompt: prompt.trim(),
              provider,
              output_language: language,
              summaryPointCount,
              quizQuestionCount,
              studyDayCount,
              courseId: courseId || undefined,
            })
          : await createStudyTask({
              title: title.trim(),
              prompt: prompt.trim(),
              provider,
              output_language: language,
              summary_point_count: summaryPointCount,
              quiz_question_count: quizQuestionCount,
              study_day_count: studyDayCount,
              course_id: courseId || undefined,
              material_text: materialText.trim(),
              source_type: "text",
            });
      onTaskCreated(task);
      selectFile(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not start this package. Your material is still here; try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      className="composer-panel"
      id="composer"
      aria-labelledby="composer-heading"
    >
      <header className="panel-heading">
        <span className="section-icon">
          <Sparkles size={19} aria-hidden="true" />
        </span>
        <div>
          <h2 id="composer-heading">Start with your material</h2>
          <p>Upload a PDF or TXT file, or paste notes.</p>
        </div>
        <span className="panel-step">01</span>
      </header>
      <form
        className="study-form"
        onSubmit={handleGenerate}
        aria-busy={isSubmitting}
      >
        <fieldset className="composer-fields" disabled={isSubmitting}>
          <div className="field-group">
            <label htmlFor="package-title">
              Give it a name{" "}
              <span className="required-dot" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="package-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="e.g. CPU scheduling"
              required
              minLength={2}
              maxLength={160}
            />
          </div>
          <div className="field-group">
            <label htmlFor="course">
              Course <span className="optional-label">optional</span>
            </label>
            <div className="select-wrap">
              <select
                id="course"
                disabled={uploading}
                value={courseId}
                onChange={(event) => onCourseChange(event.target.value)}
              >
                <option value="">Keep it uncategorized</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>
          </div>

          {courseId && (
            <CourseMaterials
              key={courseId}
              course={courseId}
              selected={selected}
              change={(ids) => setSelection({ course: courseId, ids })}
              pending={setUploading}
            />
          )}
          <fieldset
            className="source-fieldset"
            hidden={!!selected.length}
            disabled={!!selected.length}
          >
            <legend>Your source material</legend>
            <div className="source-switch">
              <label className={sourceMode === "file" ? "selected" : ""}>
                <input
                  className="visually-hidden"
                  type="radio"
                  name="source-mode"
                  value="file"
                  checked={sourceMode === "file"}
                  onChange={() => {
                    setSourceMode("file");
                    setError("");
                  }}
                />
                <UploadCloud size={15} aria-hidden="true" /> Upload a file
              </label>
              <label className={sourceMode === "text" ? "selected" : ""}>
                <input
                  className="visually-hidden"
                  type="radio"
                  name="source-mode"
                  value="text"
                  checked={sourceMode === "text"}
                  onChange={() => {
                    setSourceMode("text");
                    setError("");
                  }}
                />
                <FileText size={15} aria-hidden="true" /> Paste text
              </label>
            </div>
            {sourceMode === "file" ? (
              <div className="upload-source">
                <label
                  className={`file-drop${isDragging ? " is-dragging" : ""}${file ? " has-file" : ""}`}
                  htmlFor="source-file"
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!isSubmitting) setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                >
                  <span className="upload-icon">
                    {file ? (
                      <Check size={22} aria-hidden="true" />
                    ) : (
                      <UploadCloud size={23} aria-hidden="true" />
                    )}
                  </span>
                  <strong>
                    {file ? file.name : "Drop a PDF or TXT file here"}
                  </strong>
                  <span>
                    {file ? (
                      `${(file.size / 1024).toFixed(1)} KB · Ready to upload`
                    ) : (
                      <>
                        or <span className="browse-link">browse files</span> to
                        get started
                      </>
                    )}
                  </span>
                  <small>Choose a course to use multiple PDFs.</small>
                </label>
                <input
                  ref={fileInput}
                  className="visually-hidden"
                  id="source-file"
                  type="file"
                  accept=".pdf,.txt"
                  onChange={(event) =>
                    selectFile(event.target.files?.[0] ?? null)
                  }
                />
                {file && (
                  <button
                    className="clear-file text-button"
                    type="button"
                    onClick={() => selectFile(null)}
                  >
                    <X size={13} aria-hidden="true" /> Remove file
                  </button>
                )}
              </div>
            ) : (
              <div className="text-source">
                <label htmlFor="material" className="visually-hidden">
                  Study material text
                </label>
                <textarea
                  id="material"
                  value={materialText}
                  onChange={(event) => setMaterialText(event.target.value)}
                  rows={5}
                  placeholder="Paste lecture notes, a chapter, or the concepts you want to understand…"
                  required={sourceMode === "text"}
                />
                <span className="material-count">
                  {materialText.trim()
                    ? materialText.trim().split(/\s+/).length
                    : 0}{" "}
                  words
                </span>
              </div>
            )}
            {!materialText && !file && (
              <button
                className="sample-button"
                type="button"
                onClick={loadSample}
              >
                <Sparkles size={12} aria-hidden="true" /> Just exploring? Try
                sample material <ArrowRight size={12} aria-hidden="true" />
              </button>
            )}
          </fieldset>

          <div className="field-group">
            <label htmlFor="output-language">Practice language</label>
            <div className="select-wrap">
              <select
                id="output-language"
                value={language}
                onChange={(event) =>
                  setLanguage(event.target.value === "sq" ? "sq" : "en")
                }
              >
                <option value="en">English</option>
                <option value="sq">Shqip</option>
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </div>
          </div>
          <details className="output-settings">
            <summary>
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>
                Fine-tune your package
                <small>
                  {provider === "offline"
                    ? "Offline demo"
                    : provider === "free"
                      ? import.meta.env.VITE_HOSTED === "true"
                        ? "AI generation"
                        : "Groq Free"
                      : "Codex"}{" "}
                  · {summaryPointCount} points · {quizQuestionCount} questions ·{" "}
                  {studyDayCount} days
                </small>
              </span>
              <ChevronDown
                size={15}
                className="details-chevron"
                aria-hidden="true"
              />
            </summary>
            <div className="advanced-fields">
              <div className="field-group">
                <label htmlFor="learning-goal">
                  What would you like to focus on?
                </label>
                <textarea
                  id="learning-goal"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  rows={3}
                  required
                  maxLength={1000}
                  placeholder="An upcoming exam? A difficult concept?"
                />
              </div>
              <fieldset className="specification-fieldset">
                <legend className="settings-legend">Package size</legend>
                <div className="specification-grid">
                  <label>
                    <span>Key points</span>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={summaryPointCount}
                      onChange={(event) =>
                        setSummaryPointCount(Number(event.target.value))
                      }
                      required
                    />
                  </label>
                  <label>
                    <span>Questions</span>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={quizQuestionCount}
                      onChange={(event) =>
                        setQuizQuestionCount(Number(event.target.value))
                      }
                      required
                    />
                  </label>
                  <label>
                    <span>Study days</span>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      value={studyDayCount}
                      onChange={(event) =>
                        setStudyDayCount(Number(event.target.value))
                      }
                      required
                    />
                  </label>
                </div>
                <p className="field-hint">
                  Built around your time and your goals.
                </p>
              </fieldset>
              {import.meta.env.VITE_OFFLINE_DEMO !== "true" && (
                <fieldset className="provider-fieldset">
                  <legend>Practice mode</legend>
                  <div className="provider-switch">
                    <label className="provider-option">
                      <input
                        type="radio"
                        name="provider"
                        value="offline"
                        checked={provider === "offline"}
                        onChange={() => setProvider("offline")}
                      />
                      Offline demo
                    </label>
                    <label
                      className={`provider-option${provider === "free" ? " active" : ""}`}
                    >
                      <input
                        className="visually-hidden"
                        type="radio"
                        name="provider"
                        value="free"
                        checked={provider === "free"}
                        onChange={() => setProvider("free")}
                      />
                      <Zap size={17} aria-hidden="true" />
                      <span>
                        <strong>
                          {import.meta.env.VITE_HOSTED === "true"
                            ? "AI generation"
                            : "Groq Free"}
                        </strong>
                        <small>Fast · Quota limited</small>
                      </span>
                      <span className="radio-indicator" aria-hidden="true" />
                    </label>
                    {import.meta.env.VITE_HOSTED !== "true" && (
                      <label
                        className={`provider-option${provider === "codex" ? " active" : ""}`}
                      >
                        <input
                          className="visually-hidden"
                          type="radio"
                          name="provider"
                          value="codex"
                          checked={provider === "codex"}
                          onChange={() => setProvider("codex")}
                        />
                        <Bot size={17} aria-hidden="true" />
                        <span>
                          <strong>Codex</strong>
                          <small>Subscription</small>
                        </span>
                        <span className="radio-indicator" aria-hidden="true" />
                      </label>
                    )}
                  </div>
                </fieldset>
              )}
            </div>
          </details>
          {provider === "offline" && (
            <p className="field-hint">
              Offline demo · Rule-based practice without an AI provider.
            </p>
          )}
        </fieldset>

        {error && (
          <div className="error-text" role="alert">
            <AlertCircle size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        <div className="composer-submit">
          <button
            className="primary-button"
            type="submit"
            disabled={isSubmitting || uploading}
          >
            {isSubmitting ? (
              <>
                <LoaderCircle
                  size={17}
                  className="rotating-icon"
                  aria-hidden="true"
                />{" "}
                Sending to your agent…
              </>
            ) : (
              <>
                <Sparkles size={17} aria-hidden="true" /> Generate study package
                <ArrowRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
          <p>
            <span className="submit-dot" aria-hidden="true" /> Includes a
            summary, a quiz and a study plan.
          </p>
        </div>
      </form>
    </section>
  );
}
