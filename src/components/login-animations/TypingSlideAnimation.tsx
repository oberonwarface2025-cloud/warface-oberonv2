import { motion } from "framer-motion";

interface TypingSlideAnimationProps {
  children: React.ReactNode;
}

// This component wraps the form content to add sequential slide-in + typing effects
const TypingSlideAnimation = ({ children }: TypingSlideAnimationProps) => {
  return (
    <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
      {/* Scanning line */}
      <motion.div
        className="absolute left-0 right-0 h-[1px]"
        style={{ background: "linear-gradient(90deg, transparent, hsl(var(--primary) / 0.5), transparent)" }}
        animate={{ top: ["-5%", "105%"] }}
        transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
      />

      {/* Matrix-like falling characters */}
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute text-primary/10 font-mono text-sm select-none"
          style={{ left: `${5 + i * 7}%` }}
          animate={{
            y: ["-100%", "110vh"],
            opacity: [0, 0.3, 0],
          }}
          transition={{
            duration: 8 + Math.random() * 6,
            repeat: Infinity,
            delay: Math.random() * 5,
            ease: "linear",
          }}
        >
          {Array.from({ length: 20 }, () =>
            String.fromCharCode(33 + Math.floor(Math.random() * 93))
          ).join("\n")}
        </motion.div>
      ))}

      {/* Pulsing corner decorations */}
      <motion.div
        className="absolute top-4 left-4 w-16 h-16 border-l-2 border-t-2 border-primary/30"
        animate={{ opacity: [0.3, 0.7, 0.3], scale: [1, 1.05, 1] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
      <motion.div
        className="absolute top-4 right-4 w-16 h-16 border-r-2 border-t-2 border-primary/30"
        animate={{ opacity: [0.5, 0.2, 0.5], scale: [1, 1.05, 1] }}
        transition={{ duration: 2.5, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-4 left-4 w-16 h-16 border-l-2 border-b-2 border-primary/30"
        animate={{ opacity: [0.2, 0.6, 0.2], scale: [1, 1.05, 1] }}
        transition={{ duration: 3, repeat: Infinity }}
      />
      <motion.div
        className="absolute bottom-4 right-4 w-16 h-16 border-r-2 border-b-2 border-primary/30"
        animate={{ opacity: [0.4, 0.8, 0.4], scale: [1, 1.05, 1] }}
        transition={{ duration: 2.2, repeat: Infinity }}
      />

      {/* Horizontal scan lines */}
      {[...Array(5)].map((_, i) => (
        <motion.div
          key={`scan-${i}`}
          className="absolute left-0 right-0 h-px bg-primary/5"
          style={{ top: `${20 + i * 15}%` }}
          animate={{ opacity: [0.05, 0.15, 0.05] }}
          transition={{ duration: 2 + i * 0.5, repeat: Infinity }}
        />
      ))}
    </div>
  );
};

// Wrapper for sequential form element animations
export const SlideInContainer = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, x: -30 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ duration: 0.5, delay, ease: "easeOut" }}
  >
    {children}
  </motion.div>
);

export default TypingSlideAnimation;
