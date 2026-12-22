import { useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { LightField } from "./LightField";
import "./question-orbit.css";

type Props = {
  answered: boolean[];
  current: number;
  onSelect: (index: number) => void;
  variant?: number;
  children?: ReactNode;
};

const groupSize = 12;
const pad = (n: number) => String(n).padStart(2, "0");

function point(i: number, count: number) {
  const angle = Math.PI * (0.83 + (2 * i) / count);
  return [300 + 250 * Math.cos(angle), 240 + 202 * Math.sin(angle)];
}

export function QuestionOrbit({
  answered,
  current,
  onSelect,
  variant,
  children,
}: Props) {
  const [start, setStart] = useState(
    () => Math.floor(current / groupSize) * groupSize,
  );
  const [preview, setPreview] = useState<number | null>(null);
  const group = answered.slice(start, start + groupSize);
  const end = start + group.length;
  const active = current >= start && current < end ? current : start;
  const highlighted = preview ?? active;
  if (!group.length) return null;
  function turn(offset: number) {
    setPreview(null);
    setStart(start + offset);
  }
  return (
    <div className="question-map" role="group" aria-label="Choose a question">
      <div className="question-orbit">
        <LightField variant={variant} />
        <svg
          viewBox="0 0 600 480"
          className="orbit-path"
          aria-hidden="true"
          fill="none"
        >
          <ellipse
            cx="300"
            cy="240"
            rx="250"
            ry="202"
            strokeDasharray={group.every(Boolean) ? undefined : "2 4"}
          />
          {group.map((done, i) => {
            if (!done || group.length === 1) return null;
            const [x, y] = point(i, group.length);
            const [ex, ey] = point(i + 1, group.length);
            return <path key={i} d={`M${x} ${y} A250 202 0 0 1 ${ex} ${ey}`} />;
          })}
        </svg>
        {children ? (
          <div className="orbit-center">{children}</div>
        ) : (
          <button
            type="button"
            className="orbit-center"
            onClick={() => onSelect(highlighted)}
          >
            <span>Question </span>
            <strong>{pad(highlighted + 1)}</strong>
            <span> of {pad(answered.length)}</span>
          </button>
        )}
        {group.map((done, i) => {
          const index = start + i;
          const [x, y] = point(i, group.length);
          return (
            <button
              key={index}
              type="button"
              className="orbit-dot"
              style={{ left: x / 6 + "%", top: y / 4.8 + "%" }}
              aria-label={`Question ${index + 1}, ${done ? "answered" : "unanswered"}`}
              aria-current={index === current ? "step" : undefined}
              data-answered={done}
              onClick={() => onSelect(index)}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setPreview(index);
              }}
              onPointerLeave={() => setPreview(null)}
              onFocus={() => setPreview(index)}
              onBlur={() => setPreview(null)}
            >
              <span>{index + 1}</span>
            </button>
          );
        })}
      </div>
      {answered.length > groupSize && (
        <div className="orbit-pager">
          <button
            type="button"
            disabled={!start}
            aria-label="Previous questions"
            onClick={() => turn(-groupSize)}
          >
            <ArrowLeft size={17} />
          </button>
          <span aria-live="polite">
            Questions {start + 1}–{end}
          </span>
          <button
            type="button"
            disabled={end === answered.length}
            aria-label="Next questions"
            onClick={() => turn(groupSize)}
          >
            <ArrowRight size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
