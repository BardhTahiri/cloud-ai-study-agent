import { FileText, Cloud, BookOpen, Check } from "lucide-react";
import "./cloud-route.css";

export function CloudRoute({
  progress = 0,
  compact = false,
}: {
  progress?: number;
  compact?: boolean;
}) {
  const t = Math.max(0, Math.min(1, progress));
  return (
    <div className={`cloud-route${compact ? " cloud-route--compact" : ""}`}>
      <svg
        className="cloud-route-track"
        viewBox="0 0 1000 280"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M100 180 C300 80 700 80 900 180"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M100 180 C300 80 700 80 900 180"
          stroke="#83caff"
          strokeWidth="2"
          pathLength="1"
          strokeDasharray="1"
          strokeDashoffset={1 - t}
        />
        <g style={{ offsetPath: 'path("M100 180 C300 80 700 80 900 180")', offsetDistance: `${t * 100}%`, offsetRotate: "0deg" }}>
          <circle r="11" fill="#0a0d14" stroke="#83caff" strokeWidth="2" />
          <circle r="4" fill="#d7edff" />
        </g>
      </svg>
      <div className="cloud-route-stations">
        <div className={`route-station ${t < 0.35 ? "is-current" : ""}`}>
          <FileText aria-hidden="true" />
          <strong>Your material</strong>
          <span>PDF or text</span>
        </div>
        <div
          className={`route-station route-cloud ${t >= 0.35 && t < 0.85 ? "is-current" : ""}`}
        >
          <Cloud aria-hidden="true" />
          <strong>Cloud agent</strong>
          <span>Background processing</span>
        </div>
        <div className={`route-station ${t >= 0.85 ? "is-current" : ""}`}>
          {t >= 0.85 ? (
            <Check aria-hidden="true" />
          ) : (
            <BookOpen aria-hidden="true" />
          )}
          <strong>Study package</strong>
          <span>Summary / Quiz / Plan</span>
        </div>
      </div>
    </div>
  );
}
