import React from 'react';

interface ScoreBoardProps {
  score: number;
  time: number;
}

const ScoreBoard: React.FC<ScoreBoardProps> = ({ score, time }) => {
  return (
    <div className="absolute top-4 left-0 w-full px-4 flex justify-between z-20 pointer-events-none">
      
      {/* Timer Bubble */}
      <div className="bg-yellow-dark border-4 border-white rounded-full w-20 h-20 flex items-center justify-center shadow-lg animate-wiggle">
        <div className="text-center">
          <span className="block text-xs font-bold text-brown-dark uppercase tracking-wider">Time</span>
          <span className={`text-2xl font-black ${time < 10 ? 'text-red-600' : 'text-brown-dark'}`}>
            {time}
          </span>
        </div>
      </div>

      {/* Score Bubble */}
      <div className="bg-pink-dark border-4 border-white rounded-full px-6 h-16 flex items-center justify-center shadow-lg transform -rotate-2">
        <span className="text-3xl font-black text-white drop-shadow-md">
          {score} <span className="text-sm">pts</span>
        </span>
      </div>
    </div>
  );
};

export default ScoreBoard;