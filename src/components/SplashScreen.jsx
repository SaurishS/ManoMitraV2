// src/components/SplashScreen.jsx
import React from 'react';
import { Heart } from 'lucide-react';

function SplashScreen({ onStart }) {
  return (
    <div className="flex h-screen w-screen flex-col items-center justify-between bg-[#F9F6F0] text-stone-800 font-serif p-8 selection:bg-emerald-200">
      <div className="w-full max-w-sm flex flex-col items-center pt-8 text-center space-y-2">
        <div className="flex items-center gap-2 text-emerald-800">
          <Heart size={24} className="fill-emerald-800" />
          <span className="text-xs uppercase tracking-widest font-sans font-semibold">100% Anonymous Wellness</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-semibold text-emerald-950 tracking-tight">
          ManoMitra
        </h1>
        <p className="text-stone-600 text-sm italic">
          Your warm, voice-first emotional companion
        </p>
      </div>

      <div className="w-full max-w-xs overflow-hidden rounded-3xl shadow-lg border border-stone-200">
        <img
          src="/assets/mn1.jpg"
          alt="ManoMitra Art"
          className="h-64 w-full object-cover"
        />
      </div>

      <div className="w-full max-w-xs pb-6">
        <button
          type="button"
          onClick={onStart}
          className="w-full rounded-full bg-emerald-700 hover:bg-emerald-800 text-stone-50 font-serif text-lg font-medium py-3.5 shadow-md transition-all duration-300 hover:shadow-emerald-700/30 active:scale-98"
        >
          Begin Session
        </button>
      </div>
    </div>
  );
}

export default SplashScreen;