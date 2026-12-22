import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  CircleCheck,
  FileText,
  Layers3,
} from "lucide-react";
import {
  getAttempt,
  recentPractice,
  type Activity,
  type Attempt,
} from "../../../api/client";
import type { Course, StudyTask } from "../../../types/study";
import { LightField } from "../../../shared/ui/LightField";
import { QuestionOrbit } from "../../../shared/ui/QuestionOrbit";
import "../practice.css";

type Props = {
  name: string;
  courses: Course[];
  tasks: Pick<StudyTask, "id" | "status" | "course_id" | "source_type">[];
  loading: boolean;
  onCreate: () => void;
};

function packagePath(id: string) {
  return "#package/" + encodeURIComponent(id);
}

function lastStudied(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Today";
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StudioWelcome({ name, tasks, onCreate }: Props) {
  const ready = tasks.find((task) => task.status === "completed");
  return (
    <section className="studio-welcome">
      <div>
        <span className="practice-label">
          <BookOpen size={17} />
          Study studio
        </span>
        <h1>
          Make room for your <em>next idea,</em> <bdi>{name}</bdi>.
        </h1>
        {ready ? (
          <a className="study-resume" href={packagePath(ready.id)}>
            Open latest package <ArrowRight size={18} />
          </a>
        ) : (
          <button className="study-resume" onClick={onCreate}>
            Create a package <ArrowRight size={18} />
          </button>
        )}
      </div>
      <div className="welcome-field" aria-hidden="true">
        <LightField />
        <BookOpen size={40} strokeWidth={1.25} />
      </div>
    </section>
  );
}

// Counts alone can't identify gaps. Read only the chosen attempt, and never
// use an answer belonging to the previous selection while it loads.
function PracticeFocus({
  item,
  course,
  variant,
}: {
  item: Activity;
  course?: string;
  variant: number;
}) {
  const [attempt, setAttempt] = useState<Attempt>();
  const [failed, setFailed] = useState(false);
  const [revision, reload] = useState(0);
  useEffect(() => {
    let active = true;
    getAttempt(item.task_id)
      .then((data) => {
        if (active) setAttempt(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [item.task_id, revision]);
  const answers = attempt?.question_ids.map((key) =>
    Boolean(attempt.answers[key]),
  );
  const total = answers?.length ?? item.total;
  const count = answers?.filter(Boolean).length ?? item.answered;
  const done = count === total;
  const next = Math.max(0, answers?.indexOf(false) ?? 0);
  const path = packagePath(item.task_id) + "/quiz";
  const title = item.title.trim();
  const words = title.split(/\s+/);
  const last = words.length > 1 ? words.pop() : null;
  const size =
    title.length > 34
      ? "long"
      : title.length > 17 || (last?.length ?? title.length) > 11
        ? "medium"
        : "short";
  return (
    <div className="practice-focus">
      <div className="practice-copy">
        <span className="practice-label">
          <Bookmark size={17} />
          {course ?? "Practice quiz"}
        </span>
        <h1 id="selected-quiz" data-size={size} dir="auto">
          {words.join(" ")}
          {last && (
            <>
              {" "}
              <span>{last}</span>
            </>
          )}
        </h1>
        <p>
          {count} of {total} answered <i aria-hidden="true" /> Attempt{" "}
          {attempt?.number ?? item.number}
        </p>
        <a
          className="study-resume"
          id="current-practice"
          aria-describedby="selected-quiz"
          href={path}
        >
          {done ? "Review quiz" : "Continue studying"} <ArrowRight size={18} />
        </a>
      </div>
      {answers?.length ? (
        <QuestionOrbit
          answered={answers}
          current={next}
          variant={variant}
          onSelect={(i) => {
            window.location.hash = path + "/" + (i + 1);
          }}
        />
      ) : (
        <div className="practice-wait" role="status">
          {failed ? (
            <>
              Could not load the question map.
              <button
                onClick={() => {
                  setFailed(false);
                  reload(revision + 1);
                }}
              >
                Retry map
              </button>
            </>
          ) : (
            "Loading questions…"
          )}
        </div>
      )}
    </div>
  );
}

export function RecentPractice(props: Props) {
  const [items, setItems] = useState<Activity[]>();
  const [failed, setFailed] = useState(false);
  const [revision, reload] = useState(0);
  const [choice, select] = useState<string>();
  useEffect(() => {
    let active = true;
    recentPractice()
      .then((data) => {
        if (active) setItems(data);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [revision]);

  if (failed)
    return (
      <div className="console-error" role="alert">
        Could not load recent practice.
        <button
          onClick={() => {
            setFailed(false);
            reload(revision + 1);
          }}
        >
          Retry
        </button>
      </div>
    );
  if (!items || props.loading)
    return <p role="status">Checking saved practice…</p>;
  const available = items.filter(
    (item) => item.total > 0 && props.tasks.some((t) => t.id === item.task_id),
  );
  const selected =
    available.find((i) => i.task_id === choice) ??
    available.find((i) => i.answered < i.total) ??
    available[0];
  if (!selected) return <StudioWelcome {...props} />;
  const task = props.tasks.find((t) => t.id === selected.task_id);
  const course = props.courses.find((c) => c.id === task?.course_id);

  return (
    <section className="recent-practice" aria-label="Recent practice">
      <PracticeFocus
        key={selected.task_id}
        item={selected}
        course={course?.name}
        variant={available.indexOf(selected)}
      />
      <div className="practice-heading">
        <h2>
          Recent <em>practice</em>
        </h2>
        <a href="#library">
          My library <ArrowUpRight size={15} />
        </a>
      </div>
      <div className="practice-tracks">
        {available.map((item) => {
          const active = selected === item;
          const finished = item.answered === item.total;
          const source = props.tasks.find((t) => t.id === item.task_id);
          const Icon =
            source?.source_type === "pdf"
              ? FileText
              : source?.course_id
                ? Layers3
                : BookOpen;
          return (
            <button
              key={item.task_id}
              aria-pressed={active}
              className="practice-track"
              onClick={(event) => {
                if (active) {
                  window.location.hash = packagePath(item.task_id) + "/quiz";
                  return;
                }
                select(item.task_id);
                if (event.detail > 0) window.scrollTo(0, 0);
                else
                  requestAnimationFrame(() =>
                    document.getElementById("current-practice")?.focus(),
                  );
              }}
            >
              <Icon size={23} strokeWidth={1.6} />
              <span>
                <strong dir="auto">{item.title}</strong>
                <small>
                  <time dateTime={item.updated_at}>
                    {lastStudied(item.updated_at)}
                  </time>{" "}
                  ·{" "}
                  {finished
                    ? "Completed"
                    : `${item.answered} of ${item.total} answered`}
                </small>
              </span>
              <span className="visually-hidden">
                {active
                  ? finished
                    ? "Review quiz"
                    : "Continue studying"
                  : "Select quiz"}
              </span>
              {active ? (
                <ArrowRight size={19} aria-hidden="true" />
              ) : finished ? (
                <CircleCheck size={18} />
              ) : (
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="9" stroke="var(--console-line)" />
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    transform="rotate(-90 12 12)"
                    stroke="currentColor"
                    strokeLinecap="round"
                    pathLength="100"
                    strokeDasharray={
                      (item.answered / item.total) * 100 + " 100"
                    }
                  />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
