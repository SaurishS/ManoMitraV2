// src/utils/useAudioRecorder.js
import { useState, useRef, useEffect } from 'react';
import { WavAudioRecorder } from './wavAudioRecorder';

export const useAudioRecorder = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPermissionGranted, setIsPermissionGranted] = useState(false);
  const [volume, setVolume] = useState(0);

  const wavRecorderRef = useRef(null);
  const audioContextRef = useRef(null);
  const animFrameRef = useRef(null);
  const recognitionRef = useRef(null);
  const transcriptRef = useRef('');

  // Ask for permission once
  useEffect(() => {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then(() => {
        setIsPermissionGranted(true);
      })
      .catch((err) => {
        console.error('Mic permission denied:', err);
        setIsPermissionGranted(false);
      });

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  const startRecording = async () => {
    if (!isPermissionGranted) {
      console.error('Cannot record, permission denied.');
      return;
    }

    try {
      transcriptRef.current = '';
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Start raw 16kHz PCM WAV recorder
      const wavRecorder = new WavAudioRecorder();
      await wavRecorder.start();
      wavRecorderRef.current = wavRecorder;

      // Setup Web Speech Recognition for fallback transcript logging
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'en-US';

          recognition.onresult = (event) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
              finalTranscript += event.results[i][0].transcript;
            }
            if (finalTranscript) {
              transcriptRef.current = finalTranscript;
            }
          };

          recognition.start();
          recognitionRef.current = recognition;
        } catch (recErr) {
          console.warn('Speech recognition warning:', recErr);
        }
      }

      // Setup audio analyzer for volume reactivity
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((acc, val) => acc + val, 0);
        const avg = sum / dataArray.length;
        const normalized = Math.min(avg / 128, 1);
        setVolume(normalized);
        animFrameRef.current = requestAnimationFrame(updateVolume);
      };
      updateVolume();

      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording:', err);
    }
  };

  const stopRecording = async () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    setVolume(0);

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }

    let wavBlob = null;
    if (wavRecorderRef.current) {
      wavBlob = await wavRecorderRef.current.stop();
      wavRecorderRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
    }

    setIsRecording(false);
    return {
      audioBlob: wavBlob, // 16kHz Little-Endian PCM WAV Blob matching Gemini specifications
      transcriptText: transcriptRef.current.trim(),
    };
  };

  return { isRecording, volume, startRecording, stopRecording };
};