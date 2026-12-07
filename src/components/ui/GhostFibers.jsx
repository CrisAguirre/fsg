import { useEffect, useRef } from "react";
import "./GhostFibers.css";

// Adaptación ligera del efecto Ghost Fibers de React Bits.
// Dibuja cintas de fibras en canvas 2D (sin WebGL ni shaders) para que el loader
// nunca bloquee el hilo principal ni retrase la carga de la app.
const RIBBONS = [
  { y: 0.28, amp: 0.09, freq: 2.1, drift: 0.16, alpha: 0.22, width: 1.4 },
  { y: 0.52, amp: 0.13, freq: 1.4, drift: -0.1, alpha: 0.16, width: 1.1 },
  { y: 0.76, amp: 0.1, freq: 2.7, drift: 0.12, alpha: 0.13, width: 1.6 },
];

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function hexToRgba(hex, alpha) {
  const value = String(hex || "").replace("#", "");
  const full = value.length === 3
    ? value.split("").map((c) => c + c).join("")
    : value.padEnd(6, "0").slice(0, 6);
  const n = Number.parseInt(full, 16);
  if (!Number.isFinite(n)) return `rgba(120,120,120,${alpha})`;
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export default function GhostFibers({
  className = "",
  lightMode = false,
  lineColor = "",
  glowColor = "",
  secondaryColor = "",
  speed = 0.35,
  density = 1,
  ...rest
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!container || !canvas || !ctx) return undefined;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const colors = {
      line: lineColor || (lightMode ? "#111111" : "#f2f2f2"),
      glow: glowColor || (lightMode ? "#404040" : "#c8c8c8"),
      secondary: secondaryColor || (lightMode ? "#666666" : "#8a8a8a"),
    };
    const fibers = Math.round(clamp(18 * density, 8, 40));
    const steps = 56;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let time = 0;
    let raf = 0;
    let last = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";

      for (const ribbon of RIBBONS) {
        const baseY = height * ribbon.y;
        for (let f = 0; f < fibers; f += 1) {
          const spread = (f / Math.max(fibers - 1, 1) - 0.5) * height * 0.16;
          const wobble = Math.sin(f * 1.7 + time * 0.6) * height * 0.012;
          const color = f % 3 === 0 ? colors.glow : f % 3 === 1 ? colors.line : colors.secondary;
          const alpha = ribbon.alpha * (0.35 + 0.65 * Math.abs(Math.sin(f * 0.91 + time * 0.4)));

          ctx.beginPath();
          for (let i = 0; i <= steps; i += 1) {
            const x = i / steps;
            const px = x * width;
            const py =
              baseY +
              spread +
              wobble +
              Math.sin(x * Math.PI * 2 * ribbon.freq + time * ribbon.drift + f * 0.11) * height * ribbon.amp +
              Math.sin(x * Math.PI * 2 * (ribbon.freq * 2.4) - time * 0.22 + f * 0.05) * height * 0.018;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = hexToRgba(color, alpha);
          ctx.lineWidth = ribbon.width;
          ctx.stroke();

          // Halo tenue: da la sensación de fibra luminosa sin usar shadowBlur.
          if (f % 4 === 0) {
            ctx.strokeStyle = hexToRgba(color, alpha * 0.18);
            ctx.lineWidth = ribbon.width * 4;
            ctx.stroke();
          }
        }
      }
    };

    const frame = (now) => {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt * Math.max(0.05, speed);
      draw();
      raf = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (reduce) {
        draw();
        return;
      }
      if (!raf) {
        last = 0;
        raf = window.requestAnimationFrame(frame);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        if (raf) window.cancelAnimationFrame(raf);
        raf = 0;
      } else {
        start();
      }
    };

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    document.addEventListener("visibilitychange", onVisibility);
    resize();
    start();

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [lightMode, lineColor, glowColor, secondaryColor, speed, density]);

  return (
    <div ref={containerRef} className={`ghost-fibers-container ${className}`.trim()} {...rest}>
      <canvas ref={canvasRef} className="ghost-fibers-canvas" aria-hidden="true" />
    </div>
  );
}
