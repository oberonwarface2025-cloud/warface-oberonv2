import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const ParallaxShapesAnimation = () => {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMouse({
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const shapes = [
    { type: "cube", x: "15%", y: "20%", size: 80, depth: 30, delay: 0 },
    { type: "diamond", x: "75%", y: "15%", size: 60, depth: 50, delay: 1 },
    { type: "triangle", x: "60%", y: "70%", size: 70, depth: 20, delay: 2 },
    { type: "cube", x: "25%", y: "75%", size: 50, depth: 40, delay: 0.5 },
    { type: "diamond", x: "85%", y: "50%", size: 90, depth: 15, delay: 1.5 },
    { type: "hexagon", x: "45%", y: "35%", size: 65, depth: 35, delay: 0.8 },
  ];

  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      {shapes.map((shape, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            left: shape.x,
            top: shape.y,
            transform: `translate(${mouse.x * shape.depth}px, ${mouse.y * shape.depth}px)`,
            transition: "transform 0.3s ease-out",
          }}
          animate={{
            rotateX: [0, 360],
            rotateY: [0, 360],
          }}
          transition={{
            duration: 15 + i * 3,
            repeat: Infinity,
            ease: "linear",
            delay: shape.delay,
          }}
        >
          <div
            className="border border-primary/20 backdrop-blur-sm"
            style={{
              width: shape.size,
              height: shape.size,
              background: `linear-gradient(135deg, hsl(var(--primary) / 0.08), hsl(var(--primary) / 0.02))`,
              borderRadius: shape.type === "diamond" ? "0" : shape.type === "hexagon" ? "30%" : "12px",
              transform: shape.type === "diamond" ? "rotate(45deg)" : shape.type === "triangle" ? "rotate(30deg)" : "none",
              boxShadow: `0 0 ${shape.size / 2}px hsl(var(--primary) / 0.1)`,
            }}
          />
        </motion.div>
      ))}

      {/* Floating orbs with depth */}
      {[...Array(12)].map((_, i) => {
        const depth = 10 + Math.random() * 40;
        return (
          <motion.div
            key={`orb-${i}`}
            className="absolute rounded-full"
            style={{
              width: 4 + Math.random() * 8,
              height: 4 + Math.random() * 8,
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              background: `hsl(var(--primary) / ${0.2 + Math.random() * 0.3})`,
              boxShadow: `0 0 10px hsl(var(--primary) / 0.3)`,
              transform: `translate(${mouse.x * depth}px, ${mouse.y * depth}px)`,
              transition: "transform 0.2s ease-out",
            }}
            animate={{
              y: [-20, 20, -20],
              opacity: [0.3, 0.7, 0.3],
            }}
            transition={{
              duration: 4 + Math.random() * 4,
              repeat: Infinity,
              ease: "easeInOut",
              delay: Math.random() * 3,
            }}
          />
        );
      })}
    </div>
  );
};

export default ParallaxShapesAnimation;
