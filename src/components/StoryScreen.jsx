import React, { useState, useEffect, useRef } from 'react';
import { Settings, Mic, Send, AlertTriangle, Sparkles } from 'lucide-react';
import BreathingOrb from './BreathingOrb';
import ModeToggle from './ModeToggle';
import MoodDetector from './MoodDetector';
import SettingsModal from './SettingsModal';
import { useAudioRecorder } from '../utils/useAudioRecorder';
import { streamGeminiResponse, MODES, getStoredApiKey } from '../utils/geminiService';
import { speechStreamer, cleanTextForSpeech } from '../utils/speechStreamer';

const TELE_MANAS_NUMBER = '1-800-89-14416';

const STORY_GENRES = [
  { id: 'fantasy', label: '🌲 Fantasy Woods', prompt: 'Fantasy & Enchanted Forest' },
  { id: 'scifi', label: '🌌 Cosmic Voyage', prompt: 'Sci-Fi & Cosmic Journey' },
  { id: 'ocean', label: '🌊 Ocean Breeze', prompt: 'Calming Ocean Voyage' },
  { id: 'history', label: '🏛️ Ancient Wonders', prompt: 'Historical & Ancient Mystery' },
  { id: 'nature', label: '🌸 Cozy Nature', prompt: 'Cozy Countryside & Nature' },
  { id: 'surprise', label: '🎲 Surprise Me', prompt: 'surprise me, you choose any category' },
];

export default function StoryScreen({ baselineMood = 'calm' }) {
  const [mode, setMode] = useState(MODES.STORY_WEAVER);
  const [currentMood, setCurrentMood] = useState(baselineMood);
  const [isCameraHidden, setIsCameraHidden] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeSubtitle, setActiveSubtitle] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [textInput, setTextInput] = useState('');
  const [isAwaitingGenre, setIsAwaitingGenre] = useState(true);
  const [recentTranscripts, setRecentTranscripts] = useState([]);

  const [hotlineNumber, setHotlineNumber] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const hasWelcomedRef = useRef(false);
  const { isRecording, volume, startRecording, stopRecording } = useAudioRecorder();

  // Setup TTS callbacks & real-time subtitle tracking
  useEffect(() => {
    speechStreamer.setCallbacks({
      onStart: () => setIsAiSpeaking(true),
      onEnd: () => {
        setIsAiSpeaking(false);
        setActiveSubtitle('');
      },
      onSentenceStart: (sentence) => {
        setActiveSubtitle(sentence);
      },
    });

    return () => {
      speechStreamer.stop();
    };
  }, []);

  // Initial welcome utterance - runs ONLY once on session start
  useEffect(() => {
    if (!hasWelcomedRef.current) {
      hasWelcomedRef.current = true;
      const initialText = `Welcome to ManoMitra. I notice you feel ${currentMood}. Let's go on a little imaginary adventure to places unknown to discover. What kind of genre would you like the story to be?`;
      setIsAwaitingGenre(true);
      setChatHistory([{ role: 'ai', text: initialText }]);
      speechStreamer.enqueue(initialText);
    }
  }, []);

  // Handle Mode Toggle without re-speaking starting message
  const handleModeChange = (newMode) => {
    if (newMode === mode) return;
    speechStreamer.stop();
    setIsAiSpeaking(false);
    setIsProcessing(false);
    setActiveSubtitle('');

    setMode(newMode);
    if (newMode === MODES.STORY_WEAVER) {
      setIsAwaitingGenre(true);
    } else {
      setIsAwaitingGenre(false);
    }
  };

  // Intercept & Stop AI Speech immediately when user starts speaking or typing
  const interruptAi = () => {
    if (isAiSpeaking || isProcessing) {
      speechStreamer.stop();
      setIsAiSpeaking(false);
      setIsProcessing(false);
      setActiveSubtitle('');
    }
  };

  const handleSendPrompt = async ({ textPrompt, audioBlob }) => {
    interruptAi();

    const apiKey = getStoredApiKey();
    if (!apiKey) {
      setIsSettingsOpen(true);
      setErrorMessage('Please configure your Gemini API Key in Settings to get started.');
      return;
    }

    setErrorMessage('');
    setIsProcessing(true);

    let effectivePrompt = textPrompt;
    if (isAwaitingGenre && mode === MODES.STORY_WEAVER) {
      setIsAwaitingGenre(false);
      const lower = (textPrompt || '').toLowerCase();
      const flexKeywords = ['any', "don't care", 'dont care', 'your wish', 'you choose', 'surprise', 'whatever'];
      const isFlexible = flexKeywords.some((k) => lower.includes(k));

      if (isFlexible) {
        effectivePrompt = `The user says: "${textPrompt || 'Surprise me'}". Choose any comforting genre of your choice and begin the story immediately in plain prose.`;
      } else {
        effectivePrompt = `The user selected genre: "${textPrompt}". Begin an immersive story in this genre tailored for someone feeling ${currentMood} in plain prose without markdown.`;
      }
    }

    const userTextDisplay = cleanTextForSpeech(textPrompt || (audioBlob ? 'Voice Recording' : ''));

    // Crisis Safety Interception Check
    if (textPrompt) {
      const crisisKeywords = ['harm', 'suicide', 'hopeless', 'want to die', 'end my life'];
      const isCrisis = crisisKeywords.some((k) => textPrompt.toLowerCase().includes(k));

      if (isCrisis) {
        const crisisMsg = `I hear that you're in deep pain. Please connect with the Tele-MANAS support hotline at ${TELE_MANAS_NUMBER}.`;
        setHotlineNumber(TELE_MANAS_NUMBER);
        setChatHistory((prev) => [
          ...prev,
          { role: 'user', text: textPrompt },
          { role: 'ai', text: crisisMsg },
        ]);
        speechStreamer.enqueue(crisisMsg);
        setIsProcessing(false);
        return;
      }
    }

    try {
      const fullAiResponse = await streamGeminiResponse({
        apiKey,
        userPrompt: effectivePrompt,
        audioBlob,
        currentMood,
        chatHistory,
        mode,
        onSentenceChunk: (sentence) => {
          setIsProcessing(false);
          speechStreamer.enqueue(sentence);
        },
      });

      setChatHistory((prev) => [
        ...prev,
        { role: 'user', text: userTextDisplay || 'Voice input' },
        { role: 'ai', text: fullAiResponse },
      ]);
    } catch (err) {
      console.error('Gemini Stream Error:', err);
      const errText = err.message || 'I had trouble connecting. Please verify your Gemini API key in Settings.';
      setErrorMessage(errText);
      speechStreamer.enqueue('I encountered an error. Please check your Gemini API key in Settings.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenreTileClick = (genre) => {
    interruptAi();
    handleSendPrompt({ textPrompt: genre.prompt });
  };

  const handleMicPress = () => {
    interruptAi();
    startRecording();
  };

  const handleMicRelease = async () => {
    if (isRecording) {
      const result = await stopRecording();
      if (result) {
        const { audioBlob, transcriptText } = result;
        if (transcriptText && transcriptText.length > 0) {
          console.log('Real-time voice transcript captured:', transcriptText);
          setRecentTranscripts((prev) => [transcriptText, ...prev.slice(0, 9)]);
          handleSendPrompt({ textPrompt: transcriptText });
        } else if (audioBlob) {
          setRecentTranscripts((prev) => ['[Audio Recording Blob Captured]', ...prev.slice(0, 9)]);
          handleSendPrompt({ audioBlob });
        }
      }
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setTextInput(val);
    if (val.length > 0 && (isAiSpeaking || isProcessing)) {
      interruptAi();
    }
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const prompt = textInput.trim();
    setTextInput('');
    interruptAi();
    handleSendPrompt({ textPrompt: prompt });
  };

  // Determine current orb state
  const getOrbState = () => {
    if (isAiSpeaking) return 'speaking';
    if (isProcessing) return 'thinking';
    if (isRecording) return 'listening';
    return 'idle';
  };

  const orbState = getOrbState();

  return (
    <div className="relative min-h-screen w-full bg-[#F9F6F0] text-stone-800 font-serif flex flex-col justify-between p-4 sm:p-6 overflow-x-hidden selection:bg-emerald-200">
      {/* Background Organic Ambient Circles */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-orange-100/40 rounded-full blur-3xl pointer-events-none" />

      {/* Hotline Safety Modal */}
      {hotlineNumber && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-stone-900/90 backdrop-blur-md p-6 text-stone-100">
          <div className="max-w-md bg-stone-800 border border-stone-700 p-8 rounded-3xl text-center space-y-4 shadow-2xl">
            <AlertTriangle size={48} className="mx-auto text-amber-400 animate-bounce" />
            <h2 className="text-2xl font-serif font-bold text-amber-200">Support Hotline</h2>
            <p className="text-stone-300 text-sm leading-relaxed font-sans">
              You matter, and support is available 24/7. Please reach out directly to Tele-MANAS:
            </p>
            <div className="py-3 px-6 bg-stone-900/80 rounded-2xl border border-stone-600 text-3xl font-mono font-bold text-emerald-400 tracking-wider select-all">
              {hotlineNumber}
            </div>
            <button
              onClick={() => setHotlineNumber(null)}
              className="mt-4 px-6 py-2.5 bg-stone-700 hover:bg-stone-600 text-stone-200 font-sans text-sm rounded-xl transition-colors"
            >
              Return to ManoMitra
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="relative z-10 w-full max-w-2xl mx-auto flex items-center justify-between gap-4 py-2">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-emerald-600 animate-pulse" />
          <h1 className="text-2xl font-semibold text-emerald-900 tracking-tight">ManoMitra</h1>
        </div>

        {/* Dual Mode Switch */}
        <ModeToggle mode={mode} onToggle={handleModeChange} />

        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="p-2 text-stone-600 hover:text-emerald-800 hover:bg-stone-200/60 rounded-full transition-colors"
          title="Open Settings"
        >
          <Settings size={22} />
        </button>
      </header>

      {/* Error Message Toast */}
      {errorMessage && (
        <div className="relative z-10 w-full max-w-xl mx-auto my-2 p-3 bg-rose-100 border border-rose-300 text-rose-800 text-xs font-sans rounded-2xl flex items-center justify-between shadow-sm">
          <span>{errorMessage}</span>
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="underline font-semibold ml-2 hover:text-rose-950"
          >
            Fix in Settings
          </button>
        </div>
      )}

      {/* Center Interactive Content Area */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center my-2 py-2 max-w-2xl mx-auto w-full text-center">
        {/* Fluid Breathing Orb Component */}
        <BreathingOrb state={orbState} />

        {/* Dynamic Status Display */}
        <div className="mt-2 space-y-1">
          <p className="text-sm font-sans uppercase tracking-wider text-stone-500 font-semibold">
            {orbState === 'idle' && (isAwaitingGenre && mode === MODES.STORY_WEAVER ? 'Select a genre or speak below' : 'ManoMitra is listening')}
            {orbState === 'listening' && 'Listening to you...'}
            {orbState === 'thinking' && 'Weaving response...'}
            {orbState === 'speaking' && 'Speaking...'}
          </p>
        </div>

        {/* Subtitles Bar right below the Breathing Orb */}
        <div className="mt-4 min-h-[4rem] flex items-center justify-center px-4 w-full max-w-lg">
          {activeSubtitle ? (
            <p className="text-lg sm:text-xl font-serif font-medium text-stone-800 italic leading-relaxed animate-fade-in transition-all">
              "{activeSubtitle}"
            </p>
          ) : (
            <p className="text-sm text-stone-400 font-sans italic">
              {orbState === 'idle' ? 'Hold mic or type anytime to speak...' : ''}
            </p>
          )}
        </div>

        {/* Genre Selector Tiles when in Mode 1 awaiting genre selection */}
        {mode === MODES.STORY_WEAVER && isAwaitingGenre && (
          <div className="mt-4 w-full max-w-xl space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-xs text-stone-500 font-sans uppercase tracking-wider font-semibold">
              <Sparkles size={14} className="text-emerald-700" />
              <span>Choose your story genre</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {STORY_GENRES.map((genre) => (
                <button
                  key={genre.id}
                  type="button"
                  onClick={() => handleGenreTileClick(genre)}
                  className="p-3 bg-white/90 hover:bg-emerald-50 border border-stone-200 hover:border-emerald-300 text-stone-800 hover:text-emerald-950 font-serif text-sm font-medium rounded-2xl shadow-sm transition-all duration-200 hover:scale-102 active:scale-98 text-center"
                >
                  {genre.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer Controls & Inputs */}
      <footer className="relative z-10 w-full max-w-2xl mx-auto space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Mood Detector (4s Vision Polling + Camera Privacy Badge) */}
          <MoodDetector
            onMoodDetected={(mood) => setCurrentMood(mood)}
            isCameraHidden={isCameraHidden}
            onToggleCamera={() => setIsCameraHidden(!isCameraHidden)}
          />

          {/* Mic Button & Controls */}
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onMouseDown={handleMicPress}
              onMouseUp={handleMicRelease}
              onTouchStart={handleMicPress}
              onTouchEnd={handleMicRelease}
              className={`relative p-6 rounded-full transition-all duration-300 shadow-lg focus:outline-none ${
                orbState === 'listening'
                  ? 'bg-emerald-600 text-white scale-110 shadow-emerald-600/40'
                  : orbState === 'speaking'
                  ? 'bg-amber-600 hover:bg-amber-700 text-stone-50 shadow-amber-600/30'
                  : 'bg-emerald-700 hover:bg-emerald-800 text-stone-50 shadow-emerald-700/30'
              }`}
              title="Hold mic to speak"
            >
              <Mic size={32} />
              {orbState === 'listening' && (
                <span className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping pointer-events-none" />
              )}
            </button>
            <span className="text-xs text-stone-500 font-sans">Hold mic to speak</span>
          </div>

          {/* Text Prompt Input */}
          <form onSubmit={handleTextSubmit} className="w-full sm:w-64 flex items-center gap-2">
            <input
              type="text"
              value={textInput}
              onChange={handleInputChange}
              placeholder="Or type a message..."
              className="w-full px-4 py-2.5 bg-white/90 border border-stone-300 rounded-2xl text-xs sm:text-sm text-stone-800 font-sans focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:border-transparent shadow-sm"
            />
            <button
              type="submit"
              disabled={!textInput.trim()}
              className="p-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 text-stone-50 rounded-2xl transition-colors shadow-sm"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isCameraHidden={isCameraHidden}
        onToggleCamera={() => setIsCameraHidden(!isCameraHidden)}
        recentTranscripts={recentTranscripts}
      />
    </div>
  );
}