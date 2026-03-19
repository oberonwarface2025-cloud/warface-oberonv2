import { useEffect, useRef } from "react";

interface GridPatternProps {
  className?: string;
}

const GridPattern = ({ className = "" }: GridPatternProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let mouse = { x: -1000, y: -1000 };

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      if (!rect) return;
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    const handleMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const handleLeave = () => {
      mouse = { x: -1000, y: -1000 };
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const gap = 40;
      const dotSize = 1;
      const radius = 150;

      for (let x = 0; x < canvas.width; x += gap) {
        for (let y = 0; y < canvas.height; y += gap) {
          const dist = Math.hypot(mouse.x - x, mouse.y - y);
          const closeness = Math.max(0, 1 - dist / radius);
          const alpha = 0.06 + closeness * 0.35;
          const size = dotSize + closeness * 2;

          ctx.beginPath();
          ctx.arc(x, y, size, 0, Math.PI * 2);
          ctx.fillStyle = `hsla(0, 0%, 100%, ${alpha})`;
          ctx.fill();

          if (closeness > 0.1) {
            // draw subtle connecting lines to neighbors
            const neighbors = [
              [x + gap, y],
              [x, y + gap],
            ];
            neighbors.forEach(([nx, ny]) => {
              const nDist = Math.hypot(mouse.x - nx, mouse.y - ny);
              const nClose = Math.max(0, 1 - nDist / radius);
              if (nClose > 0.05) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(nx, ny);
                ctx.strokeStyle = `hsla(0, 85%, 55%, ${Math.min(closeness, nClose) * 0.3})`;
                ctx.lineWidth = 0.5;
                ctx.stroke();
              }
            });
          }
        }
      }
      animId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    canvas.parentElement?.addEventListener("mousemove", handleMove);
    canvas.parentElement?.addEventListener("mouseleave", handleLeave);
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      canvas.parentElement?.removeEventListener("mousemove", handleMove);
      canvas.parentElement?.removeEventListener("mouseleave", handleLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 z-0 ${className}`}
    />
  );
};

export default GridPattern;
