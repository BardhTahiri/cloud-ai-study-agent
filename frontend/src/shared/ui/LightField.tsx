import { useEffect, useRef } from "react";

// A projected family of light trails. The rings bend with the selected subject.
// Draw once per selection, including the faint spill outside the horizon.
export function LightField({
  variant = 0,
  className = "",
}: {
  variant?: number;
  className?: string;
}) {
  const id = variant % 3;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const tau = 2 * Math.PI,
      { cos, sin, pow } = Math;
    ctx.globalCompositeOperation = "source-over";
    ctx.setTransform(2, 0, 0, 2, 800, 620);
    ctx.clearRect(-400, -310, 800, 620);
    let state = 128;
    const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 310);
    wash.addColorStop(0, "#071324");
    wash.addColorStop(0.4, "#0c2147");
    wash.addColorStop(0.53, "#0d34659c");
    wash.addColorStop(0.78, "#0b316422");
    wash.addColorStop(1, "#09142600");
    ctx.fillStyle = wash;
    ctx.fillRect(-400, -310, 800, 620);
    ctx.globalCompositeOperation = "lighter";
    ctx.rotate([-0.34, 0.39, -0.8][id]);
    for (let j = 0; j < 167; j++) {
      const f = j / 166,
        angle = f * tau;
      ctx.beginPath();
      for (let k = 0; k <= 440; k++) {
        const t = (k / 440) * tau;
        const ripple =
          sin(t * (3 + id) + angle * 0.72) * (18 + 6 * sin(angle)) +
          8 * cos(2 * t - angle);
        const r = 111 + f * 55 + ripple + 0.55 * sin(12 * t + f * 9);
        ctx.lineTo(r * cos(t) * 1.08, r * sin(t));
      }
      const thread = ctx.createLinearGradient(-138, -122, 140, 122);
      const a =
        (0.33 + 0.67 * pow(cos(angle * 3), 4)) * (j % 5 === 0 ? 1.5 : 0.77);
      thread.addColorStop(0, "rgba(85,206,255," + a * 0.87 + ")");
      thread.addColorStop(0.28, "rgba(17,102,229," + a * 0.44 + ")");
      thread.addColorStop(0.57, "rgba(22,54,133," + a * 0.25 + ")");
      thread.addColorStop(0.8, "rgba(45,119,255," + a * 0.67 + ")");
      thread.addColorStop(1, "rgba(97,183,255," + a * 0.82 + ")");
      ctx.strokeStyle = thread;
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
    for (let i = 0; i < 5700; i++) {
      const t = random() * tau,
        f = random();
      const r =
        138 + sin((3 + id) * t) * 17 + pow(f, 2) * 137 + (random() - 0.5) * 58;
      const light = random();
      ctx.fillStyle = "rgba(75,157,255," + light * (1 - f) * 0.7 + ")";
      const size = pow(random(), 3) * 1.6 + 0.4;
      ctx.fillRect(cos(t) * r, sin(t) * r * 0.94, size, size);
    }
  }, [id]);
  return (
    <canvas
      className={("light-field " + className).trim()}
      aria-hidden="true"
      width="1600"
      height="1240"
      ref={ref}
    />
  );
}
