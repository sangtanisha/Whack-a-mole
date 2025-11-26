import React, { useRef, useEffect, useState } from 'react';
import { visionService, isFist } from '../services/visionService';
import { audioService } from '../services/audioService';
import { GameState, MoleEntity, MoleState, AnimalType, Particle, HandData } from '../types';
import { COLORS, GAME_CONFIG, ANIMAL_PALETTE } from '../constants';

interface GameCanvasProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  gameState: GameState;
  onScoreUpdate: (score: number) => void;
  onTimeUpdate: (time: number) => void;
  setGameState: (state: GameState) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  videoRef, 
  gameState, 
  onScoreUpdate, 
  onTimeUpdate,
  setGameState
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const molesRef = useRef<MoleEntity[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const scoreRef = useRef(0);
  const timeLeftRef = useRef(GAME_CONFIG.GAME_DURATION);
  const lastTimeRef = useRef<number>(0);
  const spawnTimerRef = useRef<number>(0);
  const handPosRef = useRef<HandData>({ x: 0, y: 0, isFist: false, isHitFrame: false });
  const wasFistRef = useRef<boolean>(false);

  // Initialize Moles
  useEffect(() => {
    const moles: MoleEntity[] = [];
    const offsetX = 0.2; // normalized coordinates
    const startY = 0.55;
    const gapX = 0.3;
    const gapY = 0.2;

    let id = 0;
    for (let r = 0; r < GAME_CONFIG.GRID_ROWS; r++) {
      for (let c = 0; c < GAME_CONFIG.GRID_COLS; c++) {
        moles.push({
          id: id++,
          row: r,
          col: c,
          x: offsetX + (c * gapX),
          y: startY + (r * gapY),
          state: MoleState.HIDDEN,
          type: AnimalType.BEAR,
          animTimer: 0,
          visibleTimer: 0,
          scale: 1,
          rotation: 0,
        });
      }
    }
    molesRef.current = moles;
  }, []);

  // Reset Game Logic when State Changes to PLAYING
  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      scoreRef.current = 0;
      timeLeftRef.current = GAME_CONFIG.GAME_DURATION;
      spawnTimerRef.current = 0;
      particlesRef.current = [];
      wasFistRef.current = false;
      handPosRef.current = { x: 0, y: 0, isFist: false, isHitFrame: false };
      
      // Reset all moles
      if (molesRef.current) {
        molesRef.current.forEach(mole => {
          mole.state = MoleState.HIDDEN;
          mole.animTimer = 0;
          mole.visibleTimer = 0;
        });
      }
    }
  }, [gameState]);

  // Main Game Loop
  const tick = (time: number) => {
    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (canvas && ctx && videoRef.current) {
      // 1. Vision Processing
      const video = videoRef.current;
      if (video.readyState === 4) {
        const detection = visionService.detect(video);
        if (detection && detection.landmarks && detection.landmarks.length > 0) {
          const landmarks = detection.landmarks[0];
          const fist = isFist(landmarks);
          
          // Use Index finger MCP (5) or Center of Palm (0 or 9) for hit detection
          // We mirror X because webcam is usually mirrored
          const x = (1 - landmarks[9].x) * canvas.width; 
          const y = landmarks[9].y * canvas.height;

          // Detect "Punch" event (Transition from Open -> Fist)
          // OR simply allow holding fist to smash. Let's do transition for better feel or continuous check.
          // Continuous check is easier for AR "Whack".
          const isHitFrame = fist && !wasFistRef.current; 

          handPosRef.current = { x, y, isFist: fist, isHitFrame };
          wasFistRef.current = fist;
        } else {
            // Reset hand if lost tracking
            handPosRef.current.isFist = false;
        }
      }

      // 2. Clear Canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 3. Update Game Logic (only if playing)
      if (gameState === GameState.PLAYING) {
        updateGameLogic(deltaTime);
      }

      // 4. Render Scene
      renderScene(ctx, canvas.width, canvas.height);
      renderHand(ctx, handPosRef.current);
    }

    requestRef.current = requestAnimationFrame(tick);
  };

  const updateGameLogic = (dt: number) => {
    // Timer
    timeLeftRef.current -= dt / 1000;
    if (timeLeftRef.current <= 0) {
      timeLeftRef.current = 0;
      setGameState(GameState.GAME_OVER);
    }
    onTimeUpdate(Math.ceil(timeLeftRef.current));

    // Spawning
    spawnTimerRef.current -= dt;
    if (spawnTimerRef.current <= 0) {
      const hiddenMoles = molesRef.current.filter(m => m.state === MoleState.HIDDEN);
      if (hiddenMoles.length > 0) {
        const pick = hiddenMoles[Math.floor(Math.random() * hiddenMoles.length)];
        pick.state = MoleState.RISING;
        pick.animTimer = 0;
        pick.type = Object.values(AnimalType)[Math.floor(Math.random() * 4)] as AnimalType;
        pick.visibleTimer = GAME_CONFIG.MIN_VISIBLE_TIME + Math.random() * (GAME_CONFIG.MAX_VISIBLE_TIME - GAME_CONFIG.MIN_VISIBLE_TIME);
      }
      // Difficulty: spawn faster as time goes on
      const difficultyFactor = timeLeftRef.current / GAME_CONFIG.GAME_DURATION;
      spawnTimerRef.current = GAME_CONFIG.BASE_SPAWN_RATE * (0.5 + 0.5 * difficultyFactor);
    }

    // Update Moles
    molesRef.current.forEach(mole => {
      // Hit Detection
      if ((mole.state === MoleState.VISIBLE || mole.state === MoleState.RISING) && handPosRef.current.isFist) {
        // Simple distance check
        // Mole position is normalized 0-1. Convert to canvas.
        const moleScreenX = mole.x * canvasRef.current!.width;
        const moleScreenY = mole.y * canvasRef.current!.height;
        const dist = Math.sqrt(
          Math.pow(handPosRef.current.x - moleScreenX, 2) + 
          Math.pow(handPosRef.current.y - moleScreenY, 2)
        );
        
        // Hit radius approx 80px depending on screen size
        if (dist < 80) {
          mole.state = MoleState.HIT;
          mole.animTimer = 0;
          scoreRef.current += 10;
          onScoreUpdate(scoreRef.current);
          audioService.playHitSound();
          createParticles(moleScreenX, moleScreenY, 'STAR');
        }
      }

      if (mole.state === MoleState.RISING) {
        mole.animTimer += dt / 200; // Rise duration
        if (mole.animTimer >= 1) {
          mole.state = MoleState.VISIBLE;
          mole.animTimer = 1;
        }
      } else if (mole.state === MoleState.VISIBLE) {
        mole.visibleTimer -= dt;
        if (mole.visibleTimer <= 0) {
          mole.state = MoleState.RETREATING;
          mole.animTimer = 0;
        }
      } else if (mole.state === MoleState.RETREATING) {
        mole.animTimer += dt / 200;
        if (mole.animTimer >= 1) {
          mole.state = MoleState.HIDDEN;
        }
      } else if (mole.state === MoleState.HIT) {
        mole.animTimer += dt / 150;
        if (mole.animTimer >= 1) {
          mole.state = MoleState.HIDDEN;
        }
      }
    });

    // Update Particles
    particlesRef.current.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life -= dt / 1000;
      p.vy += 0.5; // gravity
    });
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);
  };

  const createParticles = (x: number, y: number, type: 'STAR' | 'DUST') => {
    for (let i = 0; i < 8; i++) {
      particlesRef.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 10,
        vy: (Math.random() - 1) * 10 - 5,
        life: 0.5 + Math.random() * 0.5,
        color: type === 'STAR' ? COLORS.YELLOW_DARK : COLORS.PINK_BASE,
        size: 5 + Math.random() * 5,
        type
      });
    }
  };

  // --- RENDERING HELPERS ---

  const renderScene = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    // 1. Draw Platform (Trapezoid for 3D effect)
    ctx.save();
    ctx.beginPath();
    const pad = 0.1 * w;
    const groundY = 0.45 * h;
    const baseH = h;
    
    // Draw base shape
    ctx.moveTo(pad, groundY); // Top Left
    ctx.lineTo(w - pad, groundY); // Top Right
    ctx.lineTo(w, baseH); // Bottom Right
    ctx.lineTo(0, baseH); // Bottom Left
    ctx.closePath();
    
    // Gradient fill
    const grad = ctx.createLinearGradient(0, groundY, 0, baseH);
    grad.addColorStop(0, COLORS.BROWN_BASE);
    grad.addColorStop(1, COLORS.BROWN_DARK);
    ctx.fillStyle = grad;
    ctx.fill();
    
    // Stitching detail
    ctx.strokeStyle = '#FFFFFF44';
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // 2. Draw Holes & Moles
    // Sort by row (Y) so lower moles overlap higher ones if needed (simple z-indexing)
    const sortedMoles = [...molesRef.current].sort((a, b) => a.y - b.y);

    sortedMoles.forEach(mole => {
      const cx = mole.x * w;
      const cy = mole.y * h;
      const radiusX = 60;
      const radiusY = 30;

      // Draw Hole (Back rim)
      ctx.fillStyle = COLORS.BROWN_DARK;
      ctx.beginPath();
      ctx.ellipse(cx, cy, radiusX, radiusY, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw Mole
      drawMole(ctx, mole, cx, cy);

      // Draw Hole (Front Mask - to make it look like they come OUT of the hole)
      // Actually, standard z-ordering usually works if we draw the mole, then the bottom half of the hole rim?
      // Simpler: Draw hole, then draw mole clipped to a region above the hole center?
      // Let's use `clip` for the rising/lowering effect.
    });

    // 3. Draw Particles
    particlesRef.current.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      if (p.type === 'STAR') {
        drawStar(ctx, 0, 0, 5, p.size, p.size/2);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });
  };

  const drawMole = (ctx: CanvasRenderingContext2D, mole: MoleEntity, x: number, y: number) => {
    if (mole.state === MoleState.HIDDEN) return;

    let offsetY = 0;
    const maxRise = 80;

    if (mole.state === MoleState.RISING) {
      offsetY = maxRise * mole.animTimer; // 0 to 80
    } else if (mole.state === MoleState.VISIBLE) {
      offsetY = maxRise;
      // Idle wiggle
      offsetY += Math.sin(Date.now() / 100) * 2;
    } else if (mole.state === MoleState.RETREATING) {
      offsetY = maxRise * (1 - mole.animTimer);
    } else if (mole.state === MoleState.HIT) {
       // Squash effect
       offsetY = maxRise * (1 - mole.animTimer * 0.5); // Sink a bit
    }

    ctx.save();
    
    // Clip to hole area so they don't float below the hole weirdly
    // We want them to appear from the hole center upwards.
    // The "Hole" is at `y`. The mole head is at `y - offsetY`.
    // Simple clipping:
    ctx.beginPath();
    ctx.rect(x - 100, y - 200, 200, 215); // Allow drawing above the hole line
    ctx.clip();

    const drawY = y - offsetY + 20; // +20 to sit *in* the hole

    // Squish on hit
    let scaleX = 1;
    let scaleY = 1;
    if (mole.state === MoleState.HIT) {
      scaleX = 1.3;
      scaleY = 0.7;
    }

    // Body/Head Color
    let color = ANIMAL_PALETTE.BEAR;
    if (mole.type === AnimalType.BUNNY) color = ANIMAL_PALETTE.BUNNY;
    if (mole.type === AnimalType.DUCK) color = ANIMAL_PALETTE.DUCK;
    if (mole.type === AnimalType.PUPPY) color = ANIMAL_PALETTE.PUPPY;

    ctx.translate(x, drawY);
    ctx.scale(scaleX, scaleY);

    // Ears
    ctx.fillStyle = color;
    if (mole.type === AnimalType.BUNNY) {
      ctx.beginPath(); ctx.ellipse(-25, -50, 10, 30, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(25, -50, 10, 30, 0.2, 0, Math.PI * 2); ctx.fill();
    } else if (mole.type === AnimalType.BEAR) {
      ctx.beginPath(); ctx.arc(-35, -35, 15, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(35, -35, 15, 0, Math.PI*2); ctx.fill();
    }

    // Head
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0; // reset shadow

    // Eyes
    ctx.fillStyle = '#000';
    let eyeState = 5; // Open
    if (mole.state === MoleState.HIT) eyeState = 2; // Squint/X
    
    if (eyeState === 5) {
      ctx.beginPath(); ctx.arc(-20, -5, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(20, -5, 5, 0, Math.PI * 2); ctx.fill();
      // Shine
      ctx.fillStyle = '#FFF';
      ctx.beginPath(); ctx.arc(-18, -7, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(22, -7, 2, 0, Math.PI * 2); ctx.fill();
    } else {
      // X eyes
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      ctx.beginPath(); 
      ctx.moveTo(-25, -8); ctx.lineTo(-15, -2);
      ctx.moveTo(-15, -8); ctx.lineTo(-25, -2);
      ctx.stroke();

      ctx.beginPath(); 
      ctx.moveTo(15, -8); ctx.lineTo(25, -2);
      ctx.moveTo(25, -8); ctx.lineTo(15, -2);
      ctx.stroke();
    }

    // Blush
    ctx.fillStyle = 'rgba(255, 183, 206, 0.6)'; // Pink transparent
    ctx.beginPath(); ctx.arc(-30, 10, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(30, 10, 8, 0, Math.PI * 2); ctx.fill();

    // Snout
    ctx.fillStyle = '#FFF';
    ctx.beginPath(); ctx.ellipse(0, 10, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#333';
    ctx.beginPath(); ctx.arc(0, 8, 4, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  };

  const drawStar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) => {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        ctx.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        ctx.lineTo(x, y);
        rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
  }

  const renderHand = (ctx: CanvasRenderingContext2D, hand: HandData) => {
    if (hand.x === 0 && hand.y === 0) return;

    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = hand.isFist ? COLORS.YELLOW_DARK : COLORS.PINK_DARK;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    
    // Draw cursor
    ctx.beginPath();
    ctx.arc(hand.x, hand.y, hand.isFist ? 20 : 10, 0, Math.PI * 2);
    ctx.stroke();

    if (hand.isFist) {
      ctx.fillStyle = COLORS.YELLOW_BASE;
      ctx.fill();
      // Draw Impact lines if hit frame
      if (hand.isHitFrame) {
        ctx.strokeStyle = COLORS.YELLOW_DARK;
        ctx.lineWidth = 2;
        for(let i=0; i<8; i++) {
          const angle = (i / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(hand.x + Math.cos(angle)*25, hand.y + Math.sin(angle)*25);
          ctx.lineTo(hand.x + Math.cos(angle)*40, hand.y + Math.sin(angle)*40);
          ctx.stroke();
        }
      }
    }
    
    ctx.restore();
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(tick);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState]); // Re-bind if game state changes

  // Resize handler
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current && videoRef.current) {
         canvasRef.current.width = window.innerWidth;
         canvasRef.current.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute top-0 left-0 w-full h-full z-10 pointer-events-none"
    />
  );
};

export default GameCanvas;