import { ChapterId, GameConfig } from '../types/game';

export interface ChapterDefinition {
  id: ChapterId;
  indexLabel: string;
  shortTitle: string;
  title: string;
  summary: string;
  conceptNote: string;
  formula: string;
  buildCode: (config: GameConfig) => string;
}

export const CHAPTERS: ChapterDefinition[] = [
  {
    id: 'loop',
    indexLabel: '01',
    shortTitle: 'Game Loop',
    title: '01. The Game Loop & World',
    summary:
      'Every video game is an infinite loop running roughly 60 times per second: read input, update positions using elapsed time (dt), and redraw the screen.',
    conceptNote:
      'Multiplying movement by delta time (dt) ensures your game runs at the exact same speed on a 60Hz laptop and a 144Hz monitor.',
    formula: 'frame() -> readInput() -> update(dt * timeScale) -> draw()',
    buildCode: (cfg) => `const TIME_SCALE = ${cfg.timeScale.toFixed(2)};
const THEME = "${cfg.theme}";
const SHOW_GRID = ${cfg.showGrid};

let lastTime = performance.now();

function gameLoop(now) {
  // Seconds elapsed since the previous frame
  const rawDt = Math.min((now - lastTime) / 1000, 0.05);
  const dt = rawDt * TIME_SCALE;
  lastTime = now;

  updateWorld(dt);
  renderScene(ctx, THEME, SHOW_GRID);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);`,
  },
  {
    id: 'physics',
    indexLabel: '02',
    shortTitle: 'Movement',
    title: '02. Player & Physics',
    summary:
      'Characters do not teleport—they store position (x, y) and velocity (vx, vy). Gravity pulls vy downward every frame until you trigger a jump impulse.',
    conceptNote:
      'Lower gravity and higher jump force feel floaty like the moon; high gravity feels snappy like Celeste or Super Mario.',
    formula: 'vy += gravity * dt;  x += vx * dt;  y += vy * dt;',
    buildCode: (cfg) => `const MOVE_SPEED = ${cfg.moveSpeed};   // px per second
const GRAVITY = ${cfg.gravity};     // downward pull (px/s²)
const JUMP_FORCE = ${cfg.jumpForce};   // upward impulse (px/s)
const HERO_SPRITE = "${cfg.hero}";

function updatePlayer(player, input, dt) {
  player.vx = (input.right - input.left) * MOVE_SPEED;

  if (input.jump && player.grounded) {
    player.vy = -JUMP_FORCE;
    player.grounded = false;
  }

  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
}`,
  },
  {
    id: 'collisions',
    indexLabel: '03',
    shortTitle: 'Collisions',
    title: '03. Platforms & Hitboxes',
    summary:
      'Games check overlap using invisible rectangles called hitboxes (AABB). When your hero box overlaps a floor box, we snap them on top and stop falling.',
    conceptNote:
      'Turn on "Show Hitboxes" to see the exact bounding boxes the math checks every frame—green for safe, red on hazard overlap.',
    formula: 'overlap = a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y',
    buildCode: (cfg) => `const LAYOUT = "${cfg.layout}";
const HAZARD_COUNT = ${cfg.hazardCount};
const SHOW_HITBOXES = ${cfg.showHitboxes};

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

for (const platform of levelPlatforms) {
  if (rectsOverlap(player, platform) && player.vy >= 0) {
    player.y = platform.y - player.h;
    player.vy = 0;
    player.grounded = true;
  }
}`,
  },
  {
    id: 'rules',
    indexLabel: '04',
    shortTitle: 'Rules & Win',
    title: '04. Goals, Score & State',
    summary:
      'Physics alone is a toy—rules turn a toy into a game. State machines track whether you are on the Title Menu, Playing, Paused, Won, or Game Over.',
    conceptNote:
      'Clear win conditions (collect all coins) and lose conditions (lose all lives) give players immediate purpose and tension.',
    formula: 'if (coins >= target) state = "ROUND_SUMMARY"; else if (lives <= 0) state = "GAME_OVER";',
    buildCode: (cfg) => `const COIN_TARGET = ${cfg.coinTarget};
const STARTING_LIVES = ${cfg.startingLives};
const HAZARD_SPEED = ${cfg.hazardSpeed};

function checkGameRules(state, player) {
  if (player.coinsCollected >= COIN_TARGET) {
    return "ROUND_SUMMARY"; // Victory!
  }
  if (player.lives <= 0) {
    return "GAME_OVER";     // Try again
  }
  return state;             // Continue PLAYING
}`,
  },
  {
    id: 'juice',
    indexLabel: '05',
    shortTitle: 'Game Juice',
    title: '05. Juice, Particles & Audio',
    summary:
      'Two games with identical rules can feel completely different. Screen shake, particle bursts, squash-and-stretch, and crisp sound effects bring feedback to life.',
    conceptNote:
      'Try turning all four polish toggles off, playing for 10 seconds, then turning them back on to feel how much "juice" matters.',
    formula: 'onImpact -> spawnParticles(14) + triggerShake(6px) + playSynthTone()',
    buildCode: (cfg) => `const ENABLE_SHAKE = ${cfg.enableShake};
const ENABLE_PARTICLES = ${cfg.enableParticles};
const ENABLE_SQUASH = ${cfg.enableSquash};
const ENABLE_AUDIO = ${cfg.enableAudio};

function onCollectCoin(coin) {
  if (ENABLE_PARTICLES) spawnSparkles(coin.x, coin.y, 12);
  if (ENABLE_SQUASH) player.scaleY = 1.24;
  if (ENABLE_AUDIO) synth.playChime(660, 990);
}

function onHitHazard() {
  if (ENABLE_SHAKE) camera.shake = 9;
  if (ENABLE_AUDIO) synth.playImpact();
}`,
  },
];
