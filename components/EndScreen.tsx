import React, { useEffect, useState } from 'react';
import { generateEndGameMessage } from '../services/geminiService';

interface EndScreenProps {
  score: number;
  onRestart: () => void;
}

const EndScreen: React.FC<EndScreenProps> = ({ score, onRestart }) => {
  const [message, setMessage] = useState("Calculating cuteness...");

  useEffect(() => {
    let mounted = true;
    generateEndGameMessage(score).then(msg => {
      if (mounted) setMessage(msg);
    });
    return () => { mounted = false; };
  }, [score]);

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/70 backdrop-blur-md">
      <div className="bg-yellow-base p-8 rounded-full shadow-[0_0_50px_rgba(255,226,138,0.5)] w-[320px] h-[320px] flex flex-col items-center justify-center border-8 border-white animate-bounce-slow text-center relative">
        
        {/* Decorative Stars */}
        <div className="absolute -top-4 -right-4 text-4xl">✨</div>
        <div className="absolute -bottom-2 -left-4 text-4xl">🌟</div>

        <h2 className="text-3xl font-black text-brown-dark mb-1">TIME'S UP!</h2>
        <div className="text-brown-base font-bold mb-4">Final Score</div>
        
        <div className="text-6xl font-black text-pink-dark drop-shadow-sm mb-4">
          {score}
        </div>

        <p className="text-brown-dark text-sm px-4 mb-6 italic leading-tight">
          "{message}"
        </p>

        <button 
          onClick={onRestart}
          className="bg-white text-brown-dark font-black py-3 px-8 rounded-full shadow-md hover:bg-gray-50 hover:scale-105 transition-all"
        >
          PLAY AGAIN ↺
        </button>
      </div>
    </div>
  );
};

export default EndScreen;