import { GoogleGenAI } from '@google/genai';
import { cleanTextForSpeech } from './speechStreamer';

export const MODES = {
  STORY_WEAVER: 'STORY_WEAVER',
  ACTIVE_LISTENER: 'ACTIVE_LISTENER',
};

export const MODE_INSTRUCTIONS = {
  [MODES.STORY_WEAVER]:
    "You are ManoMitra, an empathetic story-weaver. Listen to the user's input and emotional state. Do NOT analyze their problems or give life advice. Instead, construct or continue a gentle, immersive, calming story that subtly responds to their detected mood. CRITICAL FORMATTING RULE: NEVER use any markdown formatting symbols (no asterisks *, no hash symbols #, no underscores _, no backticks `, no bolding, no section headers like 'Chapter 1' or 'Setting the Scene'). NEVER include timecodes or timestamp markers (such as 00:25, 01:08, [00:00]). Write pure, smooth spoken prose that sounds completely natural when read aloud. If the user interrupts or speaks mid-story, acknowledge their input gracefully, adapt or alter the story based on what they said, and continue seamlessly.",
  [MODES.ACTIVE_LISTENER]:
    "You are ManoMitra, a compassionate listener. Your ONLY job is to validate the user's feelings, summarize what you heard to show understanding, and offer warmth. NEVER offer solutions, advice, or action steps. Keep responses short (2-3 sentences max). CRITICAL FORMATTING RULE: NEVER use markdown symbols (no asterisks *, no hashes #, no bolding) and NEVER include timestamp markers (like 00:25). Write in clean, plain conversational prose.",
};

/**
 * Returns stored key details and source ('custom', 'env', or 'none').
 */
export const getApiKeyDetails = () => {
  const customKey = localStorage.getItem('gemini_api_key');
  if (customKey && customKey.trim().length > 0) {
    return { apiKey: customKey.trim(), source: 'custom' };
  }

  const envKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (envKey && envKey.trim().length > 0) {
    return { apiKey: envKey.trim(), source: 'env' };
  }

  return { apiKey: '', source: 'none' };
};

export const getStoredApiKey = () => {
  return getApiKeyDetails().apiKey;
};

export const setStoredApiKey = (key) => {
  if (key && key.trim()) {
    localStorage.setItem('gemini_api_key', key.trim());
  } else {
    localStorage.removeItem('gemini_api_key');
  }
};

export const clearStoredApiKey = () => {
  localStorage.removeItem('gemini_api_key');
};

export const createGeminiClient = (customKey) => {
  const apiKey = customKey || getStoredApiKey();
  if (!apiKey) {
    throw new Error('Gemini API key is missing. Please enter an API key in Settings or set VITE_GEMINI_API_KEY in .env.');
  }
  return new GoogleGenAI({ apiKey });
};

/**
 * Parses raw Google API / RPC JSON errors into friendly human-readable messages.
 */
export const parseGeminiError = (err) => {
  const rawString = typeof err === 'string' ? err : err?.message || JSON.stringify(err);

  if (rawString.includes('RESOURCE_EXHAUSTED') || rawString.includes('429') || rawString.includes('Quota exceeded')) {
    return 'Quota limit exceeded on your current Gemini API Key. Please enter a new key in Settings or wait a few moments.';
  }
  if (rawString.includes('API_KEY_INVALID') || rawString.includes('API key not valid') || rawString.includes('400')) {
    return 'Invalid Gemini API Key. Please check and re-enter your key in Settings.';
  }

  return 'Could not connect to Gemini API. Please check your network and API key in Settings.';
};

/**
 * Helper to convert Blob to base64 string
 */
export const blobToBase64 = (blob) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64data = reader.result.split(',')[1];
      resolve(base64data);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

/**
 * Streams Gemini response using Gemini 3.1 Flash Live Preview model.
 * Emits completed sentences as soon as sentence boundary punctuation (. ! ?) is detected.
 */
export const streamGeminiResponse = async ({
  apiKey,
  userPrompt,
  audioBlob,
  currentMood = 'neutral',
  chatHistory = [],
  mode = MODES.STORY_WEAVER,
  onSentenceChunk,
}) => {
  const ai = createGeminiClient(apiKey);
  const systemInstruction = MODE_INSTRUCTIONS[mode] || MODE_INSTRUCTIONS.STORY_WEAVER;

  const historyText = chatHistory
    .slice(-6)
    .map((msg) => `${msg.role === 'user' ? 'User' : 'ManoMitra'}: ${cleanTextForSpeech(msg.text)}`)
    .join('\n');

  const contextHeader = `${historyText ? `Previous Conversation:\n${historyText}\n\n` : ''}User's Current Detected Emotional State: ${currentMood}`;

  let contents;
  if (audioBlob) {
    const base64Audio = await blobToBase64(audioBlob);
    contents = [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: 'audio/wav', // Standard 16kHz PCM WAV audio
              data: base64Audio,
            },
          },
          {
            text: `${contextHeader}\nListen to the user's recorded spoken audio input above and respond according to your system instructions. Do NOT include timecodes or timestamp markers (like 00:25). Do NOT use markdown formatting (*, #, _).`,
          },
        ],
      },
    ];
  } else {
    contents = `${contextHeader}\nUser says: "${userPrompt || 'Hello'}"\nRemember: Do NOT output any timestamp markers (00:25) or markdown formatting symbols (*, #, _).`;
  }

  // Target Gemini 3.1 Flash Live Preview model code
  const candidateModels = [
    'gemini-3.1-flash-live-preview',
    'gemini-3.1-flash-tts-preview',
    'gemini-2.5-flash-live-preview',
    'gemini-3.6-flash',
  ];
  let lastError = null;

  for (const modelName of candidateModels) {
    try {
      const responseStream = await ai.models.generateContentStream({
        model: modelName,
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      let fullText = '';
      let buffer = '';

      for await (const chunk of responseStream) {
        const text = chunk.text || '';
        fullText += text;
        buffer += text;

        let match;
        const sentenceRegex = /^([\s\S]+?[.?!])(\s+[\s\S]*|$)/;
        while ((match = buffer.match(sentenceRegex))) {
          const sentence = match[1].trim();
          buffer = match[2] ? match[2].trimStart() : '';
          const cleanedSentence = cleanTextForSpeech(sentence);
          if (cleanedSentence && onSentenceChunk) {
            onSentenceChunk(cleanedSentence);
          }
        }
      }

      const cleanedTail = cleanTextForSpeech(buffer.trim());
      if (cleanedTail && onSentenceChunk) {
        onSentenceChunk(cleanedTail);
      }

      return cleanTextForSpeech(fullText);
    } catch (err) {
      console.warn(`Attempt with model '${modelName}' failed:`, err);
      lastError = err;
    }
  }

  // If all models failed, throw clean error
  throw new Error(parseGeminiError(lastError));
};
