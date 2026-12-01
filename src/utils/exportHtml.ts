import { GameConfig } from '../types/game';

export function buildStandaloneGameHtml(config: GameConfig): string {
  const safeTitle = config.gameTitle.replace(/[<>&"']/g, '');
  const serializedConfig = JSON.stringify(config);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle || 'My PlayForge Game'}</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #0f172a; color: #f8fafc; padding: 16px; }
    .wrap { max-width: 800px; width: 100%; }
    .hud { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; font-weight: 600; font-size: 14px; }
    canvas { width: 100%; height: auto; display: block; border-radius: 12px; border: 2px solid #334155; background: #1e293b; }
    .hint { margin-top: 10px; font-size: 13px; color: #94a3b8; display: flex; justify-content: space-between; }
    button { background: #2563eb; color: #fff; border: 0; padding: 8px 14px; border-radius: 8px; cursor: pointer; font-weight: 600; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hud">
      <span>${safeTitle || 'My Game'}</span>
      <span id="stats">Coins: 0/${config.coinTarget} · Lives: ${config.startingLives}</span>
      <button id="restartBtn">Restart</button>
    </div>
    <canvas id="game" width="760" height="440"></canvas>
    <div class="hint">
      <span>Controls: Arrow Keys / WASD to move, Space to jump</span>
      <span>Built in PlayForge Studio</span>
    </div>
  </div>
  <script>
    const CFG = ${serializedConfig};
    const canvas = document.getElementById('game');
    const ctx = canvas.getContext('2d');
    const statsEl = document.getElementById('stats');
    const W = 760, H = 440;
    const keys = {};
    window.addEventListener('keydown', (e) => { keys[e.code] = true; if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault(); });
    window.addEventListener('keyup', (e) => { keys[e.code] = false; });

    const palettes = {
      meadow: { bg: '#e0f2fe', plat: '#15803d', platTop: '#22c55e', hero: '#2563eb' },
      dungeon: { bg: '#1e1b2e', plat: '#475569', platTop: '#94a3b8', hero: '#f59e0b' },
      orbit: { bg: '#090d16', plat: '#1d4ed8', platTop: '#38bdf8', hero: '#10b981' }
    };
    const pal = palettes[CFG.theme] || palettes.meadow;

    const layouts = {
      staircase: [
        { x: 0, y: 400, w: 760, h: 40 },
        { x: 110, y: 315, w: 150, h: 18 },
        { x: 310, y: 245, w: 160, h: 18 },
        { x: 520, y: 175, w: 160, h: 18 },
        { x: 120, y: 145, w: 130, h: 18 }
      ],
      bridge: [
        { x: 0, y: 400, w: 220, h: 40 },
        { x: 270, y: 340, w: 220, h: 18 },
        { x: 540, y: 400, w: 220, h: 40 },
        { x: 140, y: 220, w: 140, h: 18 },
        { x: 480, y: 220, w: 140, h: 18 }
      ],
      arena: [
        { x: 0, y: 400, w: 760, h: 40 },
        { x: 70, y: 290, w: 170, h: 18 },
        { x: 520, y: 290, w: 170, h: 18 },
        { x: 280, y: 200, w: 200, h: 18 }
      ]
    };

    let player, coins, hazards, status;
    function reset() {
      player = { x: 48, y: 340, w: 30, h: 34, vx: 0, vy: 0, grounded: false, lives: CFG.startingLives, coins: 0, invuln: 0 };
      const spots = [[175,275],[380,205],[590,135],[180,105],[640,355],[400,355],[360,155],[130,245]];
      coins = spots.slice(0, CFG.coinTarget).map(([x,y]) => ({ x, y, r: 11, got: false }));
      hazards = [];
      for (let i = 0; i < CFG.hazardCount; i++) {
        const minX = 150 + i * 130;
        hazards.push({ x: minX, y: 374, w: 26, h: 26, min: Math.max(80, minX - 60), max: Math.min(720, minX + 90), dir: i % 2 ? -1 : 1 });
      }
      status = 'PLAYING';
    }
    reset();
    document.getElementById('restartBtn').onclick = reset;

    let last = performance.now();
    function loop(now) {
      const dt = Math.min((now - last) / 1000, 0.05) * CFG.timeScale;
      last = now;
      if (status === 'PLAYING') {
        const left = keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0;
        const right = keys['ArrowRight'] || keys['KeyD'] ? 1 : 0;
        player.vx = (right - left) * CFG.moveSpeed;
        if ((keys['Space'] || keys['ArrowUp'] || keys['KeyW']) && player.grounded) {
          player.vy = -CFG.jumpForce;
          player.grounded = false;
        }
        player.vy += CFG.gravity * dt;
        player.x = Math.max(0, Math.min(W - player.w, player.x + player.vx * dt));
        player.y += player.vy * dt;
        player.grounded = false;
        for (const p of (layouts[CFG.layout] || layouts.staircase)) {
          if (player.x < p.x + p.w && player.x + player.w > p.x && player.y < p.y + p.h && player.y + player.h > p.y && player.vy >= 0) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.grounded = true;
          }
        }
        if (player.y > H + 40) { player.lives--; player.x = 48; player.y = 320; player.vy = 0; }
        if (player.invuln > 0) player.invuln -= dt;
        for (const c of coins) {
          if (!c.got && Math.hypot(player.x + player.w/2 - c.x, player.y + player.h/2 - c.y) < 26) {
            c.got = true; player.coins++;
          }
        }
        for (const h of hazards) {
          h.x += h.dir * CFG.hazardSpeed * dt;
          if (h.x < h.min) { h.x = h.min; h.dir = 1; }
          if (h.x + h.w > h.max) { h.x = h.max - h.w; h.dir = -1; }
          if (player.invuln <= 0 && player.x < h.x + h.w && player.x + player.w > h.x && player.y < h.y + h.h && player.y + player.h > h.y) {
            player.lives--; player.invuln = 1.1; player.vy = -260;
          }
        }
        if (player.coins >= CFG.coinTarget) status = 'WIN';
        if (player.lives <= 0) status = 'LOSE';
        statsEl.textContent = 'Coins: ' + player.coins + '/' + CFG.coinTarget + ' · Lives: ' + Math.max(0, player.lives);
      }

      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, W, H);
      for (const p of (layouts[CFG.layout] || layouts.staircase)) {
        ctx.fillStyle = pal.plat; ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = pal.platTop; ctx.fillRect(p.x, p.y, p.w, 5);
      }
      for (const c of coins) {
        if (c.got) continue;
        ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ef4444';
      for (const h of hazards) {
        ctx.beginPath(); ctx.moveTo(h.x, h.y + h.h); ctx.lineTo(h.x + h.w/2, h.y); ctx.lineTo(h.x + h.w, h.y + h.h); ctx.closePath(); ctx.fill();
      }
      if (!(player.invuln > 0 && Math.floor(player.invuln * 12) % 2)) {
        ctx.fillStyle = pal.hero; ctx.fillRect(player.x, player.y, player.w, player.h);
      }
      if (status !== 'PLAYING') {
        ctx.fillStyle = 'rgba(15,23,42,0.78)'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 34px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(status === 'WIN' ? 'You Win!' : 'Game Over', W/2, H/2);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  </script>
</body>
</html>`;
}
