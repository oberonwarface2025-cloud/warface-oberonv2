import { useEffect, useRef, useState } from "react";

interface MouseGlowProps {
  color?: string;
  size?: number;
  opacity?: number;
  children: React.ReactNode;
  className?: string;
}

const MouseGlow = ({ color = "hsl(var(--primary))", size = 400, opacity = 0.07, children, className = "" }: MouseGlowProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const glow = glowRef.current;
    if (!container || !glow) return;

    const handleMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      glow.style.opacity = "1";
      glow.style.background = `radial-gradient(${size}px circle at ${x}px ${y}px, ${color} 0%, transparent 70%)`;
    };

    const handleLeave = () => {
      glow.style.opacity = "0";
    };

    container.addEventListener("mousemove", handleMove);
    container.addEventListener("mouseleave", handleLeave);
    return () => {
      container.removeEventListener("mousemove", handleMove);
      container.removeEventListener("mouseleave", handleLeave);
    };
  }, [color, size]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        ref={glowRef}
        className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-500"
        style={{ opacity: 0 }}
      />
      {children}
    </div>
  );
};

export default MouseGlow;
