export enum GameState {
  LOADING = 'LOADING',
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export enum AnimalType {
  BEAR = 'BEAR',
  BUNNY = 'BUNNY',
  DUCK = 'DUCK',
  PUPPY = 'PUPPY'
}

export enum MoleState {
  HIDDEN = 'HIDDEN',
  RISING = 'RISING',
  VISIBLE = 'VISIBLE',
  HIT = 'HIT',
  RETREATING = 'RETREATING'
}

export interface MoleEntity {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  state: MoleState;
  type: AnimalType;
  animTimer: number; // 0 to 1 progress
  visibleTimer: number; // Time remaining visible
  scale: number;
  rotation: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
  type: 'STAR' | 'DUST';
}

export interface HandData {
  x: number;
  y: number;
  isFist: boolean;
  isHitFrame: boolean; // True only for the frame the fist "closes" or enters a target
}