/**
 * WAV PCM Audio Recorder
 * Encodes raw 16kHz 16-bit Little-Endian PCM WAV audio blobs natively in browser.
 * Matches Google Gemini API's native audio input specifications (16kHz PCM WAV).
 */

export class WavAudioRecorder {
  constructor() {
    this.audioContext = null;
    this.mediaStream = null;
    this.scriptNode = null;
    this.pcmBuffers = [];
    this.isRecording = false;
    this.targetSampleRate = 16000;
  }

  async start() {
    this.pcmBuffers = [];
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        sampleRate: this.targetSampleRate,
        echoCancellation: true,
        noiseSuppression: true,
      },
    });

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.audioContext = new AudioCtx({ sampleRate: this.targetSampleRate });
    const source = this.audioContext.createMediaStreamSource(this.mediaStream);

    // Create ScriptProcessorNode to capture raw PCM float32 samples
    this.scriptNode = this.audioContext.createScriptProcessor(4096, 1, 1);
    this.scriptNode.onaudioprocess = (e) => {
      if (!this.isRecording) return;
      const inputBuffer = e.inputBuffer.getChannelData(0);
      // Clone float32 array
      this.pcmBuffers.push(new Float32Array(inputBuffer));
    };

    source.connect(this.scriptNode);
    this.scriptNode.connect(this.audioContext.destination);
    this.isRecording = true;
  }

  stop() {
    return new Promise((resolve) => {
      this.isRecording = false;

      if (this.scriptNode) {
        this.scriptNode.disconnect();
        this.scriptNode = null;
      }

      if (this.mediaStream) {
        this.mediaStream.getTracks().forEach((t) => t.stop());
        this.mediaStream = null;
      }

      if (this.audioContext) {
        this.audioContext.close().catch(() => {});
        this.audioContext = null;
      }

      // Merge Float32 PCM buffers
      let totalSamples = 0;
      for (const buffer of this.pcmBuffers) {
        totalSamples += buffer.length;
      }

      const mergedSamples = new Float32Array(totalSamples);
      let offset = 0;
      for (const buffer of this.pcmBuffers) {
        mergedSamples.set(buffer, offset);
        offset += buffer.length;
      }

      // Encode merged Float32 PCM samples into standard 16-bit PCM WAV Blob
      const wavBlob = encodeWAV(mergedSamples, this.targetSampleRate);
      resolve(wavBlob);
    });
  }
}

/**
 * Helper to encode 16-bit PCM WAV buffer
 */
function encodeWAV(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  /* RIFF identifier */
  writeString(view, 0, 'RIFF');
  /* RIFF chunk length */
  view.setUint32(4, 36 + samples.length * 2, true);
  /* RIFF type */
  writeString(view, 8, 'WAVE');
  /* format chunk identifier */
  writeString(view, 12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw PCM = 1) */
  view.setUint16(20, 1, true);
  /* channel count (1 = mono) */
  view.setUint16(22, 1, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sampleRate * blockAlign) */
  view.setUint32(28, sampleRate * 2, true);
  /* block align (channelCount * bytesPerSample) */
  view.setUint16(32, 2, true);
  /* bits per sample */
  view.setUint16(34, 16, true);
  /* data chunk identifier */
  writeString(view, 36, 'data');
  /* data chunk length */
  view.setUint32(40, samples.length * 2, true);

  // Write 16-bit PCM samples
  let index = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(index, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    index += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
