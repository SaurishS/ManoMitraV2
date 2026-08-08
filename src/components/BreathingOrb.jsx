import React from 'react';

const BreathingOrb = ({ state = 'idle' }) => {
  // Map states to their specific earthy colors and animations
  const orbConfig = {
    idle: {
      color: 'bg-emerald-600/30',
      glow: 'bg-emerald-300/40',
      animation: 'animate-blob-breathe',
      shadow: 'shadow-[0_0_40px_10px_rgba(52,211,153,0.1)]'
    },
    listening: {
      color: 'bg-emerald-500/40',
      glow: 'bg-emerald-400/50',
      animation: 'animate-blob-listen',
      shadow: 'shadow-[0_0_50px_15px_rgba(52,211,153,0.3)]'
    },
    thinking: {
      color: 'bg-amber-500/30',
      glow: 'bg-amber-300/40',
      animation: 'animate-blob-breathe',
      shadow: 'shadow-[0_0_45px_12px_rgba(251,191,36,0.2)]'
    },
    speaking: {
      color: 'bg-orange-300/40', // Soft terracotta transition
      glow: 'bg-orange-200/50',
      animation: 'animate-blob-breathe',
      shadow: 'shadow-[0_0_60px_20px_rgba(253,186,116,0.3)]'
    }
  };

  const currentConfig = orbConfig[state] || orbConfig.idle;

  return (
    <div className="flex items-center justify-center my-4">
      <div className="relative w-64 h-64 flex items-center justify-center">
        
        {/* Core Glowing Center */}
        <div 
          className={`absolute w-32 h-32 rounded-full blur-2xl transition-all duration-1000 ${currentConfig.glow}`}
        />

        {/* The Main Breathing Blob */}
        <div 
          className={`absolute w-full h-full backdrop-blur-sm transition-all duration-1000 ease-in-out
            ${currentConfig.color} 
            ${currentConfig.animation} 
            ${currentConfig.shadow}
          `}
        />
        
        {/* Optional Inner Ring for Depth */}
        <div 
          className={`absolute w-4/5 h-4/5 border border-white/20 transition-all duration-1000 ease-in-out
            ${currentConfig.animation}
          `}
          style={{ animationDirection: 'reverse', animationDuration: '10s' }}
        />

      </div>
    </div>
  );
};

export default BreathingOrb;
