import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  FolderOpen,
  LogOut,
  Plus,
  Search,
  X,
} from "lucide-react";
import { Brand } from "../../shared/ui/StudyPreview";
import { RecentPractice } from "./components/RecentPractice";
import { StudyComposer } from "./components/StudyComposer";
import { TaskResult } from "./components/TaskResult";
import { PackageLibrary } from "./components/PackageLibrary";
import { useStudyWorkspace } from "./hooks/useStudyWorkspace";
import type { StudyTask } from "../../types/study";

type View = "studio" | "library" | "courses" | "package" | "create";
const views = [
  { id: "studio", label: "Study studio" },
  { id: "library", label: "My library" },
  { id: "courses", label: "Courses" },
] as const;
function currentView(): View {
  const value = window.location.hash.slice(1).split("/")[0];
  return ["studio", "library", "courses", "package", "create"].includes(value)
    ? (value as View)
    : "studio";
}
export function Workspace({
  user,
  onLogout,
}: {
  user: { name: string };
  onLogout: () => void;
}) {
  const data = useStudyWorkspace();
  const [view, setView] = useState<View>(currentView);
  const [courseName, setCourseName] = useState("");
  useEffect(() => {
    const changed = () => {
      setView(currentView());
      const id = window.location.hash.split("/")[1];
      if (id && currentView() === "package") {
        try {
          data.setSelectedTaskId(decodeURIComponent(id));
        } catch {
          data.setSelectedTaskId(null);
        }
      }
      if (currentView() === "library") window.scrollTo(0, 0);
    };
    changed();
    window.addEventListener("hashchange", changed);
    return () => window.removeEventListener("hashchange", changed);
  }, []);
  function go(next: View) {
    window.location.hash = next;
    setView(next);
    window.scrollTo(0, 0);
  }
  function open(id: string) {
    data.setSelectedTaskId(id);
    setView("package");
    window.scrollTo(0, 0);
    window.location.hash = `package/${encodeURIComponent(id)}`;
  }
  function created(task: StudyTask) {
    data.addTask(task);
    open(task.id);
  }
  const libraryProps = {
    tasks: data.tasks,
    courses: data.courses,
    loading: data.isLoading,
    deleting: data.deletingTaskId,
    onOpen: open,
    onDelete: data.handleDeleteTask,
  };
  function create() {
    go("create");
    requestAnimationFrame(() =>
      document.getElementById("package-title")?.focus({ preventScroll: true }),
    );
  }
  function search() {
    go("library");
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLInputElement>(".library-search input")
        ?.focus(),
    );
  }
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
  return (
    <div className="study-console">
      <a
        className="skip-link"
        href="#workspace"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("workspace")?.focus();
        }}
      >
        Skip to workspace
      </a>
      <header className="studio-mast">
        <Brand onClick={() => go("studio")} />
        <nav aria-label="Workspace navigation">
          {views.map(({ id, label }) => (
            <button
              key={id}
              aria-current={view === id ? "page" : undefined}
              onClick={() => go(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="studio-tools">
          <button
            className="console-icon"
            aria-label="Search packages"
            title="Search packages"
            onClick={search}
          >
            <Search size={19} />
          </button>
          <button
            className="console-icon"
            aria-label="New package"
            title="Create a package"
            onClick={create}
          >
            <Plus size={21} />
          </button>
          <span
            className="account-avatar"
            title={user.name}
            aria-label={user.name}
            role="img"
          >
            {initials}
          </span>
          <button
            className="console-icon"
            aria-label="Sign out"
            title="Sign out"
            onClick={onLogout}
          >
            <LogOut size={17} />
          </button>
        </div>
      </header>
      <main className="console-main" id="workspace" tabIndex={-1}>
        {view !== "studio" && (
          <section className="console-intro">
            <h1>
              {view === "create" ? (
                <>
                  Create a <em>package</em>
                </>
              ) : view === "library" ? (
                <>
                  My <em>library</em>
                </>
              ) : view === "courses" ? (
                <>
                  My <em>courses</em>
                </>
              ) : (
                <>
                  Study <em>package</em>
                </>
              )}
            </h1>
            {view === "library" && (
              <button className="console-create" onClick={create}>
                <Plus size={17} />
                Create a package
              </button>
            )}
          </section>
        )}
        {data.error && (
          <div className="console-error" role="alert">
            <span>{data.error}</span>
            <button onClick={() => void data.loadWorkspace()}>Retry</button>
            <button
              aria-label="Dismiss error"
              onClick={() => data.setError("")}
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div hidden={view !== "studio" && view !== "create"}>
          {view === "studio" && (
            <RecentPractice
              name={user.name.split(" ")[0]}
              courses={data.courses}
              tasks={data.tasks}
              loading={data.isLoading}
              onCreate={create}
            />
          )}
          <div className="studio-layout">
            <StudyComposer
              courses={data.courses}
              courseId={data.courseId}
              onCourseChange={data.setCourseId}
              onTaskCreated={created}
            />
            <aside className="studio-companion">
              {data.tasks.length > 0 && (
                <div className="console-metrics">
                  {[
                    ["Saved packages", data.tasks.length],
                    ["Ready to study", data.completedCount],
                    ["In progress", data.activeTasks.length],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>
                        {data.isLoading ? "—" : String(value).padStart(2, "0")}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
              <div className="recent-heading">
                <h2>
                  {data.tasks.length ? "Recent packages" : "Your library"}
                </h2>
                <button
                  className="console-icon"
                  aria-label="View all packages"
                  onClick={() => go("library")}
                >
                  <ArrowUpRight size={20} />
                </button>
              </div>
              <PackageLibrary {...libraryProps} compact />
            </aside>
          </div>
        </div>
        {view === "library" && <PackageLibrary {...libraryProps} />}
        {view === "courses" && (
          <section className="courses-view">
            <form
              className="course-create"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await data.handleCreateCourse(courseName))
                  setCourseName("");
              }}
            >
              <label htmlFor="new-course">Start a new course</label>
              <div>
                <input
                  id="new-course"
                  required
                  minLength={2}
                  maxLength={120}
                  placeholder="e.g. Distributed systems"
                  value={courseName}
                  onChange={(e) => setCourseName(e.target.value)}
                />
                <button
                  className="console-create"
                  disabled={data.isCreatingCourse || data.isLoading}
                >
                  <Plus size={18} />
                  {data.isCreatingCourse ? "Creating…" : "Add course"}
                </button>
              </div>
            </form>
            {data.isLoading ? (
              <p role="status">Loading courses…</p>
            ) : data.courses.length === 0 ? (
              <p className="console-empty">
                Add your first course to organize your study packages.
              </p>
            ) : (
              <div className="course-grid">
                {data.courses.map((course, index) => (
                  <article key={course.id}>
                    <span className="console-label">
                      COURSE / {String(index + 1).padStart(2, "0")}
                    </span>
                    <FolderOpen size={32} />
                    <h2>{course.name}</h2>
                    <p>
                      {
                        data.tasks.filter(
                          (task) => task.course_id === course.id,
                        ).length
                      }{" "}
                      study packages
                    </p>
                    <button
                      onClick={() => {
                        data.setCourseId(course.id);
                        create();
                      }}
                    >
                      Create a package <ArrowRight size={18} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        {view === "package" && (
          <div className="reader-view">
            <button className="reader-back" onClick={() => go("library")}>
              ← Back to library
            </button>
            <TaskResult task={data.selectedTask} isLoading={data.isLoading} />
            <button className="reader-back" onClick={create}>
              Create another package <ArrowRight size={17} />
            </button>
          </div>
        )}
        <footer className="console-footer">
          <span>Cloud Study Agent</span>
          <span>Your material. Your pace.</span>
        </footer>
      </main>
    </div>
  );
}
