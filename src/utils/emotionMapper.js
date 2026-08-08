/**
 * EmotionMapper Utility
 * Synthesizes face-api expressions into a rich, nuanced spectrum of 12+ emotional states.
 */

export const EMOTION_MAP = {
  serene: { label: 'Serene & Peaceful', emoji: '🌿', color: 'text-emerald-700' },
  joyful: { label: 'Joyful & Radiant', emoji: '☀️', color: 'text-amber-600' },
  excited: { label: 'Excited & Delighted', emoji: '✨', color: 'text-orange-600' },
  wistful: { label: 'Wistful & Reflective', emoji: '💭', color: 'text-indigo-600' },
  melancholy: { label: 'Melancholy & Gentle Sadness', emoji: '🌧️', color: 'text-blue-600' },
  weary: { label: 'Exhausted & Weary', emoji: '🕯️', color: 'text-stone-600' },
  anxious: { label: 'Anxious & Overwhelmed', emoji: '🌊', color: 'text-teal-700' },
  frustrated: { label: 'Frustrated & Tense', emoji: '⚡', color: 'text-rose-700' },
  awe: { label: 'Awe & Wonder', emoji: '🌌', color: 'text-purple-600' },
  calm: { label: 'Calm & Steady', emoji: '🍃', color: 'text-emerald-800' },
  comfort_seeking: { label: 'Seeking Comfort', emoji: '🤝', color: 'text-amber-700' },
};

/**
 * Maps raw facial expression probability scores to a nuanced emotional state.
 * @param {Object} expressions - Object with probabilities for happy, sad, angry, fearful, disgusted, surprised, neutral
 */
export const mapExpressionsToDetailedEmotion = (expressions) => {
  if (!expressions) return { key: 'calm', ...EMOTION_MAP.calm };

  const { happy = 0, sad = 0, angry = 0, fearful = 0, disgusted = 0, surprised = 0, neutral = 0 } = expressions;

  // Compound emotion heuristics
  if (happy > 0.6) {
    return { key: 'joyful', ...EMOTION_MAP.joyful };
  }
  if (happy > 0.25 && surprised > 0.2) {
    return { key: 'excited', ...EMOTION_MAP.excited };
  }
  if (surprised > 0.5) {
    return { key: 'awe', ...EMOTION_MAP.awe };
  }
  if (sad > 0.5) {
    return { key: 'melancholy', ...EMOTION_MAP.melancholy };
  }
  if (fearful > 0.35 || (fearful > 0.2 && sad > 0.2)) {
    return { key: 'anxious', ...EMOTION_MAP.anxious };
  }
  if (angry > 0.35 || disgusted > 0.35) {
    return { key: 'frustrated', ...EMOTION_MAP.frustrated };
  }
  if (sad > 0.2 && neutral > 0.4) {
    return { key: 'wistful', ...EMOTION_MAP.wistful };
  }
  if (neutral > 0.7) {
    return { key: 'serene', ...EMOTION_MAP.serene };
  }
  if (neutral > 0.4 && happy > 0.15) {
    return { key: 'calm', ...EMOTION_MAP.calm };
  }

  // Fallback to highest dominant
  const dominant = Object.keys(expressions).reduce((a, b) =>
    expressions[a] > expressions[b] ? a : b
  );

  switch (dominant) {
    case 'happy':
      return { key: 'joyful', ...EMOTION_MAP.joyful };
    case 'sad':
      return { key: 'melancholy', ...EMOTION_MAP.melancholy };
    case 'fearful':
      return { key: 'anxious', ...EMOTION_MAP.anxious };
    case 'angry':
    case 'disgusted':
      return { key: 'frustrated', ...EMOTION_MAP.frustrated };
    case 'surprised':
      return { key: 'awe', ...EMOTION_MAP.awe };
    case 'neutral':
    default:
      return { key: 'serene', ...EMOTION_MAP.serene };
  }
};
