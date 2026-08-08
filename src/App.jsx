import React, { useState, useEffect } from 'react';
import SplashScreen from './components/SplashScreen';
import LoadingScreen from './components/LoadingScreen';
import StoryScreen from './components/StoryScreen';
import { loadModels } from './utils/modelLoader';

const APP_STATE = {
  SPLASH: 'SPLASH',
  LOADING: 'LOADING',
  STORY: 'STORY',
};

function App() {
  const [appState, setAppState] = useState(APP_STATE.SPLASH);
  const [baselineMood, setBaselineMood] = useState('calm');

  useEffect(() => {
    loadModels();
  }, []);

  const handleStart = () => {
    setAppState(APP_STATE.LOADING);
  };

  const handleMoodDetected = (mood) => {
    setBaselineMood(mood || 'calm');
    setAppState(APP_STATE.STORY);
  };

  switch (appState) {
    case APP_STATE.SPLASH:
      return <SplashScreen onStart={handleStart} />;
    case APP_STATE.LOADING:
      return <LoadingScreen onMoodDetected={handleMoodDetected} />;
    case APP_STATE.STORY:
      return <StoryScreen baselineMood={baselineMood} />;
    default:
      return <SplashScreen onStart={handleStart} />;
  }
}

export default App;