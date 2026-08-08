import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Camera, Eye, EyeOff } from 'lucide-react';

const EMOJI_MAP = {
  happy: '😊',
  sad: '😔',
  angry: '😠',
  fearful: '😨',
  disgusted: '😣',
  surprised: '😲',
  neutral: '😐',
};

/**
 * MoodDetector Component
 * Analyzes face expressions in real time using face-api.js.
 * Directly detects dominant facial emotion and updates dynamically.
 */
const MoodDetector = ({ onMoodDetected, isCameraHidden = false, onToggleCamera }) => {
  const videoRef = useRef(null);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [currentMood, setCurrentMood] = useState('neutral');
  const intervalRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    const loadModelsAndStart = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri('/models'),
          faceapi.nets.faceExpressionNet.loadFromUri('/models'),
        ]);
        if (isMounted) setIsModelLoaded(true);

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, frameRate: 15 },
        });

        if (videoRef.current && isMounted) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('MoodDetector error accessing webcam/models:', error);
      }
    };

    loadModelsAndStart();

    return () => {
      isMounted = false;
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      }
    };
  }, []);

  const detectMood = async () => {
    if (!videoRef.current || !isModelLoaded) return;
    if (videoRef.current.paused || videoRef.current.ended) return;

    try {
      const detections = await faceapi
        .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 160 }))
        .withFaceExpressions();

      if (detections && detections.expressions) {
        const expressions = detections.expressions;
        const dominantEmotion = Object.keys(expressions).reduce((a, b) =>
          expressions[a] > expressions[b] ? a : b
        );
        setCurrentMood(dominantEmotion);
        if (onMoodDetected) {
          onMoodDetected(dominantEmotion);
        }
      }
    } catch (err) {
      console.warn('Face detection interval error:', err);
    }
  };

  // Vision Polling: Run every 2 seconds (2000ms) for fast, responsive facial updates
  useEffect(() => {
    if (isModelLoaded) {
      const initialTimer = setTimeout(detectMood, 800);
      intervalRef.current = setInterval(detectMood, 2000);

      return () => {
        clearTimeout(initialTimer);
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }
  }, [isModelLoaded]);

  const emoji = EMOJI_MAP[currentMood] || '😐';

  return (
    <div className="relative flex flex-col items-center">
      {/* Video Container */}
      <div
        className={`relative transition-all duration-500 ease-in-out border-2 border-stone-300 shadow-md overflow-hidden bg-stone-900 ${
          isCameraHidden
            ? 'w-14 h-14 rounded-full cursor-pointer hover:border-emerald-600'
            : 'w-36 h-36 rounded-2xl'
        }`}
        onClick={isCameraHidden ? onToggleCamera : undefined}
        title={isCameraHidden ? 'Click to expand camera preview' : 'Camera Feed'}
      >
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`w-full h-full object-cover transform -scale-x-100 transition-opacity duration-300 ${
            isCameraHidden ? 'opacity-40' : 'opacity-100'
          }`}
        />

        {/* Overlay toggle icon inside video box */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onToggleCamera) onToggleCamera();
          }}
          className="absolute top-1 right-1 p-1 bg-stone-900/60 hover:bg-stone-900/90 text-stone-200 rounded-full transition-colors"
          title={isCameraHidden ? 'Show Camera Preview' : 'Hide Camera Preview'}
        >
          {isCameraHidden ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>

        {isCameraHidden && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Camera size={16} className="text-emerald-400 animate-pulse" />
          </div>
        )}
      </div>

      {/* Privacy Notice Badge or Real-Time Dominant Emotion Badge */}
      {isCameraHidden ? (
        <div className="mt-1.5 flex items-center gap-1.5 px-3 py-1 bg-stone-200/80 border border-stone-300/60 rounded-full text-xs text-stone-700 font-sans shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>Camera active ({emoji} {currentMood})</span>
        </div>
      ) : (
        <div className="mt-1 text-xs text-stone-600 font-sans flex items-center gap-1">
          <span>Detected Mood:</span>
          <span className="font-semibold text-emerald-800 capitalize flex items-center gap-1">
            <span>{emoji}</span>
            <span>{currentMood}</span>
          </span>
        </div>
      )}
    </div>
  );
};

export default MoodDetector;