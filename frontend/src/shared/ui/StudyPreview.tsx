import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  FileText,
  Layers3,
  Sparkles,
} from "lucide-react";
export function Brand({ onClick }: { onClick: () => void }) {
  return (
    <button
      className="portal-brand"
      onClick={onClick}
      aria-label="Cloud Study Agent home"
    >
      <span className="portal-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>
        Cloud{" "}<span className="portal-brand-sub">Study Agent</span>
      </span>
    </button>
  );
}
export function StudyPreview({ compact = false }: { compact?: boolean }) {
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <div
      className={`study-preview app-frame${compact ? " compact" : ""}`}
      data-enter-media
      data-visual
    >
      <div className="preview-bar">
        <span>
          <span className="preview-dot" /> Study studio
        </span>
        <span>Cloud computing</span>
        <Layers3 size={16} />
      </div>
      <div className="preview-document">
        <span className="preview-file">
          <FileText size={18} /> Course notes <span>PDF</span>
        </span>
        <div className="preview-flow">
          <span />
          <Sparkles size={17} />
          <span />
        </div>
      </div>
      <div className="preview-heading">
        <span className="portal-kicker">01 / Summary</span>
        <span className="preview-ready">
          <Check size={13} /> Ready to study
        </span>
      </div>
      <p className="preview-title">
        Cloud computing,
        <br />
        made clear.
      </p>
      <p>
        Computing resources delivered over the internet, available when you need
        them.
      </p>
      <div className="preview-definitions">
        <div>
          <span>01</span>
          <p>
            <strong>On-demand access</strong>Use compute and storage as needed.
          </p>
        </div>
        <div>
          <span>02</span>
          <p>
            <strong>Shared resources</strong>Infrastructure serves multiple
            users.
          </p>
        </div>
      </div>
      <div className="preview-quiz">
        <span className="portal-kicker">02 / Knowledge check</span>
        <p className="preview-question">What makes cloud resources elastic?</p>
        <div className="preview-answers">
          {["A fixed server capacity", "Scaling with demand"].map((text, i) => (
            <button
              key={text}
              className={
                answer === i ? (i === 1 ? "correct" : "incorrect") : ""
              }
              onClick={() => setAnswer(i)}
            >
              <span>
                {answer === i && i === 1 ? (
                  <Check size={13} />
                ) : (
                  String.fromCharCode(65 + i)
                )}
              </span>
              {text}
            </button>
          ))}
        </div>
        <div className="preview-feedback" role="status">
          {answer === null
            ? "Choose an answer to try a quiz."
            : answer === 1
              ? "Correct. Capacity adjusts as demand changes."
              : "Try again. Elasticity means capacity can change."}
        </div>
      </div>
      <div className="preview-plan">
        <BookOpen size={17} />
        <span>
          <strong>03 / Study plan</strong>Start with the core concepts
        </span>
        <ArrowUpRight size={17} />
      </div>
    </div>
  );
}
