import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { CloudRoute } from "../../shared/ui/CloudRoute";
const chapters = [
  {
    title: "Start with what you have.",
    body: "Your lecture notes, a PDF, a chapter you need to understand. Add your material and choose what to focus on.",
    label: "Send your material",
  },
  {
    title: "Let the cloud take it from here.",
    body: "Your request enters the queue. The background agent works on your study package, so you can leave the page and come back later.",
    label: "Follow the request",
  },
  {
    title: "Come back ready to study.",
    body: "Review a focused summary, test yourself with a quiz, and follow a study plan. Your package stays in your library.",
    label: "Explore the package",
  },
];
export function CloudJourney({ onStart }: { onStart: () => void }) {
  const root = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [manual, setManual] = useState<number | null>(null);
  useEffect(() => {
    const media = window.matchMedia(
      "(prefers-reduced-motion: reduce), (max-width: 700px)",
    );
    let frame = 0;
    const update = () => {
      frame = 0;
      if (!root.current || media.matches) return;
      const rect = root.current.getBoundingClientRect();
      const value = Math.max(
        0,
        Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)),
      );
      setProgress(value);
    };
    const scroll = () => {
      if (media.matches) return;
      setManual(null);
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", update);
    media.addEventListener("change", update);
    update();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", update);
      media.removeEventListener("change", update);
    };
  }, []);
  const value = manual ?? progress;
  const stage = value < 0.34 ? 0 : value < 0.8 ? 1 : 2;
  return (
    <section
      className="cloud-journey"
      id="cloud-journey"
      ref={root}
      aria-labelledby="journey-title"
    >
      <div className="journey-sticky">
        <div className="wrap">
          <div className="journey-heading">
            <h2 id="journey-title">
              A little input.
              <br />
              <span>A whole new way in.</span>
            </h2>
            <p>
              Follow your material from the first upload to your next study
              session.
            </p>
          </div>
          <CloudRoute progress={value} />
          <div
            className="journey-controls"
            aria-label="Explore the cloud workflow"
          >
            {chapters.map((chapter, index) => (
              <button
                id={`journey-step-${index}`}
                key={chapter.label}
                aria-pressed={stage === index}
                onClick={() => setManual(index / 2)}
              >
                <span>{String(index + 1).padStart(2, "0")}</span>
                {chapter.label}
                <ArrowRight size={17} />
              </button>
            ))}
          </div>
          <div className="journey-story">
            <div>
              <h3>{chapters[stage].title}</h3>
              <p>{chapters[stage].body}</p>
            </div>
            {stage === 2 ? (
              <button className="portal-button" onClick={onStart}>
                Create your study package <ArrowRight size={18} />
              </button>
            ) : (
              <span className="journey-scroll">
                <ArrowDown size={18} /> Scroll to follow the journey
              </span>
            )}
          </div>
          <p className="journey-note">
            Illustrated workflow. Your workspace shows the actual status of each
            request.
          </p>
        </div>
      </div>
    </section>
  );
}
