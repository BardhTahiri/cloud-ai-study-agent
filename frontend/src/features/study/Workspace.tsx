import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Command,
  FolderOpen,
  Layers3,
  LogOut,
  Plus,
  Sparkles,
  X,
} from "lucide-react";
import { Brand } from "../../shared/ui/StudyPreview";
import { RecentPractice } from "./components/RecentPractice";
import { StudyComposer } from "./components/StudyComposer";
import { TaskResult } from "./components/TaskResult";
import { PackageLibrary } from "./components/PackageLibrary";
import { useStudyWorkspace } from "./hooks/useStudyWorkspace";
import type { StudyTask } from "../../types/study";

type View = "studio" | "library" | "courses" | "package";
const views = [
  { id: "studio", label: "Study studio", icon: Command },
  { id: "library", label: "My library", icon: Layers3 },
  { id: "courses", label: "Courses", icon: FolderOpen },
] as const;
function currentView(): View {
  const value = window.location.hash.slice(1).split("/")[0];
  return ["studio", "library", "courses", "package"].includes(value)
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
      if (id) data.setSelectedTaskId(decodeURIComponent(id));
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
    go("package");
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
  const title =
    view === "studio"
      ? `Make room for your next idea, ${user.name.split(" ")[0]}.`
      : view === "library"
        ? "Everything you’re learning."
        : view === "courses"
          ? "A place for every subject."
          : "Time to make it stick.";
  return (
    <div className="study-console">
      <a className="skip-link" href="#workspace">
        Skip to workspace
      </a>
      <aside className="console-rail">
        <Brand onClick={() => go("studio")} />
        <span className="console-label rail-label">WORKSPACE / 01</span>
        <nav aria-label="Workspace navigation">
          {views.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              aria-current={view === id ? "page" : undefined}
              onClick={() => go(id)}
            >
              <Icon size={19} />
              {label}
              {id === "library" && <span>{data.tasks.length}</span>}
            </button>
          ))}
        </nav>
        <button className="console-create" onClick={() => go("studio")}>
          <Plus size={18} /> Create a package
        </button>
        <div className="rail-bottom">
          <span className="account-avatar">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div>
            <strong>{user.name}</strong>
            <span>Personal workspace</span>
          </div>
          <button
            className="console-icon"
            aria-label="Sign out"
            onClick={onLogout}
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main className="console-main" id="workspace" tabIndex={-1}>
        <header className="console-top">
          <span>
            Workspace <span>/</span>{" "}
            {view === "package"
              ? "Study package"
              : views.find((item) => item.id === view)?.label}
          </span>
          <span className="console-label">CLOUD STUDY AGENT</span>
        </header>
        <section className="console-intro">
          <div>
            <span className="console-label">
              <span className="console-dot" /> YOUR LEARNING, CONNECTED
            </span>
            <h1>{title}</h1>
            <p>
              {view === "studio"
                ? "Bring your material. Leave with a clearer path through it."
                : view === "library"
                  ? "Pick up a saved package and keep moving forward."
                  : view === "courses"
                    ? "Keep related materials together, from the first lecture to the final exam."
                    : "Review the ideas, test your recall, and plan your next session."}
            </p>
          </div>
          <div className="console-index" aria-hidden="true">
            {view === "studio"
              ? "01"
              : view === "library"
                ? "02"
                : view === "courses"
                  ? "03"
                  : "04"}
            <span>STUDY / SPACE</span>
          </div>
        </section>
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
        <div hidden={view !== "studio"}>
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
          {view === "studio" && <RecentPractice />}
          <div className="studio-layout">
            <StudyComposer
              courses={data.courses}
              courseId={data.courseId}
              onCourseChange={data.setCourseId}
              onTaskCreated={created}
            />
            <aside className="studio-companion">
              <div className="workflow-visual">
                <span className="console-label">
                  FROM SOURCE TO UNDERSTANDING
                </span>
                <div className="workflow-source">
                  <BookOpen size={32} />
                  <span>Your course material</span>
                </div>
                <div className="workflow-line" />
                <div className="workflow-core">
                  <Sparkles size={28} />
                  <span>Study agent</span>
                </div>
                <div className="workflow-outputs">
                  <span>
                    01
                    <br />
                    <strong>Summarize</strong>
                  </span>
                  <span>
                    02
                    <br />
                    <strong>Practice</strong>
                  </span>
                  <span>
                    03
                    <br />
                    <strong>Plan</strong>
                  </span>
                </div>
              </div>
              <div className="recent-heading">
                <h2>Pick up where you left off</h2>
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
                        go("studio");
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
            <button className="reader-back" onClick={() => go("studio")}>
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
