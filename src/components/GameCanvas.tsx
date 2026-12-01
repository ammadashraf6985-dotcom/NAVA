import React, { useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
} from 'lucide-react';
import {
  GameConfig,
  GameState,
  LayoutId,
  LiveTelemetry,
  ThemeId,
} from '../types/game';
import { soundEngine } from '../utils/sound';

interface GameCanvasProps {
  config: GameConfig;
  gameState: GameState;
  onGameStateChange: (next: GameState) => void;
  onTelemetry: (t: LiveTelemetry) => void;
  onToggleAudio: () => void;
}

interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Coin {
  x: number;
  y: number;
  r: number;
  collected: boolean;
  phase: number;
}

interface Hazard {
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  dir: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const CANVAS_W = 760;
const CANVAS_H = 440;

const PLATFORMS_BY_LAYOUT: Record<LayoutId, Platform[]> = {
  staircase: [
    { x: 0, y: 400, w: 760, h: 40 },
    { x: 105, y: 318, w: 155, h: 18 },
    { x: 305, y: 248, w: 165, h: 18 },
    { x: 515, y: 178, w: 170, h: 18 },
    { x: 115, y: 145, w: 140, h: 18 },
  ],
  bridge: [
    { x: 0, y: 400, w: 225, h: 40 },
    { x: 265, y: 342, w: 230, h: 18 },
    { x: 535, y: 400, w: 225, h: 40 },
    { x: 135, y: 222, w: 150, h: 18 },
    { x: 475, y: 222, w: 150, h: 18 },
  ],
  arena: [
    { x: 0, y: 400, w: 760, h: 40 },
    { x: 65, y: 292, w: 175, h: 18 },
    { x: 520, y: 292, w: 175, h: 18 },
    { x: 275, y: 202, w: 210, h: 18 },
  ],
};

const COIN_SPOTS_BY_LAYOUT: Record<LayoutId, Array<[number, number]>> = {
  staircase: [
    [182, 282],
    [388, 212],
    [600, 142],
    [185, 108],
    [650, 360],
    [435, 360],
    [290, 180],
    [520, 290],
  ],
  bridge: [
    [380, 304],
    [210, 184],
    [550, 184],
    [640, 360],
    [110, 360],
    [380, 165],
    [295, 250],
    [465, 250],
  ],
  arena: [
    [152, 254],
    [608, 254],
    [380, 164],
    [380, 360],
    [680, 360],
    [220, 360],
    [540, 360],
    [380, 96],
  ],
};

interface ThemePalette {
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  platformBody: string;
  platformTop: string;
  gridLine: string;
  gridText: string;
  coinFill: string;
  coinRim: string;
  hazardFill: string;
}

const THEMES: Record<ThemeId, ThemePalette> = {
  meadow: {
    skyTop: '#dbeafe',
    skyBottom: '#f0f9ff',
    hillFar: '#bfdbfe',
    hillNear: '#93c5fd',
    platformBody: '#1e293b',
    platformTop: '#16a34a',
    gridLine: 'rgba(15, 23, 42, 0.08)',
    gridText: 'rgba(15, 23, 42, 0.45)',
    coinFill: '#f59e0b',
    coinRim: '#b45309',
    hazardFill: '#dc2626',
  },
  dungeon: {
    skyTop: '#1e1b2e',
    skyBottom: '#2d2842',
    hillFar: '#373052',
    hillNear: '#433b63',
    platformBody: '#334155',
    platformTop: '#94a3b8',
    gridLine: 'rgba(248, 250, 252, 0.08)',
    gridText: 'rgba(248, 250, 252, 0.45)',
    coinFill: '#fbbf24',
    coinRim: '#d97706',
    hazardFill: '#ef4444',
  },
  orbit: {
    skyTop: '#090d16',
    skyBottom: '#0f172a',
    hillFar: '#172554',
    hillNear: '#1e3a8a',
    platformBody: '#1e293b',
    platformTop: '#38bdf8',
    gridLine: 'rgba(56, 189, 248, 0.1)',
    gridText: 'rgba(148, 163, 184, 0.55)',
    coinFill: '#facc15',
    coinRim: '#ca8a04',
    hazardFill: '#f43f5e',
  },
};

export const GameCanvas: React.FC<GameCanvasProps> = ({
  config,
  gameState,
  onGameStateChange,
  onTelemetry,
  onToggleAudio,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const configRef = useRef<GameConfig>(config);
  const stateRef = useRef<GameState>(gameState);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

  useEffect(() => {
    stateRef.current = gameState;
  }, [gameState]);

  const inputRef = useRef({ left: false, right: false, jump: false, jumpQueued: false });

  const worldRef = useRef({
    player: {
      x: 42,
      y: 340,
      w: 30,
      h: 34,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1,
      scaleX: 1,
      scaleY: 1,
      lives: config.startingLives,
      coinsCollected: 0,
      score: 0,
      invulnTimer: 0,
      colliding: false,
    },
    coins: [] as Coin[],
    hazards: [] as Hazard[],
    particles: [] as Particle[],
    shakeTimer: 0,
    shakeStrength: 0,
    elapsed: 0,
    fpsSmooth: 60,
    lastTelemetryPush: 0,
  });

  const buildWorldEntities = useCallback((cfg: GameConfig) => {
    const w = worldRef.current;
    w.player = {
      x: 42,
      y: 340,
      w: 30,
      h: 34,
      vx: 0,
      vy: 0,
      grounded: false,
      facing: 1,
      scaleX: 1,
      scaleY: 1,
      lives: cfg.startingLives,
      coinsCollected: 0,
      score: 0,
      invulnTimer: 0,
      colliding: false,
    };

    const spots = COIN_SPOTS_BY_LAYOUT[cfg.layout];
    w.coins = spots.slice(0, cfg.coinTarget).map(([x, y], idx) => ({
      x,
      y,
      r: 11,
      collected: false,
      phase: idx * 0.9,
    }));

    const hazards: Hazard[] = [];
    const baseBounds =
      cfg.layout === 'bridge'
        ? [
            { x: 300, y: 316, minX: 270, maxX: 490 },
            { x: 560, y: 374, minX: 540, maxX: 745 },
            { x: 165, y: 196, minX: 140, maxX: 280 },
            { x: 500, y: 196, minX: 480, maxX: 620 },
          ]
        : [
            { x: 240, y: 374, minX: 120, maxX: 370 },
            { x: 520, y: 374, minX: 400, maxX: 720 },
            { x: 340, y: 222, minX: 310, maxX: 465 },
            { x: 545, y: 152, minX: 520, maxX: 680 },
          ];

    for (let i = 0; i < cfg.hazardCount; i++) {
      const slot = baseBounds[i % baseBounds.length];
      hazards.push({
        x: slot.x,
        y: slot.y,
        w: 24,
        h: 26,
        minX: slot.minX,
        maxX: slot.maxX,
        dir: i % 2 === 0 ? 1 : -1,
      });
    }
    w.hazards = hazards;
    w.particles = [];
    w.shakeTimer = 0;
  }, []);

  // Rebuild level entities whenever structural rule settings change
  useEffect(() => {
    buildWorldEntities(config);
    onTelemetry({
      fps: 60,
      deltaTimeMs: 16.7,
      playerX: 42,
      playerY: 340,
      velocityX: 0,
      velocityY: 0,
      grounded: false,
      score: 0,
      coinsCollected: 0,
      lives: config.startingLives,
      colliding: false,
    });
  }, [
    config.layout,
    config.hazardCount,
    config.coinTarget,
    config.startingLives,
    buildWorldEntities,
    onTelemetry,
  ]);

  const handleRestart = useCallback(() => {
    buildWorldEntities(configRef.current);
    onGameStateChange('PLAYING');
  }, [buildWorldEntities, onGameStateChange]);

  const spawnBurst = (x: number, y: number, color: string, count: number) => {
    if (!configRef.current.enableParticles) return;
    const w = worldRef.current;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 70 + Math.random() * 140;
      w.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
        color,
        size: 3 + Math.random() * 3,
      });
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        if (!inputRef.current.jump) {
          inputRef.current.jumpQueued = true;
        }
        inputRef.current.jump = true;
      }
      if (e.code === 'KeyR' && stateRef.current !== 'TITLE_MENU') {
        handleRestart();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        inputRef.current.jump = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleRestart]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const cfg = configRef.current;
      const st = stateRef.current;
      const w = worldRef.current;
      const p = w.player;
      const dt = rawDt * cfg.timeScale;
      w.elapsed += dt;

      if (rawDt > 0) {
        const instantFps = Math.min(144, Math.round(1 / rawDt));
        w.fpsSmooth = w.fpsSmooth * 0.9 + instantFps * 0.1;
      }

      const platforms = PLATFORMS_BY_LAYOUT[cfg.layout];

      if (st === 'PLAYING') {
        // Horizontal movement
        const dir = (inputRef.current.right ? 1 : 0) - (inputRef.current.left ? 1 : 0);
        p.vx = dir * cfg.moveSpeed;
        if (dir !== 0) p.facing = dir;

        // Jump impulse
        if ((inputRef.current.jumpQueued || inputRef.current.jump) && p.grounded) {
          p.vy = -cfg.jumpForce;
          p.grounded = false;
          inputRef.current.jumpQueued = false;
          if (cfg.enableSquash) {
            p.scaleX = 0.78;
            p.scaleY = 1.26;
          }
          soundEngine.playJump(cfg.enableAudio);
          spawnBurst(p.x + p.w / 2, p.y + p.h, '#93c5fd', 6);
        }
        inputRef.current.jumpQueued = false;

        // Gravity integration
        p.vy += cfg.gravity * dt;
        p.x = Math.max(0, Math.min(CANVAS_W - p.w, p.x + p.vx * dt));
        p.y += p.vy * dt;

        // Relax squash & stretch back to (1, 1)
        p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 14);
        p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 14);

        // Platform AABB collision (top landing)
        const wasGrounded = p.grounded;
        p.grounded = false;
        for (const plat of platforms) {
          const overlapsX = p.x < plat.x + plat.w && p.x + p.w > plat.x;
          const overlapsY = p.y < plat.y + plat.h && p.y + p.h > plat.y;
          if (overlapsX && overlapsY && p.vy >= 0) {
            const prevBottom = p.y + p.h - p.vy * dt;
            if (prevBottom <= plat.y + 14) {
              p.y = plat.y - p.h;
              if (!wasGrounded && p.vy > 220 && cfg.enableSquash) {
                p.scaleX = 1.24;
                p.scaleY = 0.78;
              }
              p.vy = 0;
              p.grounded = true;
            }
          }
        }

        // Fall off bottom pit
        if (p.y > CANVAS_H + 30) {
          p.lives -= 1;
          p.x = 42;
          p.y = 320;
          p.vx = 0;
          p.vy = 0;
          p.invulnTimer = 1.1;
          soundEngine.playHit(cfg.enableAudio);
          if (cfg.enableShake) {
            w.shakeTimer = 0.25;
            w.shakeStrength = 7;
          }
        }

        if (p.invulnTimer > 0) {
          p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        }

        // Coin collection
        for (const coin of w.coins) {
          if (coin.collected) continue;
          const dx = p.x + p.w / 2 - coin.x;
          const dy = p.y + p.h / 2 - coin.y;
          if (Math.hypot(dx, dy) < coin.r + 16) {
            coin.collected = true;
            p.coinsCollected += 1;
            p.score += 100;
            soundEngine.playCoin(cfg.enableAudio);
            spawnBurst(coin.x, coin.y, '#fbbf24', 12);
          }
        }

        // Patrolling hazards + AABB overlap check
        p.colliding = false;
        for (const h of w.hazards) {
          h.x += h.dir * cfg.hazardSpeed * dt;
          if (h.x <= h.minX) {
            h.x = h.minX;
            h.dir = 1;
          } else if (h.x + h.w >= h.maxX) {
            h.x = h.maxX - h.w;
            h.dir = -1;
          }

          const hit =
            p.x < h.x + h.w - 3 &&
            p.x + p.w > h.x + 3 &&
            p.y < h.y + h.h - 2 &&
            p.y + p.h > h.y + 4;

          if (hit) {
            p.colliding = true;
            if (p.invulnTimer <= 0) {
              p.lives -= 1;
              p.invulnTimer = 1.2;
              p.vy = -270;
              soundEngine.playHit(cfg.enableAudio);
              spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 14);
              if (cfg.enableShake) {
                w.shakeTimer = 0.28;
                w.shakeStrength = 8;
              }
            }
          }
        }

        // Win / Loss transitions
        if (p.coinsCollected >= cfg.coinTarget) {
          soundEngine.playWin(cfg.enableAudio);
          onGameStateChange('ROUND_SUMMARY');
        } else if (p.lives <= 0) {
          onGameStateChange('GAME_OVER');
        }
      }

      // Particles update
      for (let i = w.particles.length - 1; i >= 0; i--) {
        const pt = w.particles[i];
        pt.life -= dt;
        pt.vy += 420 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) {
          w.particles.splice(i, 1);
        }
      }

      if (w.shakeTimer > 0) {
        w.shakeTimer = Math.max(0, w.shakeTimer - rawDt);
      }

      // Render Frame
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        const pal = THEMES[cfg.theme];
        ctx.save();

        if (w.shakeTimer > 0 && cfg.enableShake) {
          const sx = (Math.random() - 0.5) * 2 * w.shakeStrength;
          const sy = (Math.random() - 0.5) * 2 * w.shakeStrength;
          ctx.translate(sx, sy);
        }

        // Sky gradient
        const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        grad.addColorStop(0, pal.skyTop);
        grad.addColorStop(1, pal.skyBottom);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Background scenic silhouettes
        if (cfg.theme === 'orbit') {
          ctx.fillStyle = 'rgba(255,255,255,0.65)';
          for (let i = 0; i < 24; i++) {
            const sx = ((i * 97 + 41) % (CANVAS_W - 20)) + 10;
            const sy = ((i * 53 + 23) % 260) + 18;
            ctx.fillRect(sx, sy, i % 3 === 0 ? 2.5 : 1.5, i % 3 === 0 ? 2.5 : 1.5);
          }
        } else {
          ctx.fillStyle = pal.hillFar;
          ctx.beginPath();
          ctx.moveTo(0, 400);
          ctx.quadraticCurveTo(170, 270, 360, 370);
          ctx.quadraticCurveTo(560, 250, 760, 385);
          ctx.lineTo(760, 440);
          ctx.lineTo(0, 440);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = pal.hillNear;
          ctx.beginPath();
          ctx.moveTo(0, 400);
          ctx.quadraticCurveTo(220, 325, 450, 390);
          ctx.quadraticCurveTo(640, 315, 760, 400);
          ctx.lineTo(760, 440);
          ctx.lineTo(0, 440);
          ctx.closePath();
          ctx.fill();
        }

        // Coordinate grid overlay (Chapter 1 learning aid)
        if (cfg.showGrid) {
          ctx.strokeStyle = pal.gridLine;
          ctx.lineWidth = 1;
          ctx.font = '10px "JetBrains Mono", monospace';
          ctx.fillStyle = pal.gridText;
          for (let gx = 0; gx < CANVAS_W; gx += 80) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, CANVAS_H);
            ctx.stroke();
            if (gx > 0) ctx.fillText(`x:${gx}`, gx + 4, 14);
          }
          for (let gy = 0; gy < CANVAS_H; gy += 80) {
            ctx.beginPath();
            ctx.moveTo(0, gy);
            ctx.lineTo(CANVAS_W, gy);
            ctx.stroke();
            if (gy > 0) ctx.fillText(`y:${gy}`, 6, gy - 4);
          }
        }

        // Platforms
        for (const plat of platforms) {
          ctx.fillStyle = pal.platformBody;
          ctx.fillRect(plat.x, plat.y, plat.w, plat.h);
          ctx.fillStyle = pal.platformTop;
          ctx.fillRect(plat.x, plat.y, plat.w, 5);
          if (cfg.showHitboxes) {
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
          }
        }

        // Coins
        for (const coin of w.coins) {
          if (coin.collected) continue;
          const bob = Math.sin(w.elapsed * 4 + coin.phase) * 3.5;
          const cy = coin.y + bob;
          ctx.fillStyle = pal.coinFill;
          ctx.beginPath();
          ctx.arc(coin.x, cy, coin.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = pal.coinRim;
          ctx.stroke();
          ctx.fillStyle = '#fef3c7';
          ctx.fillRect(coin.x - 2, cy - 5, 4, 10);

          if (cfg.showHitboxes) {
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(coin.x - coin.r, cy - coin.r, coin.r * 2, coin.r * 2);
          }
        }

        // Hazards (spiky bots/traps)
        for (const h of w.hazards) {
          ctx.fillStyle = pal.hazardFill;
          ctx.beginPath();
          ctx.moveTo(h.x, h.y + h.h);
          ctx.lineTo(h.x + h.w / 2, h.y);
          ctx.lineTo(h.x + h.w, h.y + h.h);
          ctx.closePath();
          ctx.fill();

          // Eyes on hazard for clarity
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(h.x + 7, h.y + 14, 3, 4);
          ctx.fillRect(h.x + 14, h.y + 14, 3, 4);

          if (cfg.showHitboxes) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(h.x, h.y, h.w, h.h);
          }
        }

        // Hero Character
        const blinkSkip = p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 1;
        if (!blinkSkip) {
          ctx.save();
          const cx = p.x + p.w / 2;
          const by = p.y + p.h;
          ctx.translate(cx, by);
          ctx.scale(p.scaleX, p.scaleY);

          const bodyX = -p.w / 2;
          const bodyY = -p.h;

          if (cfg.hero === 'bot') {
            // Antenna
            ctx.fillStyle = '#64748b';
            ctx.fillRect(-2, bodyY - 6, 4, 6);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(0, bodyY - 8, 3.5, 0, Math.PI * 2);
            ctx.fill();
            // Body
            ctx.fillStyle = '#2563eb';
            ctx.fillRect(bodyX, bodyY, p.w, p.h);
            // Visor
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(bodyX + 4, bodyY + 7, p.w - 8, 10);
            ctx.fillStyle = '#38bdf8';
            const eyeOffset = p.facing > 0 ? 4 : -2;
            ctx.fillRect(-5 + eyeOffset, bodyY + 10, 4, 4);
            ctx.fillRect(3 + eyeOffset, bodyY + 10, 4, 4);
          } else if (cfg.hero === 'knight') {
            // Plume
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(-5, bodyY - 6, 10, 6);
            // Armor
            ctx.fillStyle = '#475569';
            ctx.fillRect(bodyX, bodyY, p.w, p.h);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(bodyX + 3, bodyY + 3, p.w - 6, 14);
            // Visor slit
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(bodyX + (p.facing > 0 ? 10 : 4), bodyY + 9, 16, 4);
          } else {
            // Fox ears
            ctx.fillStyle = '#ea580c';
            ctx.beginPath();
            ctx.moveTo(bodyX + 2, bodyY);
            ctx.lineTo(bodyX + 7, bodyY - 8);
            ctx.lineTo(bodyX + 12, bodyY);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(bodyX + p.w - 12, bodyY);
            ctx.lineTo(bodyX + p.w - 7, bodyY - 8);
            ctx.lineTo(bodyX + p.w - 2, bodyY);
            ctx.fill();
            // Body
            ctx.fillStyle = '#ea580c';
            ctx.fillRect(bodyX, bodyY, p.w, p.h);
            // Belly patch
            ctx.fillStyle = '#ffedd5';
            ctx.fillRect(bodyX + 6, bodyY + 16, p.w - 12, 14);
            // Eyes
            ctx.fillStyle = '#0f172a';
            const shift = p.facing > 0 ? 3 : -3;
            ctx.fillRect(-5 + shift, bodyY + 9, 4, 4);
            ctx.fillRect(3 + shift, bodyY + 9, 4, 4);
          }
          ctx.restore();
        }

        // Player hitbox & velocity vector overlays
        if (cfg.showHitboxes) {
          ctx.strokeStyle = p.colliding ? '#dc2626' : '#10b981';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x, p.y, p.w, p.h);
        }

        if (cfg.showVelocity) {
          const startX = p.x + p.w / 2;
          const startY = p.y + p.h / 2;
          const endX = startX + p.vx * 0.16;
          const endY = startY + p.vy * 0.12;
          ctx.strokeStyle = '#7c3aed';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(startX, startY);
          ctx.lineTo(endX, endY);
          ctx.stroke();
          ctx.fillStyle = '#7c3aed';
          ctx.beginPath();
          ctx.arc(endX, endY, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Particles
        for (const pt of w.particles) {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        }
        ctx.globalAlpha = 1;

        ctx.restore();
      }

      if (now - w.lastTelemetryPush > 75) {
        w.lastTelemetryPush = now;
        onTelemetry({
          fps: Math.round(w.fpsSmooth),
          deltaTimeMs: Number((rawDt * 1000).toFixed(1)),
          playerX: Math.round(p.x),
          playerY: Math.round(p.y),
          velocityX: Math.round(p.vx),
          velocityY: Math.round(p.vy),
          grounded: p.grounded,
          score: p.score,
          coinsCollected: p.coinsCollected,
          lives: Math.max(0, p.lives),
          colliding: p.colliding,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onGameStateChange, onTelemetry]);

  const setHoldInput = (key: 'left' | 'right' | 'jump', pressed: boolean) => {
    if (key === 'jump' && pressed && !inputRef.current.jump) {
      inputRef.current.jumpQueued = true;
    }
    inputRef.current[key] = pressed;
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Unobtrusive Top HUD Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-4 text-sm">
          <span className="font-display font-semibold text-slate-900 truncate max-w-[180px]">
            {config.gameTitle || 'Untitled Game'}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-xs text-slate-600 tabular-nums">
            Coins {worldRef.current.player.coinsCollected}/{config.coinTarget}
          </span>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <span className="font-mono text-xs text-slate-600 tabular-nums">
            Lives {Math.max(0, worldRef.current.player.lives)}/{config.startingLives}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAudio}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            aria-label={config.enableAudio ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {config.enableAudio ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{config.enableAudio ? 'Sound On' : 'Muted'}</span>
          </button>

          {gameState === 'PLAYING' ? (
            <button
              type="button"
              onClick={() => onGameStateChange('PAUSED')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                gameState === 'PAUSED' ? onGameStateChange('PLAYING') : handleRestart()
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{gameState === 'PAUSED' ? 'Resume' : 'Play'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>
        </div>
      </div>

      {/* Main Playable Canvas Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="block w-full h-auto aspect-[760/440]"
        />

        {/* Game State Machine Overlays */}
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/75 px-6 text-center backdrop-blur-[2px]">
            <p className="text-xs font-medium text-blue-300 tracking-wide">
              Interactive 2D Sandbox
            </p>
            <h3 className="mt-2 font-display text-3xl font-bold text-white">
              {config.gameTitle || 'Coin Dash'}
            </h3>
            <p className="mt-2 max-w-md text-sm text-slate-200">
              Use Arrow Keys or WASD to move and Space to jump. Adjust any rule on the right while you play.
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="w-4 h-4" />
              <span>Start Game</span>
            </button>
          </div>
        )}

        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/70 px-6 text-center backdrop-blur-[2px]">
            <h3 className="font-display text-2xl font-bold text-white">Game Paused</h3>
            <p className="mt-1 text-sm text-slate-200">
              Tweak sliders on the right, then resume right where you left off.
            </p>
            <button
              type="button"
              onClick={() => onGameStateChange('PLAYING')}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>Resume</span>
            </button>
          </div>
        )}

        {(gameState === 'ROUND_SUMMARY' || gameState === 'GAME_OVER') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 px-6 text-center backdrop-blur-[2px]">
            <p
              className={`text-xs font-semibold tracking-wide ${
                gameState === 'ROUND_SUMMARY' ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {gameState === 'ROUND_SUMMARY' ? 'Win Condition Reached' : 'Out of Lives'}
            </p>
            <h3 className="mt-1.5 font-display text-3xl font-bold text-white">
              {gameState === 'ROUND_SUMMARY' ? 'Level Complete' : 'Game Over'}
            </h3>
            <p className="mt-2 text-sm text-slate-200 font-mono tabular-nums">
              Coins: {worldRef.current.player.coinsCollected}/{config.coinTarget} · Score:{' '}
              {worldRef.current.player.score}
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
          </div>
        )}
      </div>

      {/* On-Screen Controls + Live Engine Readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => setHoldInput('left', true)}
            onPointerUp={() => setHoldInput('left', false)}
            onPointerLeave={() => setHoldInput('left', false)}
            className="inline-flex items-center justify-center h-10 w-11 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-blue-50 active:border-blue-300 select-none"
            aria-label="Move Left"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => setHoldInput('right', true)}
            onPointerUp={() => setHoldInput('right', false)}
            onPointerLeave={() => setHoldInput('right', false)}
            className="inline-flex items-center justify-center h-10 w-11 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-blue-50 active:border-blue-300 select-none"
            aria-label="Move Right"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => setHoldInput('jump', true)}
            onPointerUp={() => setHoldInput('jump', false)}
            onPointerLeave={() => setHoldInput('jump', false)}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 active:bg-blue-50 active:border-blue-300 select-none whitespace-nowrap"
          >
            <ArrowUp className="w-4 h-4" />
            <span>Jump (Space)</span>
          </button>
        </div>

        <span className="text-xs text-slate-500">
          Keyboard: Arrow Keys / WASD + Space · Press R to reset
        </span>
      </div>
    </div>
  );
};
