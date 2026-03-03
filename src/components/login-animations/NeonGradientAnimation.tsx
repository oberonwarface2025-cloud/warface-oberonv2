import { motion } from "framer-motion";

const NeonGradientAnimation = () => {
  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      {/* Animated gradient blobs */}
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full blur-[120px] opacity-30"
        style={{ background: "radial-gradient(circle, hsl(var(--primary)), transparent)" }}
        animate={{
          x: ["-20%", "60%", "20%", "-20%"],
          y: ["-10%", "40%", "70%", "-10%"],
          scale: [1, 1.3, 0.8, 1],
        }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-[500px] h-[500px] rounded-full blur-[100px] opacity-20"
        style={{ background: "radial-gradient(circle, hsl(var(--primary) / 0.8), transparent)" }}
        animate={{
          x: ["80%", "10%", "50%", "80%"],
          y: ["60%", "10%", "80%", "60%"],
          scale: [0.8, 1.2, 1, 0.8],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-[400px] h-[400px] rounded-full blur-[80px] opacity-25"
        style={{ background: "radial-gradient(circle, hsl(var(--primary) / 0.6), transparent)" }}
        animate={{
          x: ["30%", "70%", "10%", "30%"],
          y: ["80%", "20%", "50%", "80%"],
          scale: [1.1, 0.9, 1.3, 1.1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Neon border lines */}
      <motion.div
        className="absolute top-0 left-0 right-0 h-[2px]"
        style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary)), transparent)" }}
        animate={{ opacity: [0.3, 0.8, 0.3] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-0 left-0 right-0 h-[2px]"
        style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary)), transparent)" }}
        animate={{ opacity: [0.5, 0.2, 0.5] }}
        transition={{ duration: 4, repeat: Infinity }}
      />

      {/* Floating neon rings */}
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border border-primary/20"
          style={{
            width: 100 + i * 80,
            height: 100 + i * 80,
            left: `${20 + i * 15}%`,
            top: `${10 + i * 15}%`,
          }}
          animate={{
            rotate: [0, 360],
            scale: [1, 1.1, 1],
            opacity: [0.1, 0.3, 0.1],
          }}
          transition={{
            rotate: { duration: 20 + i * 5, repeat: Infinity, ease: "linear" },
            scale: { duration: 5 + i * 2, repeat: Infinity, ease: "easeInOut" },
            opacity: { duration: 3 + i, repeat: Infinity, ease: "easeInOut" },
          }}
        />
      ))}
    </div>
  );
};

export default NeonGradientAnimation;
