import { BrainCircuit, CircleHelp, FileText, ListChecks } from "lucide-react";

export function LearningOrbit({ active = false }: { active?: boolean }) {
  return (
    <div
      className={`learning-orbit${active ? " is-active" : ""}`}
      aria-hidden="true"
    >
      <div className="orbit-grid" />
      <div className="orbit-halo" />
      <div className="orbit-ring ring-one">
        <span />
      </div>
      <div className="orbit-ring ring-two">
        <span />
      </div>
      <div className="orbit-ring ring-three" />
      <div className="orbit-core">
        <BrainCircuit size={43} strokeWidth={1.25} />
      </div>
      <span className="orbit-spark spark-one" />
      <span className="orbit-spark spark-two" />
      <span className="orbit-spark spark-three" />
      <span className="orbit-chip chip-summary">
        <FileText size={13} /> Key ideas
      </span>
      <span className="orbit-chip chip-quiz">
        <CircleHelp size={13} /> Aha moments
      </span>
      <span className="orbit-chip chip-plan">
        <ListChecks size={13} /> A clear plan
      </span>
    </div>
  );
}
