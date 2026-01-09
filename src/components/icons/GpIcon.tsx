interface GpIconProps {
  className?: string;
}

export const GpIcon = ({ className = "w-4 h-4" }: GpIconProps) => {
  return (
    <div 
      className={`flex items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 font-black text-white font-orbitron ${className}`}
      style={{ 
        fontSize: 'calc(100% * 0.5)',
        lineHeight: 1,
        aspectRatio: '1',
      }}
    >
      GP
    </div>
  );
};
