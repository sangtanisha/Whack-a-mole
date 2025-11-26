import React, { useRef, useState, useEffect } from 'react';
import { visionService } from './services/visionService';
import { audioService } from './services/audioService';
import { GameState, GameState as GameStateType } from './types';
import GameCanvas from './components/GameCanvas';
import ScoreBoard from './components/ScoreBoard';
import StartScreen from './components/StartScreen';
import EndScreen from './components/EndScreen';

const App: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [gameState, setGameState] = useState<GameStateType>(GameState.LOADING);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isVisionLoaded, setIsVisionLoaded] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        // Initialize Vision
        await visionService.initialize();
        setIsVisionLoaded(true);
        setGameState(GameState.MENU);

        // Setup Camera
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
              facingMode: 'user',
              width: { ideal: 1280 },
              height: { ideal: 720 }
            }
          });
          
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play();
          }
        }
      } catch (err) {
        console.error("Initialization error:", err);
        alert("Camera permission required or MediaPipe failed to load.");
      }
    };

    init();
  }, []);

  const handleStartGame = () => {
    setScore(0);
    setTimeLeft(60);
    setGameState(GameState.PLAYING);
    audioService.playFanfare();
  };

  const handleRestart = () => {
    handleStartGame();
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-brown-dark">
      {/* Camera Feed */}
      <video
        ref={videoRef}
        className="absolute top-0 left-0 min-w-full min-h-full object-cover transform -scale-x-100"
        playsInline
        muted
      />

      {/* Game Layer */}
      <GameCanvas 
        videoRef={videoRef}
        gameState={gameState}
        onScoreUpdate={setScore}
        onTimeUpdate={setTimeLeft}
        setGameState={setGameState}
      />

      {/* UI Layers */}
      {gameState === GameState.PLAYING && (
        <ScoreBoard score={score} time={timeLeft} />
      )}

      {(gameState === GameState.MENU || gameState === GameState.LOADING) && (
        <StartScreen onStart={handleStartGame} isLoading={!isVisionLoaded} />
      )}

      {gameState === GameState.GAME_OVER && (
        <EndScreen score={score} onRestart={handleRestart} />
      )}
      
      {/* Branding / Info - sticky bottom */}
      <div className="absolute bottom-2 right-4 z-20 opacity-50 text-white text-[10px] pointer-events-none">
        Powered by MediaPipe & Gemini
      </div>
    </div>
  );
};

export default App;