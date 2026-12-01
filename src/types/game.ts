export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'ROUND_SUMMARY' | 'GAME_OVER';

export type ChapterId = 'loop' | 'physics' | 'collisions' | 'rules' | 'juice';

export type ThemeId = 'meadow' | 'dungeon' | 'orbit';

export type HeroId = 'knight' | 'bot' | 'fox';

export type LayoutId = 'staircase' | 'bridge' | 'arena';

export interface GameConfig {
  gameTitle: string;
  gameHook: string;
  theme: ThemeId;
  hero: HeroId;
  layout: LayoutId;
  timeScale: number; // 0.25 to 2.0
  moveSpeed: number; // px/s
  gravity: number; // px/s^2
  jumpForce: number; // px/s (positive magnitude)
  hazardCount: number; // 0 to 4
  hazardSpeed: number; // px/s
  coinTarget: number; // 3 to 8
  startingLives: number; // 1 to 5
  showGrid: boolean;
  showHitboxes: boolean;
  showVelocity: boolean;
  enableShake: boolean;
  enableParticles: boolean;
  enableSquash: boolean;
  enableAudio: boolean;
}

export interface LiveTelemetry {
  fps: number;
  deltaTimeMs: number;
  playerX: number;
  playerY: number;
  velocityX: number;
  velocityY: number;
  grounded: boolean;
  score: number;
  coinsCollected: number;
  lives: number;
  colliding: boolean;
}

export const DEFAULT_CONFIG: GameConfig = {
  gameTitle: 'Coin Dash',
  gameHook: 'Jump across moving platforms, dodge patrolling spikes, and collect every gold coin.',
  theme: 'meadow',
  hero: 'bot',
  layout: 'staircase',
  timeScale: 1,
  moveSpeed: 280,
  gravity: 1350,
  jumpForce: 540,
  hazardCount: 2,
  hazardSpeed: 110,
  coinTarget: 5,
  startingLives: 3,
  showGrid: false,
  showHitboxes: false,
  showVelocity: false,
  enableShake: true,
  enableParticles: true,
  enableSquash: true,
  enableAudio: true,
};
