import React, { useState, useEffect } from 'react';
import { X, Key, Eye, EyeOff, Save, Check, RotateCcw, Volume2, Mic, MessageSquare } from 'lucide-react';
import { getApiKeyDetails, setStoredApiKey, clearStoredApiKey } from '../utils/geminiService';
import { speechStreamer } from '../utils/speechStreamer';

function SettingsModal({ isOpen, onClose, isCameraHidden, onToggleCamera, recentTranscripts = [] }) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [keySource, setKeySource] = useState('none');
  const [isSaved, setIsSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const [availableVoices, setAvailableVoices] = useState([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState('');

  const refreshKeyInfo = () => {
    const details = getApiKeyDetails();
    setApiKeyInput(details.apiKey);
    setKeySource(details.source);
  };

  useEffect(() => {
    if (isOpen) {
      refreshKeyInfo();
      setIsSaved(false);

      const voices = speechStreamer.getAvailableVoices();
      setAvailableVoices(voices);
      setSelectedVoiceURI(speechStreamer.preferredVoiceURI || (voices[0]?.voiceURI || ''));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveKey = (e) => {
    e.preventDefault();
    setStoredApiKey(apiKeyInput.trim());
    refreshKeyInfo();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handleClearCustomKey = () => {
    clearStoredApiKey();
    refreshKeyInfo();
  };

  const handleVoiceChange = (e) => {
    const uri = e.target.value;
    setSelectedVoiceURI(uri);
    speechStreamer.setPreferredVoiceURI(uri);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 backdrop-blur-sm p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[#F9F6F0] border border-stone-300/80 p-6 text-stone-800 shadow-2xl transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-stone-500 hover:text-stone-800 rounded-full hover:bg-stone-200/60 transition-colors"
          title="Close Settings"
        >
          <X size={20} />
        </button>

        <h2 className="text-2xl font-serif font-semibold text-emerald-900 mb-6">
          Settings & Diagnostics
        </h2>

        <div className="space-y-5">
          {/* Gemini API Key Section */}
          <div className="bg-stone-100/80 border border-stone-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
                <Key size={16} className="text-emerald-700" />
                <span>Google Gemini API Key</span>
              </label>
              <span className="text-xs font-sans px-2.5 py-0.5 rounded-full border border-stone-300 bg-white text-stone-600">
                {keySource === 'custom' && 'Active: Custom Key'}
                {keySource === 'env' && 'Active: .env Key'}
                {keySource === 'none' && 'No Key Set'}
              </span>
            </div>

            <form onSubmit={handleSaveKey} className="flex gap-2">
              <div className="relative flex-1">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="Enter Gemini API key (AIza...)"
                  className="w-full pl-3 pr-9 py-2 bg-white border border-stone-300 rounded-xl text-sm font-mono text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-600"
                >
                  {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-stone-50 text-sm font-medium rounded-xl shadow-sm transition-colors"
              >
                {isSaved ? <Check size={16} /> : <Save size={16} />}
                <span>{isSaved ? 'Saved' : 'Save'}</span>
              </button>
            </form>

            {keySource === 'custom' && (
              <button
                type="button"
                onClick={handleClearCustomKey}
                className="flex items-center gap-1 text-xs text-stone-500 hover:text-emerald-800 font-sans underline pt-1"
              >
                <RotateCcw size={12} />
                <span>Clear custom key & use default (.env)</span>
              </button>
            )}
          </div>

          {/* Voice Input Transcript Inspector Card */}
          <div className="bg-stone-100/80 border border-stone-200 rounded-2xl p-4 space-y-2">
            <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
              <Mic size={16} className="text-emerald-700" />
              <span>Captured Voice Transcripts</span>
            </label>
            <p className="text-xs text-stone-500 font-sans">
              Verifies exact speech-to-text recognized from your microphone:
            </p>
            <div className="mt-2 max-h-36 overflow-y-auto space-y-1.5 p-2 bg-white rounded-xl border border-stone-200 text-xs font-mono text-stone-800">
              {recentTranscripts.length > 0 ? (
                recentTranscripts.map((t, idx) => (
                  <div key={idx} className="p-1.5 bg-stone-50 rounded border border-stone-100 flex items-start gap-1.5">
                    <MessageSquare size={12} className="text-emerald-600 shrink-0 mt-0.5" />
                    <span className="break-words">"{t}"</span>
                  </div>
                ))
              ) : (
                <div className="text-stone-400 italic font-sans p-2 text-center">
                  No voice input recorded yet. Hold mic button on main screen to speak.
                </div>
              )}
            </div>
          </div>

          {/* Voice Selection Section */}
          {availableVoices.length > 0 && (
            <div className="bg-stone-100/80 border border-stone-200 rounded-2xl p-4 space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold text-stone-700">
                <Volume2 size={16} className="text-emerald-700" />
                <span>Story Narrator Voice</span>
              </label>
              <select
                value={selectedVoiceURI}
                onChange={handleVoiceChange}
                className="w-full p-2 bg-white border border-stone-300 rounded-xl text-xs font-sans text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {availableVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Camera Privacy Toggle Section */}
          <div className="flex items-center justify-between p-4 bg-stone-100/80 border border-stone-200 rounded-2xl">
            <div className="space-y-0.5 pr-4">
              <span className="text-sm font-semibold text-stone-800 block">
                Hide Camera Preview
              </span>
              <p className="text-xs text-stone-500 font-sans">
                Mood detection continues analyzing every 4 seconds in a compact badge format.
              </p>
            </div>
            <button
              type="button"
              id="hide-camera"
              onClick={onToggleCamera}
              className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                isCameraHidden ? 'bg-emerald-700' : 'bg-stone-300'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  isCameraHidden ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-stone-200 text-center text-xs text-stone-500 font-sans">
          ManoMitra is 100% anonymous. Audio and camera frames are processed in-browser.
        </div>
      </div>
    </div>
  );
}

export default SettingsModal;