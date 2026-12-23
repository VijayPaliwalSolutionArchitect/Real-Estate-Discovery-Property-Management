"use client";

import * as React from "react";
import { useTheme } from "@/lib/theme";

/**
 * Interactive Hero Network Constellation Canvas (adapted from reference Home 1 #net).
 * Reacts gently to pointer proximity, switches palette between Azure Dark & Amber Light,
 * pauses when offscreen, and respects prefers-reduced-motion.
 */
export function NetworkCanvas() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();

  React.useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    let mx = -999;
    let my = -999;
    let run = true;
    let rafId = 0;

    interface Point {
      x: number;
      y: number;
      vx: number;
      vy: number;
    }

    let pts: Point[] = [];

    function resize() {
      if (!cv || !ctx) return;
      const r = cv.getBoundingClientRect();
      W = r.width;
      H = r.height;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(55, (W * H) / 14000));
      pts = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
      }));
    }

    const dotColor = theme === "dark" ? "rgba(80, 230, 255, 0.72)" : "rgba(217, 93, 22, 0.55)";
    const lineBase = theme === "dark" ? "45, 160, 255" : "234, 88, 12";

    function frame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (!reduce) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > W) p.vx *= -1;
          if (p.y < 0 || p.y > H) p.vy *= -1;
        }
        const dm = Math.hypot(p.x - mx, p.y - my);
        if (dm < 120) {
          p.x += (p.x - mx) * 0.004;
          p.y += (p.y - my) * 0.004;
        }
        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < pts.length; j++) {
          const q = pts[j];
          const d = Math.hypot(p.x - q.x, p.y - q.y);
          if (d < 130) {
            ctx.strokeStyle = `rgba(${lineBase}, ${(0.28 * (1 - d / 130)).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      if (run && !reduce) {
        rafId = requestAnimationFrame(frame);
      }
    }

    resize();
    frame();

    const parent = cv.parentElement;
    const onMove = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
    };
    parent?.addEventListener("pointermove", onMove);
    window.addEventListener("resize", resize);

    const io = new IntersectionObserver((entries) => {
      const visible = entries[0]?.isIntersecting ?? false;
      if (visible && !run) {
        run = true;
        frame();
      }
      run = visible;
    });
    io.observe(cv);

    return () => {
      run = false;
      cancelAnimationFrame(rafId);
      parent?.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      io.disconnect();
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
    />
  );
}
