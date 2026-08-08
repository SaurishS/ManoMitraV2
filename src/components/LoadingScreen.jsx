// src/components/LoadingScreen.jsx
import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from 'face-api.js';

const DETECTION_TIMEOUT_MS = 10000;
const DETECTION_INTERVAL_MS = 750;

function LoadingScreen({ onMoodDetected }) {
  const videoRef = useRef(null);
  const [statusText, setStatusText] = useState('Initializing camera...');
  const intervalRef = useRef(null);
  const timeoutRef = useRef(null);
  const isDetectionDone = useRef(false);

  const cleanup = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((track) => track.stop());
    }
  };

  useEffect(() => {
    const startVideo = async () => {
      try {
        await Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68TinyNet.loadFromUri('/models'),
          faceapi.nets.faceExpressionNet.loadFromUri('/models'),
        ]);

        const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error('Error accessing webcam/models:', err);
        setStatusText('Continuing with neutral baseline...');
        setTimeout(() => onMoodDetected('calm'), 1500);
      }
    };

    startVideo();
    return cleanup;
  }, []);

  const handleVideoPlay = () => {
    if (intervalRef.current) return;
    setStatusText('Sensing your emotional state...');

    const detectFace = async () => {
      if (isDetectionDone.current || !videoRef.current) return;
      try {
        const detections = await faceapi
          .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
          .withFaceExpressions();

        if (detections && !isDetectionDone.current) {
          isDetectionDone.current = true;
          const dominantEmotion = Object.keys(detections.expressions).reduce((a, b) =>
            detections.expressions[a] > detections.expressions[b] ? a : b
          );
          setStatusText(`Detected mood: ${dominantEmotion}`);
          cleanup();
          setTimeout(() => onMoodDetected(dominantEmotion), 1000);
        }
      } catch (e) {
        console.warn('Initial mood check failed:', e);
      }
    };

    intervalRef.current = setInterval(detectFace, DETECTION_INTERVAL_MS);
    timeoutRef.current = setTimeout(() => {
      if (!isDetectionDone.current) {
        isDetectionDone.current = true;
        setStatusText('Welcome! Setting baseline mood...');
        cleanup();
        setTimeout(() => onMoodDetected('calm'), 1200);
      }
    }, DETECTION_TIMEOUT_MS);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#F9F6F0] text-stone-800 font-serif flex flex-col items-center justify-center p-6 selection:bg-emerald-200">
      <div className="text-center space-y-3 max-w-sm">
        <h2 className="text-3xl font-semibold text-emerald-950">ManoMitra</h2>
        <div className="px-4 py-2 bg-stone-200/70 border border-stone-300 rounded-full inline-block">
          <p className="text-sm font-sans text-stone-700">{statusText}</p>
        </div>
      </div>

      {/* Stable Video Container with outer decorative aura ring */}
      <div className="my-8 relative w-56 h-56 flex items-center justify-center">
        {/* Outer decorative spinning dashed border ring (video inside stays STABLE) */}
        <div 
          className="absolute inset-0 rounded-full border-2 border-dashed border-emerald-600/40 animate-spin" 
          style={{ animationDuration: '20s' }}
        />
        
        {/* Stable Video Box */}
        <div className="w-48 h-48 rounded-full overflow-hidden shadow-inner bg-stone-900 border-2 border-emerald-700/30 z-10">
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            onPlay={handleVideoPlay}
            className="w-full h-full object-cover transform -scale-x-100"
          />
        </div>
      </div>

      <p className="text-xs text-stone-500 font-sans tracking-wide italic">
        Preparing your voice-first safe space...
      </p>
    </div>
  );
}

export default LoadingScreen;