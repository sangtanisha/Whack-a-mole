import React, { useState, useEffect } from 'react';

interface StartScreenProps {
  onStart: () => void;
  isLoading: boolean;
}

const StartScreen: React.FC<StartScreenProps> = ({ onStart, isLoading }) => {
  const [showQR, setShowQR] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setShareUrl(window.location.href);
    }
  }, []);

  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center border-b-8 border-brown-base transform transition-all relative">
        
        {/* Title & Description */}
        <h1 className="text-4xl font-black text-pink-dark mb-2 tracking-tight">Punch Pals!</h1>
        <p className="text-brown-dark font-medium mb-6">
          Augmented Reality Whack-A-Mole
        </p>

        {/* Instructions */}
        <div className="bg-yellow-100 p-4 rounded-xl mb-6 text-left">
          <h3 className="font-bold text-brown-dark mb-2">How to play:</h3>
          <ul className="text-sm text-brown-base space-y-1 list-disc pl-4">
            <li>Allow camera access.</li>
            <li>Stand back so your hands are visible.</li>
            <li>Make a <b>FIST</b> ✊ to punch animals!</li>
          </ul>
        </div>

        {/* Play Button */}
        <button 
          onClick={onStart}
          disabled={isLoading}
          className={`
            w-full py-4 rounded-xl font-black text-xl text-white shadow-lg transition-transform active:scale-95 mb-4
            ${isLoading ? 'bg-gray-400 cursor-not-allowed' : 'bg-pink-dark hover:bg-pink-base hover:-translate-y-1'}
          `}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Loading Vision...
            </span>
          ) : (
            "PLAY NOW! ✊"
          )}
        </button>

        {/* Mobile Share Button */}
        <button 
          onClick={() => setShowQR(true)}
          className="text-brown-base text-sm hover:text-brown-dark underline flex items-center justify-center w-full gap-1 font-bold"
        >
          <span>📱</span> Play on Mobile
        </button>
      </div>

      {/* QR Code Overlay */}
      {showQR && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-white p-6 rounded-2xl shadow-2xl max-w-xs w-full text-center relative animate-wiggle">
            <button 
              onClick={() => setShowQR(false)}
              className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 font-bold"
            >
              ✕
            </button>
            <h3 className="text-xl font-black text-brown-dark mb-4">Scan to Play</h3>
            <div className="bg-white p-2 rounded-lg border-2 border-dashed border-brown-base inline-block mb-4">
               {shareUrl ? (
                 <img 
                   src={`https://quickchart.io/qr?text=${encodeURIComponent(shareUrl)}&size=200`} 
                   alt="QR Code" 
                   className="w-48 h-48 mx-auto"
                 />
               ) : (
                 <div className="w-48 h-48 flex items-center justify-center text-gray-400">Loading URL...</div>
               )}
            </div>
            <p className="text-sm text-gray-500 font-medium mb-2">
              Point your phone camera at this code to open the game on your device.
            </p>
            <div className="bg-gray-100 p-2 rounded text-[10px] text-gray-500 break-all select-all">
              {shareUrl}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StartScreen;