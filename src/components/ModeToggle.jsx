import React from 'react';
import { BookOpen, HeartHandshake } from 'lucide-react';
import { MODES } from '../utils/geminiService';

export default function ModeToggle({ mode, onToggle }) {
  const isStory = mode === MODES.STORY_WEAVER;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="inline-flex p-1 bg-stone-200/70 border border-stone-300/60 rounded-full shadow-inner">
        <button
          type="button"
          onClick={() => onToggle(MODES.STORY_WEAVER)}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 ${
            isStory
              ? 'bg-emerald-700 text-stone-50 shadow-sm'
              : 'text-stone-600 hover:text-stone-900'
          }`}
          title="Mode 1: Generates calming, immersive stories based on your mood"
        >
          <BookOpen size={16} />
          <span>Story-Weaver</span>
        </button>

        <button
          type="button"
          onClick={() => onToggle(MODES.ACTIVE_LISTENER)}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 ${
            !isStory
              ? 'bg-[#E07A5F] text-stone-50 shadow-sm'
              : 'text-stone-600 hover:text-stone-900'
          }`}
          title="Mode 2: Validates feelings & offers warmth without advice (2-3 sentences max)"
        >
          <HeartHandshake size={16} />
          <span>Active Listener</span>
        </button>
      </div>

      <span className="text-xs text-stone-500 italic">
        {isStory
          ? 'Mode 1: Calming immersive story'
          : 'Mode 2: Empathetic validation & listening'}
      </span>
    </div>
  );
}
