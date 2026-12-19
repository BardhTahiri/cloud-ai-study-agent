import { useEffect, useState } from "react";
import { recentPractice, type Activity } from "../../../api/client";

export function RecentPractice() {
  const [items, setItems] = useState<Activity[]>();
  const [failed, setFailed] = useState(false);
  const [revision, reload] = useState(0);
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
        Could not load recent practice.{" "}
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
  if (!items) return <p role="status">Checking saved practice...</p>;
  if (!items.length) return null;
  return (
    <section aria-label="Recent practice" className="recent-practice">
      <h2>Recent practice</h2>
      {items.map((item) => (
        <a key={item.task_id} href={`#package/${item.task_id}/quiz`}>
          <span>
            <strong>{item.title}</strong>
            <small>
              Attempt {item.number} · {item.answered} of {item.total} answered ·{" "}
              {new Date(item.updated_at).toLocaleDateString()}
            </small>
          </span>
          {item.answered === item.total ? "Review quiz" : "Continue studying"}
        </a>
      ))}
    </section>
  );
}
