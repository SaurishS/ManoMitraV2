/**
 * Sanitizes text for natural TTS output by stripping markdown symbols (*, _, #, `, ~)
 * and audio stream timestamps (e.g. 00:25, 01:08, [00:30]).
 */
export const cleanTextForSpeech = (text) => {
  if (!text) return '';
  return text
    .replace(/[\*\_~#`]+/g, '') // strip markdown asterisks, hashes, underscores, backticks
    .replace(/\[?\b\d{1,2}:\d{2}(?::\d{2})?\b\]?/g, '') // strip audio timecode timestamps (00:25, [01:08])
    .replace(/Chapter\s+\d+:?/gi, '') // remove "Chapter 1:" headers if generated
    .replace(/Setting the Scene:?/gi, '') // remove "Setting the Scene:" headers
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Manages streaming sentence queue for low-latency Web Speech Synthesis.
 * Emits current sentence subtitles dynamically in 100% sync with audio onstart events.
 */
class SpeechStreamer {
  constructor() {
    this.queue = [];
    this.isPlaying = false;
    this.synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    this.onStartCallback = null;
    this.onEndCallback = null;
    this.onSentenceStartCallback = null;
    this.activeUtterance = null;
    this.preferredVoiceURI = typeof localStorage !== 'undefined' ? localStorage.getItem('preferred_voice_uri') || '' : '';
  }

  setCallbacks({ onStart, onEnd, onSentenceStart }) {
    this.onStartCallback = onStart;
    this.onEndCallback = onEnd;
    this.onSentenceStartCallback = onSentenceStart;
  }

  getAvailableVoices() {
    if (!this.synth) return [];
    const voices = this.synth.getVoices();
    return voices.filter((v) => v.lang.startsWith('en'));
  }

  setPreferredVoiceURI(uri) {
    this.preferredVoiceURI = uri;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('preferred_voice_uri', uri);
    }
  }

  enqueue(sentence) {
    const cleaned = cleanTextForSpeech(sentence);
    if (!cleaned || !this.synth) return;

    this.queue.push(cleaned);
    if (!this.isPlaying) {
      this.playNext();
    }
  }

  playNext() {
    if (this.queue.length === 0) {
      this.isPlaying = false;
      if (this.onSentenceStartCallback) this.onSentenceStartCallback('');
      if (this.onEndCallback) this.onEndCallback();
      return;
    }

    this.isPlaying = true;
    if (this.queue.length === 1 && this.onStartCallback) {
      this.onStartCallback();
    }

    const textToSpeak = this.queue.shift();
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    this.activeUtterance = utterance;

    // Synchronize subtitle display exactly when voice audio starts playing
    utterance.onstart = () => {
      if (this.onSentenceStartCallback) {
        this.onSentenceStartCallback(textToSpeak);
      }
    };

    const voices = this.synth.getVoices();
    let selectedVoice = null;

    if (this.preferredVoiceURI) {
      selectedVoice = voices.find((v) => v.voiceURI === this.preferredVoiceURI);
    }

    if (!selectedVoice) {
      selectedVoice = voices.find(
        (v) =>
          v.name.includes('Google US English') ||
          v.name.includes('Natural') ||
          v.name.includes('Samantha') ||
          v.name.includes('Karen') ||
          v.name.includes('Victoria') ||
          v.name.includes('Daniel') ||
          (v.lang.startsWith('en') && v.localService)
      ) || voices[0];
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.rate = 0.90;
    utterance.pitch = 1.02;

    utterance.onend = () => {
      this.playNext();
    };

    utterance.onerror = (err) => {
      console.warn('Speech synthesis error:', err);
      this.playNext();
    };

    this.synth.speak(utterance);
  }

  stop() {
    this.queue = [];
    this.isPlaying = false;
    if (this.synth) {
      this.synth.cancel();
    }
    if (this.onSentenceStartCallback) {
      this.onSentenceStartCallback('');
    }
    if (this.onEndCallback) {
      this.onEndCallback();
    }
  }
}

export const speechStreamer = new SpeechStreamer();
