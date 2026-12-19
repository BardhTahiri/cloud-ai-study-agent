import { useState } from "react";
import { ArrowUpRight, FileText, Search, Trash2 } from "lucide-react";
import type { Course, StudyTask } from "../../../types/study";

type Props = {
  tasks: StudyTask[];
  courses: Course[];
  loading: boolean;
  deleting: string | null;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  compact?: boolean;
};
export function PackageLibrary({
  tasks,
  courses,
  loading,
  deleting,
  onOpen,
  onDelete,
  compact = false,
}: Props) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [confirm, setConfirm] = useState<string | null>(null);
  const filtered = tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(query.toLowerCase()) &&
      (status === "all" || task.status === status),
  );
  const visible = compact ? filtered.slice(0, 3) : filtered;
  return (
    <section
      className="package-library"
      aria-label="Study packages"
      aria-busy={loading}
    >
      {!compact && (
        <div className="library-tools">
          <label className="library-search">
            <Search size={18} />
            <input
              aria-label="Search packages"
              placeholder="Find a study package…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      )}
      {loading ? (
        <p className="console-empty" role="status">
          Loading your packages…
        </p>
      ) : visible.length === 0 ? (
        <div className="console-empty">
          <FileText size={28} />
          <h3>
            {tasks.length ? "No matching packages" : "Your library starts here"}
          </h3>
          <p>
            {tasks.length
              ? "Try another title or status."
              : "Create a package in the studio. It will be saved here for your next session."}
          </p>
        </div>
      ) : (
        <div className="package-list">
          {visible.map((task) => (
            <article className="package-row" key={task.id}>
              <span className="package-glyph">
                <FileText size={22} />
              </span>
              <button className="package-open" onClick={() => onOpen(task.id)}>
                <span className="package-course">
                  {courses.find((course) => course.id === task.course_id)
                    ?.name || "Independent study"}
                </span>
                <strong>{task.title}</strong>
                <span className="package-date">
                  {new Date(task.created_at).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}{" "}
                  · {task.source_type.toUpperCase()}
                </span>
              </button>
              <span className={`package-status ${task.status}`}>
                {task.status}
              </span>
              <button
                className="console-icon"
                aria-label={`Open ${task.title}`}
                onClick={() => onOpen(task.id)}
              >
                <ArrowUpRight size={19} />
              </button>
              {!compact && (
                <button
                  className="console-icon"
                  disabled={deleting !== null}
                  aria-label={`Delete ${task.title}`}
                  onClick={() => setConfirm(task.id)}
                >
                  <Trash2 size={17} />
                </button>
              )}
              {confirm === task.id && (
                <div
                  className="delete-confirm"
                  role="group"
                  aria-label="Confirm package deletion"
                >
                  <span>Delete this package permanently? Saved attempts will also be deleted.</span>
                  <button
                    onClick={() => {
                      onDelete(task.id);
                      setConfirm(null);
                    }}
                  >
                    Delete package
                  </button>
                  <button onClick={() => setConfirm(null)}>Keep package</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
