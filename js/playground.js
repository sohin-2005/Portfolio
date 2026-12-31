/* ============================================================
   playground.js — seven fully functional experiments & games
   Each app is { title, mount(stage) -> cleanupFn }.
   Apps are mounted lazily into the modal and torn down on close
   (animation frames cancelled, camera tracks stopped).
   ============================================================ */

(function () {
  const modal = document.getElementById('pgModal');
  const stage = document.getElementById('pgStage');
  const titleEl = document.getElementById('pgTitle');
  const closeBtn = document.getElementById('pgClose');
  if (!modal) return;

  let cleanup = null;
  let currentApp = null;

  /* ---------- helpers ---------- */
  function fitCanvas(canvas) {
    const r = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, r.width * dpr);
    canvas.height = Math.max(1, r.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w: r.width, h: r.height, ctx: ctx };
  }

  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  function inkRGB() {
    return (getComputedStyle(document.documentElement).getPropertyValue('--ink-rgb') || '17, 17, 17').trim();
  }

  function isTypingTarget(e) {
    const t = e && e.target;
    if (!t) return false;
    const tag = (t.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
  }

  /* ---------- Player names & per-game high-score leaderboards ---------- */
  const PLAYER_KEY = 'sohin-pg-player';
  const BOARDS_KEY = 'sohin-pg-boards-v1';
  const GAME_META = {
    flappy:  { legacyKey: 'sohin-flappy-best',  unit: 'pts',   lower: false },
    snake:   { legacyKey: 'sohin-snake-best',   unit: 'pts',   lower: false },
    breaker: { legacyKey: 'sohin-breaker-best', unit: 'pts',   lower: false },
    stack:   { legacyKey: 'sohin-stack-best',   unit: 'fl',    lower: false },
    runner:  { legacyKey: 'sohin-runner-best',  unit: 'pts',   lower: false },
    pairs:   { legacyKey: 'sohin-pairs-best',   unit: 'moves', lower: true  },
  };

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function cleanPlayerName(raw) {
    const s = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    return s || 'Guest';
  }

  function getStoredPlayerRaw() {
    try { return localStorage.getItem(PLAYER_KEY) || ''; } catch (e) { return ''; }
  }

  function getPlayerName() {
    return cleanPlayerName(getStoredPlayerRaw());
  }

  function setPlayerName(raw) {
    const v = String(raw || '').replace(/\s+/g, ' ').slice(0, 20);
    try { localStorage.setItem(PLAYER_KEY, v.trim()); } catch (e) { /* private mode */ }
    return cleanPlayerName(v);
  }

  function loadBoards() {
    let data = null;
    try {
      const raw = localStorage.getItem(BOARDS_KEY);
      if (raw) data = JSON.parse(raw);
    } catch (e) { /* ignore */ }
    if (!data || typeof data !== 'object') {
      data = {};
      const cfg = window.__ACTIVE_SITE_CONFIG || window.__SITE_CONFIG || {};
      const ownerLabel = cleanPlayerName((cfg.wordmark || cfg.name || 'Sohin').split(/\s+/)[0]);
      Object.keys(GAME_META).forEach((gid) => {
        const meta = GAME_META[gid];
        data[gid] = {};
        try {
          const old = parseInt(localStorage.getItem(meta.legacyKey) || '0', 10) || 0;
          if (old > 0) data[gid][ownerLabel] = old;
        } catch (e) { /* ignore */ }
      });
      saveBoards(data);
    }
    return data;
  }

  function saveBoards(data) {
    try { localStorage.setItem(BOARDS_KEY, JSON.stringify(data)); } catch (e) { /* private mode */ }
  }

  function getBoardEntries(gameId) {
    const meta = GAME_META[gameId] || { lower: false };
    const boards = loadBoards();
    const map = boards[gameId] || {};
    const entries = Object.keys(map)
      .map((name) => ({ name: name, score: Number(map[name]) || 0 }))
      .filter((item) => item.score > 0);
    entries.sort((a, b) => meta.lower ? a.score - b.score : b.score - a.score);
    return entries;
  }

  function getPlayerBest(gameId, player) {
    const who = cleanPlayerName(player || getPlayerName());
    const boards = loadBoards();
    const map = boards[gameId] || {};
    return Number(map[who]) || 0;
  }

  function recordScore(gameId, rawScore) {
    const meta = GAME_META[gameId];
    if (!meta) return { isNewBest: false, best: 0 };
    const score = Math.floor(Number(rawScore) || 0);
    const player = getPlayerName();
    const boards = loadBoards();
    if (!boards[gameId]) boards[gameId] = {};
    const prev = Number(boards[gameId][player]) || 0;
    let isNewBest = false;
    if (score > 0) {
      if (!prev || (meta.lower ? score < prev : score > prev)) {
        boards[gameId][player] = score;
        saveBoards(boards);
        isNewBest = true;
      }
      // keep legacy single-best key in sync with overall best
      const entries = getBoardEntries(gameId);
      if (entries.length) {
        try { localStorage.setItem(meta.legacyKey, String(entries[0].score)); } catch (e) { /* ignore */ }
      }
    }
    return { isNewBest: isNewBest, best: Number(boards[gameId][player]) || 0, player: player };
  }

  function mountLeaderboard(rail, gameId, onPlayerChange) {
    if (!rail) return { refresh: function () {}, getPlayer: getPlayerName, getBest: function () { return 0; } };
    const meta = GAME_META[gameId] || { unit: 'pts', lower: false };
    const id = 'pgPlayer_' + gameId;

    const playerBox = el(
      '<div class="pg-player">' +
        '<label for="' + id + '">Player Name <span>saved</span></label>' +
        '<input id="' + id + '" type="text" maxlength="20" placeholder="Enter your name" autocomplete="off" spellcheck="false">' +
      '</div>'
    );
    const boardBox = el(
      '<div class="pg-board">' +
        '<div class="pg-board-head">Leaderboard <span class="pg-board-sub"></span></div>' +
        '<ol class="pg-board-list"></ol>' +
      '</div>'
    );

    const anchor = rail.querySelector('.pg-btn-row');
    if (anchor) rail.insertBefore(playerBox, anchor);
    else rail.appendChild(playerBox);
    rail.appendChild(boardBox);

    const input = playerBox.querySelector('input');
    const subEl = boardBox.querySelector('.pg-board-sub');
    const listEl = boardBox.querySelector('.pg-board-list');
    input.value = getStoredPlayerRaw();

    function refresh() {
      const me = getPlayerName().toLowerCase();
      const entries = getBoardEntries(gameId).slice(0, 8);
      subEl.textContent = entries.length ? entries.length + (entries.length === 1 ? ' player' : ' players') : meta.lower ? 'fewest moves' : 'high score';
      if (!entries.length) {
        listEl.innerHTML = '<li class="pg-board-empty">No scores yet — play a round</li>';
        return;
      }
      listEl.innerHTML = entries.map((e, i) => {
        const isMe = e.name.toLowerCase() === me;
        const rank = String(i + 1).padStart(2, '0');
        return (
          '<li class="pg-board-row' + (isMe ? ' is-me' : '') + '">' +
            '<span class="pg-board-rank">' + rank + '</span>' +
            '<span class="pg-board-name">' + escHtml(e.name) + '</span>' +
            '<span class="pg-board-score">' + e.score + ' ' + meta.unit + '</span>' +
          '</li>'
        );
      }).join('');
    }

    input.addEventListener('input', () => {
      setPlayerName(input.value);
      refresh();
      if (onPlayerChange) onPlayerChange(getPlayerName(), getPlayerBest(gameId));
    });
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') input.blur();
    });

    refresh();
    return {
      refresh: refresh,
      getPlayer: getPlayerName,
      getBest: function () { return getPlayerBest(gameId); },
      submit: function (score) {
        const res = recordScore(gameId, score);
        refresh();
        return res;
      },
    };
  }

  /* ============================================================
     1. PAPER BIRD — Flappy Bird in ink
     ============================================================ */
  function mountFlappy(stage) {
    stage.innerHTML =
      '<div class="pg-app">' +
      '  <div class="pg-view"><canvas></canvas></div>' +
      '  <div class="pg-rail">' +
      '    <h4>Paper Bird</h4>' +
      '    <p class="pg-note"><strong>Space</strong>, <strong>↑</strong> or <strong>tap</strong> to flap through the gaps. Stay airborne and beat your best.</p>' +
      '    <div class="pg-btn-row"><button class="pg-btn" id="fbStart">Start</button></div>' +
      '    <div class="pg-stat" id="fbStat">—</div>' +
      '  </div>' +
      '</div>';

    const canvas = stage.querySelector('canvas');
    let { w, h, ctx } = fitCanvas(canvas);
    let raf = 0, last = 0, bobT = 0;
    const lb = mountLeaderboard(stage.querySelector('.pg-rail'), 'flappy', (p, b) => { best = b; });
    let best = lb.getBest();
    let newBest = false;

    const G = {
      state: 'ready', // ready | play | over
      y: h * 0.48,
      vy: 0,
      pipes: [],
      spawnIn: 0.9,
      score: 0,
      speed: 220,
      trail: [],
    };
    const BR = 11;
    function birdX() { return Math.max(88, Math.min(w * 0.28, 220)); }
    function gapSize() { return Math.max(122, 164 - G.score * 2); }

    function reset() {
      G.y = h * 0.46;
      G.vy = 0;
      G.pipes = [];
      G.spawnIn = 0.25;
      G.score = 0;
      G.speed = 220;
      G.trail = [];
    }
    function start() {
      reset();
      newBest = false;
      G.state = 'play';
      G.vy = -345;
      stage.querySelector('#fbStart').textContent = 'Restart';
    }
    function flap() {
      if (G.state === 'ready' || G.state === 'over') { start(); return; }
      G.vy = -360;
    }

    function die() {
      if (G.state === 'over') return;
      G.state = 'over';
      const r = lb.submit(G.score);
      best = r.best;
      newBest = r.isNewBest;
    }

    function spawnPipe() {
      const gap = gapSize();
      const margin = 56;
      const topH = margin + Math.random() * Math.max(40, h - gap - margin * 2 - 24);
      G.pipes.push({ x: w + 24, w: 54, top: topH, gap: gap, scored: false });
    }

    stage.querySelector('#fbStart').addEventListener('click', start);
    canvas.addEventListener('pointerdown', flap);
    function onKey(e) {
      if (isTypingTarget(e)) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); flap(); }
    }
    document.addEventListener('keydown', onKey);
    function onResize() {
      const f = fitCanvas(canvas);
      w = f.w; h = f.h; ctx = f.ctx;
      if (G.state === 'ready') G.y = h * 0.46;
    }
    window.addEventListener('resize', onResize);

    function step(dt) {
      G.speed = Math.min(340, 220 + G.score * 4.5);
      G.vy = Math.min(640, G.vy + 1140 * dt);
      G.y += G.vy * dt;

      G.trail.push({ x: birdX() - 10, y: G.y, life: 0.35 });
      for (const p of G.trail) { p.x -= G.speed * dt * 0.9; p.life -= dt; }
      G.trail = G.trail.filter((p) => p.life > 0);

      G.spawnIn -= dt;
      if (G.spawnIn <= 0) {
        spawnPipe();
        G.spawnIn = Math.max(1.18, 1.72 - G.score * 0.015);
      }

      const bx = birdX();
      const hr = BR - 2;
      for (const p of G.pipes) {
        p.x -= G.speed * dt;
        if (!p.scored && p.x + p.w < bx - BR) {
          p.scored = true;
          G.score++;
        }
        const inX = bx + hr > p.x && bx - hr < p.x + p.w;
        if (inX && (G.y - hr < p.top || G.y + hr > p.top + p.gap)) {
          die();
        }
      }
      G.pipes = G.pipes.filter((p) => p.x + p.w > -40);

      if (G.y + hr > h - 18 || G.y - hr < 0) die();
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const ink = inkRGB();
      const bx = birdX();
      const by = G.state === 'ready' ? h * 0.46 + Math.sin(bobT * 3.5) * 9 : G.y;

      // subtle ground line
      ctx.strokeStyle = 'rgba(' + ink + ',0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, h - 18);
      ctx.lineTo(w, h - 18);
      ctx.stroke();

      // pipes (clean outlined ink columns with caps)
      for (const p of G.pipes) {
        const botY = p.top + p.gap;
        const botH = Math.max(0, h - 18 - botY);
        ctx.fillStyle = 'rgba(' + ink + ',0.06)';
        ctx.strokeStyle = 'rgba(' + ink + ',0.85)';
        ctx.lineWidth = 1.6;
        // top column
        ctx.fillRect(p.x, -2, p.w, p.top + 2);
        ctx.strokeRect(p.x, -2, p.w, p.top + 2);
        ctx.fillStyle = 'rgba(' + ink + ',0.9)';
        ctx.fillRect(p.x - 4, p.top - 10, p.w + 8, 10);
        // bottom column
        ctx.fillStyle = 'rgba(' + ink + ',0.06)';
        ctx.fillRect(p.x, botY, p.w, botH);
        ctx.strokeRect(p.x, botY, p.w, botH);
        ctx.fillStyle = 'rgba(' + ink + ',0.9)';
        ctx.fillRect(p.x - 4, botY, p.w + 8, 10);
      }

      // trailing dots
      for (const pt of G.trail) {
        const a = Math.max(0, pt.life / 0.35) * 0.45;
        ctx.fillStyle = 'rgba(' + ink + ',' + a.toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.8 + (pt.life / 0.35) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // bird (paper arrow glyph tilting with velocity)
      const angle = G.state === 'ready' ? Math.sin(bobT * 3.5) * 0.12 : Math.max(-0.55, Math.min(0.85, G.vy / 480));
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(angle);
      ctx.fillStyle = 'rgba(' + ink + ',1)';
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-11, -9);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-11, 9);
      ctx.closePath();
      ctx.fill();
      // tiny eye dot carved in background color
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg') || '#fff';
      ctx.beginPath();
      ctx.arc(4, -2, 1.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // score HUD
      ctx.textAlign = 'right';
      ctx.font = '700 12px Manrope, sans-serif';
      ctx.fillStyle = 'rgba(' + ink + ',0.6)';
      ctx.fillText(G.score + '  ·  best ' + Math.max(best, G.score), w - 20, 30);
      ctx.textAlign = 'left';

      if (G.state !== 'play') {
        ctx.textAlign = 'center';
        ctx.font = 'italic 500 30px "Playfair Display", serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.95)';
        ctx.fillText(G.state === 'ready' ? 'tap or press space to fly' : 'score — ' + G.score, w / 2, h / 2 - 12);
        ctx.font = '700 11px Manrope, sans-serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.55)';
        ctx.fillText(G.state === 'ready' ? 'thread the ink gates' : (newBest ? 'new personal best! · tap to fly again' : 'tap to fly again'), w / 2, h / 2 + 16);
        ctx.textAlign = 'left';
      }

      stage.querySelector('#fbStat').textContent = lb.getPlayer() + ' · score ' + G.score + ' · best ' + best;
    }

    function loop(now) {
      const dt = Math.min((now - last) / 1000 || 0, 0.033);
      last = now;
      bobT += dt;
      if (G.state === 'play') step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return function () {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }

  /* ============================================================
     2. INK SNAKE — classic grid snake with queued turns & swipe
     ============================================================ */
  function mountSnake(stage) {
    stage.innerHTML =
      '<div class="pg-app">' +
      '  <div class="pg-view"><canvas></canvas></div>' +
      '  <div class="pg-rail">' +
      '    <h4>Ink Snake</h4>' +
      '    <p class="pg-note"><strong>Arrow keys</strong>, <strong>WASD</strong> or <strong>swipe</strong> to steer. Collect the diamonds without hitting the walls or yourself.</p>' +
      '    <div class="pg-btn-row"><button class="pg-btn" id="snStart">Start</button></div>' +
      '    <div class="pg-stat" id="snStat">—</div>' +
      '  </div>' +
      '</div>';

    const canvas = stage.querySelector('canvas');
    let { w, h, ctx } = fitCanvas(canvas);
    let raf = 0, last = 0, acc = 0, pulseT = 0;
    const lb = mountLeaderboard(stage.querySelector('.pg-rail'), 'snake', (p, b) => { best = b; });
    let best = lb.getBest();
    let newBest = false;

    let cols = 20, rows = 16, cell = 22, ox = 0, oy = 0;
    function layout() {
      const pad = 28;
      cell = Math.max(15, Math.min(26, Math.floor(Math.min((w - pad * 2) / 18, (h - pad * 2) / 14))));
      cols = Math.max(12, Math.floor((w - pad * 2) / cell));
      rows = Math.max(10, Math.floor((h - pad * 2) / cell));
      ox = Math.floor((w - cols * cell) / 2);
      oy = Math.floor((h - rows * cell) / 2);
    }

    const G = {
      state: 'ready', // ready | play | over
      body: [],
      dir: { x: 1, y: 0 },
      queue: [],
      food: { x: 0, y: 0 },
      score: 0,
    };

    function placeFood() {
      let fx = 0, fy = 0, guard = 0;
      do {
        fx = Math.floor(Math.random() * cols);
        fy = Math.floor(Math.random() * rows);
        guard++;
      } while (guard < 500 && G.body.some((s) => s.x === fx && s.y === fy));
      G.food = { x: fx, y: fy };
    }

    function reset() {
      layout();
      const cx = Math.floor(cols / 2), cy = Math.floor(rows / 2);
      G.body = [{ x: cx, y: cy }, { x: cx - 1, y: cy }, { x: cx - 2, y: cy }];
      G.dir = { x: 1, y: 0 };
      G.queue = [];
      G.score = 0;
      acc = 0;
      placeFood();
    }

    function start() {
      reset();
      newBest = false;
      G.state = 'play';
      stage.querySelector('#snStart').textContent = 'Restart';
    }

    function queueDir(nx, ny) {
      if (G.state === 'ready' || G.state === 'over') {
        start();
      }
      const ref = G.queue.length ? G.queue[G.queue.length - 1] : G.dir;
      if (nx === -ref.x && ny === -ref.y) return;
      if (nx === ref.x && ny === ref.y) return;
      if (G.queue.length < 3) G.queue.push({ x: nx, y: ny });
    }

    stage.querySelector('#snStart').addEventListener('click', start);

    function onKey(e) {
      if (isTypingTarget(e)) return;
      const map = {
        ArrowUp: [0, -1], KeyW: [0, -1],
        ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0],
        ArrowRight: [1, 0], KeyD: [1, 0],
      };
      if (e.code === 'Space' && G.state !== 'play') { e.preventDefault(); start(); return; }
      const d = map[e.code];
      if (!d) return;
      e.preventDefault();
      queueDir(d[0], d[1]);
    }
    document.addEventListener('keydown', onKey);

    let touchStart = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (G.state !== 'play') { start(); return; }
      touchStart = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', (e) => {
      if (!touchStart) return;
      const dx = e.clientX - touchStart.x;
      const dy = e.clientY - touchStart.y;
      touchStart = null;
      if (Math.hypot(dx, dy) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) queueDir(dx > 0 ? 1 : -1, 0);
      else queueDir(0, dy > 0 ? 1 : -1);
    });

    function onResize() {
      const f = fitCanvas(canvas);
      w = f.w; h = f.h; ctx = f.ctx;
      if (G.state !== 'play') reset();
      else layout();
    }
    window.addEventListener('resize', onResize);

    function tick() {
      if (G.queue.length) G.dir = G.queue.shift();
      const head = G.body[0];
      const next = { x: head.x + G.dir.x, y: head.y + G.dir.y };
      const hitWall = next.x < 0 || next.y < 0 || next.x >= cols || next.y >= rows;
      const hitSelf = G.body.some((s) => s.x === next.x && s.y === next.y);
      if (hitWall || hitSelf) {
        G.state = 'over';
        const r = lb.submit(G.score);
        best = r.best;
        newBest = r.isNewBest;
        return;
      }
      G.body.unshift(next);
      if (next.x === G.food.x && next.y === G.food.y) {
        G.score++;
        placeFood();
      } else {
        G.body.pop();
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const ink = inkRGB();

      // board border & subtle dot grid
      ctx.strokeStyle = 'rgba(' + ink + ',0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ox, oy, cols * cell, rows * cell);

      ctx.fillStyle = 'rgba(' + ink + ',0.11)';
      for (let gx = 0; gx < cols; gx++) {
        for (let gy = 0; gy < rows; gy++) {
          ctx.fillRect(ox + gx * cell + cell / 2 - 0.8, oy + gy * cell + cell / 2 - 0.8, 1.6, 1.6);
        }
      }

      // food (pulsing diamond)
      const fx = ox + G.food.x * cell + cell / 2;
      const fy = oy + G.food.y * cell + cell / 2;
      const fr = cell * (0.28 + Math.sin(pulseT * 5) * 0.05);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = 'rgba(' + ink + ',0.95)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-fr, -fr, fr * 2, fr * 2);
      ctx.restore();

      // snake body
      G.body.forEach((s, i) => {
        const inset = i === 0 ? 1.5 : 2 + Math.min(2.5, (i / G.body.length) * 2.5);
        const a = Math.max(0.42, 1 - (i / Math.max(1, G.body.length)) * 0.55);
        ctx.fillStyle = 'rgba(' + ink + ',' + a.toFixed(2) + ')';
        ctx.fillRect(ox + s.x * cell + inset, oy + s.y * cell + inset, cell - inset * 2, cell - inset * 2);
      });

      // score HUD
      ctx.textAlign = 'right';
      ctx.font = '700 12px Manrope, sans-serif';
      ctx.fillStyle = 'rgba(' + ink + ',0.6)';
      ctx.fillText(G.score + '  ·  best ' + Math.max(best, G.score), w - 20, 26);
      ctx.textAlign = 'left';

      if (G.state !== 'play') {
        ctx.textAlign = 'center';
        ctx.font = 'italic 500 30px "Playfair Display", serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.95)';
        ctx.fillText(G.state === 'ready' ? 'press an arrow or tap to start' : 'score — ' + G.score, w / 2, h / 2 - 10);
        ctx.font = '700 11px Manrope, sans-serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.55)';
        ctx.fillText(G.state === 'ready' ? 'eat diamonds, grow longer' : (newBest ? 'new personal best! · tap to play again' : 'tap or press space to play again'), w / 2, h / 2 + 18);
        ctx.textAlign = 'left';
      }

      stage.querySelector('#snStat').textContent = lb.getPlayer() + ' · score ' + G.score + ' · best ' + best;
    }

    reset();
    function loop(now) {
      const dt = Math.min((now - last) / 1000 || 0, 0.05);
      last = now;
      pulseT += dt;
      if (G.state === 'play') {
        const interval = 1 / Math.min(16, 8.5 + G.score * 0.35);
        acc += dt;
        while (acc >= interval && G.state === 'play') {
          acc -= interval;
          tick();
        }
      }
      draw();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return function () {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }

  /* ============================================================
     3. BRICK BREAKER — breakout in ink
     ============================================================ */
  function mountBreaker(stage) {
    stage.innerHTML =
      '<div class="pg-app">' +
      '  <div class="pg-view"><canvas></canvas></div>' +
      '  <div class="pg-rail">' +
      '    <h4>Brick Breaker</h4>' +
      '    <p class="pg-note">Move with <strong>mouse</strong>, <strong>touch</strong> or <strong>←/→</strong>. Clear every row to level up. Top rows take two hits.</p>' +
      '    <div class="pg-btn-row"><button class="pg-btn" id="brStart">Start</button></div>' +
      '    <div class="pg-stat" id="brStat">—</div>' +
      '  </div>' +
      '</div>';

    const canvas = stage.querySelector('canvas');
    let { w, h, ctx } = fitCanvas(canvas);
    let raf = 0, last = 0;
    const lb = mountLeaderboard(stage.querySelector('.pg-rail'), 'breaker', (p, b) => { best = b; });
    let best = lb.getBest();
    let newBest = false;

    const keys = { left: false, right: false };
    const G = {
      state: 'ready', // ready | play | over
      score: 0,
      lives: 3,
      level: 1,
      paddleW: 104,
      paddleX: w / 2 - 52,
      ball: { x: w / 2, y: h - 62, vx: 0, vy: 0, r: 6 },
      bricks: [],
      sparks: [],
    };

    function paddleY() { return h - 38; }

    function buildBricks() {
      G.bricks = [];
      const cols = Math.max(6, Math.min(10, Math.floor((w - 80) / 76)));
      const rows = 5;
      const gap = 8;
      const padX = Math.max(36, Math.floor(w * 0.08));
      const bw = (w - padX * 2 - gap * (cols - 1)) / cols;
      const bh = 22;
      const topY = 58;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          G.bricks.push({
            x: padX + c * (bw + gap),
            y: topY + r * (bh + gap),
            w: bw,
            h: bh,
            hp: r === 0 ? 2 : 1,
            maxHp: r === 0 ? 2 : 1,
          });
        }
      }
    }

    function parkBall() {
      G.ball.x = G.paddleX + G.paddleW / 2;
      G.ball.y = paddleY() - G.ball.r - 2;
      G.ball.vx = 0;
      G.ball.vy = 0;
    }

    function launchBall() {
      const speed = Math.min(540, 340 + (G.level - 1) * 38);
      const angle = (Math.random() - 0.5) * 0.9;
      G.ball.vx = Math.sin(angle) * speed;
      G.ball.vy = -Math.cos(angle) * speed;
    }

    function start() {
      G.score = 0;
      G.lives = 3;
      G.level = 1;
      newBest = false;
      G.sparks = [];
      G.paddleX = w / 2 - G.paddleW / 2;
      buildBricks();
      parkBall();
      launchBall();
      G.state = 'play';
      stage.querySelector('#brStart').textContent = 'Restart';
    }

    function emit(x, y) {
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 50 + Math.random() * 110;
        G.sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.3 });
      }
    }

    function movePaddleTo(clientX) {
      const r = canvas.getBoundingClientRect();
      const px = clientX - r.left - G.paddleW / 2;
      G.paddleX = Math.max(8, Math.min(w - G.paddleW - 8, px));
    }

    stage.querySelector('#brStart').addEventListener('click', start);
    canvas.addEventListener('pointermove', (e) => { movePaddleTo(e.clientX); });
    canvas.addEventListener('pointerdown', (e) => {
      movePaddleTo(e.clientX);
      if (G.state !== 'play') start();
    });
    function onKeyDown(e) {
      if (isTypingTarget(e)) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); keys.left = true; }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); keys.right = true; }
      if (e.code === 'Space' && G.state !== 'play') { e.preventDefault(); start(); }
    }
    function onKeyUp(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    function onResize() {
      const f = fitCanvas(canvas);
      w = f.w; h = f.h; ctx = f.ctx;
      G.paddleX = Math.max(8, Math.min(w - G.paddleW - 8, G.paddleX));
      if (G.state !== 'play') { buildBricks(); parkBall(); }
    }
    window.addEventListener('resize', onResize);

    function step(dt) {
      const pSpeed = 520;
      if (keys.left) G.paddleX = Math.max(8, G.paddleX - pSpeed * dt);
      if (keys.right) G.paddleX = Math.min(w - G.paddleW - 8, G.paddleX + pSpeed * dt);

      const b = G.ball;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); }
      if (b.x + b.r > w) { b.x = w - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); }

      // paddle collision
      const py = paddleY();
      if (b.vy > 0 && b.y + b.r >= py && b.y - b.r <= py + 10 && b.x >= G.paddleX - 4 && b.x <= G.paddleX + G.paddleW + 4) {
        const hit = (b.x - (G.paddleX + G.paddleW / 2)) / (G.paddleW / 2);
        const speed = Math.min(580, Math.hypot(b.vx, b.vy) * 1.015);
        const angle = hit * 1.08;
        b.vx = Math.sin(angle) * speed;
        b.vy = -Math.cos(angle) * speed;
        b.y = py - b.r;
      }

      // brick collisions
      for (const br of G.bricks) {
        if (br.hp <= 0) continue;
        const cx = Math.max(br.x, Math.min(b.x, br.x + br.w));
        const cy = Math.max(br.y, Math.min(b.y, br.y + br.h));
        const dx = b.x - cx, dy = b.y - cy;
        if (dx * dx + dy * dy <= b.r * b.r) {
          if (Math.abs(dx) > Math.abs(dy)) b.vx = -b.vx;
          else b.vy = -b.vy;
          br.hp--;
          G.score += br.hp === 0 ? 10 : 5;
          emit(cx, cy);
          break;
        }
      }
      G.bricks = G.bricks.filter((br) => br.hp > 0);

      if (!G.bricks.length) {
        G.level++;
        buildBricks();
        parkBall();
        launchBall();
      }

      if (b.y - b.r > h) {
        G.lives--;
        if (G.lives <= 0) {
          G.state = 'over';
          const r = lb.submit(G.score);
          best = r.best;
          newBest = r.isNewBest;
        } else {
          parkBall();
          launchBall();
        }
      }

      for (const s of G.sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; }
      G.sparks = G.sparks.filter((s) => s.life > 0);
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const ink = inkRGB();

      for (const br of G.bricks) {
        if (br.hp === 2) {
          ctx.fillStyle = 'rgba(' + ink + ',0.92)';
          ctx.fillRect(br.x, br.y, br.w, br.h);
        } else {
          ctx.fillStyle = 'rgba(' + ink + ',0.08)';
          ctx.fillRect(br.x, br.y, br.w, br.h);
          ctx.strokeStyle = 'rgba(' + ink + ',0.85)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(br.x, br.y, br.w, br.h);
        }
      }

      for (const s of G.sparks) {
        const a = Math.max(0, s.life / 0.3);
        ctx.fillStyle = 'rgba(' + ink + ',' + a.toFixed(2) + ')';
        ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      }

      // paddle
      ctx.fillStyle = 'rgba(' + ink + ',1)';
      ctx.fillRect(G.paddleX, paddleY(), G.paddleW, 9);

      // ball
      ctx.beginPath();
      ctx.arc(G.ball.x, G.ball.y, G.ball.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + ink + ',1)';
      ctx.fill();

      // HUD
      ctx.textAlign = 'right';
      ctx.font = '700 12px Manrope, sans-serif';
      ctx.fillStyle = 'rgba(' + ink + ',0.6)';
      ctx.fillText('lvl ' + G.level + '  ·  ' + '●'.repeat(Math.max(0, G.lives)) + '  ·  ' + G.score, w - 20, 28);
      ctx.textAlign = 'left';

      if (G.state !== 'play') {
        ctx.textAlign = 'center';
        ctx.font = 'italic 500 30px "Playfair Display", serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.95)';
        ctx.fillText(G.state === 'ready' ? 'tap or press space to play' : 'score — ' + G.score, w / 2, h / 2 + 28);
        ctx.font = '700 11px Manrope, sans-serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.55)';
        ctx.fillText(G.state === 'ready' ? 'break all the ink blocks' : (newBest ? 'new personal best! · tap to play again' : 'tap to play again'), w / 2, h / 2 + 56);
        ctx.textAlign = 'left';
      }

      stage.querySelector('#brStat').textContent = lb.getPlayer() + ' · score ' + G.score + ' · best ' + best + ' · lvl ' + G.level;
    }

    buildBricks();
    parkBall();
    function loop(now) {
      const dt = Math.min((now - last) / 1000 || 0, 0.033);
      last = now;
      if (G.state === 'play') step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return function () {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
    };
  }

  /* ============================================================
     4. STACK — one-tap tower slicing game
     ============================================================ */
  function mountStack(stage) {
    stage.innerHTML =
      '<div class="pg-app">' +
      '  <div class="pg-view"><canvas></canvas></div>' +
      '  <div class="pg-rail">' +
      '    <h4>Stack</h4>' +
      '    <p class="pg-note"><strong>Space</strong> or <strong>tap</strong> to drop each block. Overhangs slice off — land cleanly to keep your full width.</p>' +
      '    <div class="pg-btn-row"><button class="pg-btn" id="stStart">Start</button></div>' +
      '    <div class="pg-stat" id="stStat">—</div>' +
      '  </div>' +
      '</div>';

    const canvas = stage.querySelector('canvas');
    let { w, h, ctx } = fitCanvas(canvas);
    let raf = 0, last = 0;
    const lb = mountLeaderboard(stage.querySelector('.pg-rail'), 'stack', (p, b) => { best = b; });
    let best = lb.getBest();
    let newBest = false;

    const BH = 24;
    const G = {
      state: 'ready', // ready | play | over
      blocks: [],
      active: null,
      debris: [],
      pulses: [],
      dir: 1,
      score: 0,
      camY: 0,
      targetCamY: 0,
    };

    function baseY() { return h - 76; }

    function spawnActive() {
      const top = G.blocks[G.blocks.length - 1];
      const swing = Math.min(w * 0.42, top.w + 130);
      G.dir = G.score % 2 === 0 ? 1 : -1;
      G.active = {
        offset: -G.dir * swing,
        w: top.w,
        swing: swing,
        speed: Math.min(460, 195 + G.score * 9),
      };
    }

    function activeX(a) { return w / 2 + a.offset - a.w / 2; }
    function blockX(b) { return w / 2 + b.dx - b.w / 2; }

    function reset() {
      const bw = Math.min(240, Math.max(150, w * 0.42));
      G.blocks = [{ dx: 0, w: bw }];
      G.debris = [];
      G.pulses = [];
      G.score = 0;
      G.camY = 0;
      G.targetCamY = 0;
      spawnActive();
    }

    function start() {
      reset();
      newBest = false;
      G.state = 'play';
      stage.querySelector('#stStart').textContent = 'Restart';
    }

    function drop() {
      if (G.state === 'ready' || G.state === 'over') { start(); return; }
      const level = G.blocks.length;
      const top = G.blocks[level - 1];
      const cur = G.active;
      const curLeft = activeX(cur);
      const topLeft = blockX(top);
      const delta = curLeft - topLeft;

      if (Math.abs(delta) <= 5) {
        // exact snap ("perfect")
        G.blocks.push({ dx: top.dx, w: top.w });
        G.pulses.push({ dx: top.dx, level: level, w: top.w, life: 0.45 });
      } else {
        const left = Math.max(curLeft, topLeft);
        const right = Math.min(curLeft + cur.w, topLeft + top.w);
        const overlap = right - left;
        if (overlap <= 0) {
          G.debris.push({ dx: curLeft + cur.w / 2 - w / 2, level: level, w: cur.w, dy: 0, vy: 0, vx: delta > 0 ? 40 : -40 });
          G.active = null;
          G.state = 'over';
          const r = lb.submit(G.score);
          best = r.best;
          newBest = r.isNewBest;
          return;
        }
        G.blocks.push({ dx: left + overlap / 2 - w / 2, w: overlap });
        const cutW = cur.w - overlap;
        const cutLeft = delta < 0 ? curLeft : right;
        G.debris.push({ dx: cutLeft + cutW / 2 - w / 2, level: level, w: cutW, dy: 0, vy: 0, vx: delta < 0 ? -55 : 55 });
      }

      G.score++;
      const headRoom = h * 0.42;
      if (baseY() - level * BH + G.targetCamY < headRoom) {
        G.targetCamY += BH;
      }
      spawnActive();
    }

    stage.querySelector('#stStart').addEventListener('click', start);
    canvas.addEventListener('pointerdown', drop);
    function onKey(e) {
      if (isTypingTarget(e)) return;
      if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'Enter') {
        e.preventDefault();
        drop();
      }
    }
    document.addEventListener('keydown', onKey);
    function onResize() {
      const f = fitCanvas(canvas);
      w = f.w; h = f.h; ctx = f.ctx;
      if (G.state === 'ready') reset();
    }
    window.addEventListener('resize', onResize);

    function stepDebris(dt) {
      for (const d of G.debris) { d.vy += 1200 * dt; d.dy += d.vy * dt; d.dx += d.vx * dt; }
      G.debris = G.debris.filter((d) => baseY() - d.level * BH + d.dy + G.camY < h + 100);
    }

    function step(dt) {
      if (G.active) {
        G.active.offset += G.dir * G.active.speed * dt;
        if (G.active.offset <= -G.active.swing) { G.active.offset = -G.active.swing; G.dir = 1; }
        if (G.active.offset >= G.active.swing) { G.active.offset = G.active.swing; G.dir = -1; }
      }
      G.camY += (G.targetCamY - G.camY) * Math.min(1, dt * 8);
      stepDebris(dt);
      for (const p of G.pulses) p.life -= dt;
      G.pulses = G.pulses.filter((p) => p.life > 0);
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const ink = inkRGB();
      const by = baseY();

      // subtle height ticks on left margin
      ctx.font = '600 9px Manrope, sans-serif';
      ctx.fillStyle = 'rgba(' + ink + ',0.25)';
      ctx.strokeStyle = 'rgba(' + ink + ',0.16)';
      ctx.lineWidth = 1;
      const maxTick = Math.max(20, G.score + 8);
      for (let i = 0; i <= maxTick; i += 5) {
        const ty = by - i * BH + G.camY + BH / 2;
        if (ty < 20 || ty > h - 10) continue;
        ctx.beginPath(); ctx.moveTo(16, ty); ctx.lineTo(28, ty); ctx.stroke();
        ctx.fillText(String(i), 33, ty + 3);
      }

      ctx.save();
      ctx.translate(0, G.camY);

      // base ground line
      ctx.strokeStyle = 'rgba(' + ink + ',0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, by + BH + 1); ctx.lineTo(w, by + BH + 1); ctx.stroke();

      // stacked blocks
      G.blocks.forEach((b, i) => {
        const shade = i % 2 === 0 ? 0.9 : 0.1;
        const bx = blockX(b);
        const y = by - i * BH;
        ctx.fillStyle = 'rgba(' + ink + ',' + shade + ')';
        ctx.fillRect(bx, y, b.w, BH - 1);
        ctx.strokeStyle = 'rgba(' + ink + ',0.85)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, y, b.w, BH - 1);
      });

      // perfect snap pulse
      for (const p of G.pulses) {
        const prog = 1 - p.life / 0.45;
        const pad = prog * 18;
        const px = blockX(p);
        const py = by - p.level * BH;
        ctx.strokeStyle = 'rgba(' + ink + ',' + (p.life / 0.45).toFixed(2) + ')';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(px - pad, py - pad * 0.4, p.w + pad * 2, BH - 1 + pad * 0.8);
      }

      // active sliding block
      if (G.active) {
        ctx.fillStyle = 'rgba(' + ink + ',1)';
        ctx.fillRect(activeX(G.active), by - G.blocks.length * BH, G.active.w, BH - 1);
      }

      // falling overhangs
      ctx.fillStyle = 'rgba(' + ink + ',0.35)';
      for (const d of G.debris) {
        ctx.fillRect(blockX(d), by - d.level * BH + d.dy, d.w, BH - 1);
      }

      ctx.restore();

      // HUD
      ctx.textAlign = 'right';
      ctx.font = '700 12px Manrope, sans-serif';
      ctx.fillStyle = 'rgba(' + ink + ',0.6)';
      ctx.fillText(G.score + '  ·  best ' + Math.max(best, G.score), w - 20, 30);
      ctx.textAlign = 'left';

      if (G.state !== 'play') {
        ctx.textAlign = 'center';
        ctx.font = 'italic 500 30px "Playfair Display", serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.95)';
        ctx.fillText(G.state === 'ready' ? 'tap or press space to stack' : 'height — ' + G.score, w / 2, h * 0.28);
        ctx.font = '700 11px Manrope, sans-serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.55)';
        ctx.fillText(G.state === 'ready' ? 'drop cleanly to keep width' : (newBest ? 'new personal best! · tap to stack again' : 'tap to stack again'), w / 2, h * 0.28 + 28);
        ctx.textAlign = 'left';
      }

      stage.querySelector('#stStat').textContent = lb.getPlayer() + ' · height ' + G.score + ' · best ' + best;
    }

    reset();
    function loop(now) {
      const dt = Math.min((now - last) / 1000 || 0, 0.033);
      last = now;
      if (G.state === 'play') step(dt);
      else stepDebris(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return function () {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }

  /* ============================================================
     5. INK PHOTOBOOTH — Halftone Polaroid & Vintage Passport Sheet
     ============================================================ */
  function mountBooth(stage) {
    const today = new Date();
    const dateStamp = today.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase();
    const defaultCaption = 'Shot in ink';

    stage.innerHTML =
      '<div class="pg-app">' +
      '  <div class="pg-view pb-view">' +
      '    <div class="pb-frame">' +
      '      <div class="pb-live" id="pbLive">' +
      '        <canvas id="pbPreview"></canvas>' +
      '        <div class="pb-corners" aria-hidden="true"></div>' +
      '        <div class="pb-placeholder" id="pbEmpty" hidden>' +
      '          <strong>No camera feed</strong>' +
      '          <span class="pg-note">Allow camera access or upload a photo to print.</span>' +
      '        </div>' +
      '        <div class="pb-countdown" id="pbCount" hidden></div>' +
      '        <div class="pb-flash" id="pbFlash" aria-hidden="true"></div>' +
      '      </div>' +
      '      <div class="pb-print" id="pbPrint" hidden>' +
      '        <canvas id="pbOut"></canvas>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="pg-rail">' +
      '    <h4>Ink Photobooth</h4>' +
      '    <div class="pg-ctl"><label>Format</label>' +
      '      <div class="pb-seg" role="group" aria-label="Print format">' +
      '        <button type="button" data-format="polaroid" class="is-active">Polaroid</button>' +
      '        <button type="button" data-format="passport">Passport 2×3</button>' +
      '      </div>' +
      '    </div>' +
      '    <div class="pg-ctl"><label>Look</label><select class="pg-select" id="pbFilter">' +
      '      <option value="halftone">Halftone Dots</option>' +
      '      <option value="noir">Noir Grain</option>' +
      '      <option value="vintage">Soft Vintage</option>' +
      '    </select></div>' +
      '    <div class="pg-ctl" id="pbCapWrap"><label>Polaroid Caption</label><input id="pbCaption" type="text" maxlength="42" placeholder="Write a caption…"></div>' +
      '    <div class="pg-btn-row">' +
      '      <button class="pg-btn" id="pbSnap">Snap Photo</button>' +
      '      <button class="pg-btn" id="pbRetake" hidden>Retake</button>' +
      '      <button class="pg-btn" id="pbDownload" hidden>Download PNG</button>' +
      '    </div>' +
      '    <div class="pg-btn-row">' +
      '      <button class="pg-btn" id="pbCam">Connect Camera</button>' +
      '      <button class="pg-btn" id="pbUploadBtn">Upload Photo</button>' +
      '      <input type="file" id="pbFile" accept="image/*" hidden>' +
      '    </div>' +
      '    <p class="pg-note" id="pbStatus">Requesting camera…</p>' +
      '  </div>' +
      '</div>';

    const liveBox = stage.querySelector('#pbLive');
    const printBox = stage.querySelector('#pbPrint');
    const preview = stage.querySelector('#pbPreview');
    const pctx = preview.getContext('2d');
    const out = stage.querySelector('#pbOut');
    const octx = out.getContext('2d');
    const emptyEl = stage.querySelector('#pbEmpty');
    const countEl = stage.querySelector('#pbCount');
    const flashEl = stage.querySelector('#pbFlash');
    const filterSel = stage.querySelector('#pbFilter');
    const capWrap = stage.querySelector('#pbCapWrap');
    const capInput = stage.querySelector('#pbCaption');
    const snapBtn = stage.querySelector('#pbSnap');
    const retakeBtn = stage.querySelector('#pbRetake');
    const downloadBtn = stage.querySelector('#pbDownload');
    const camBtn = stage.querySelector('#pbCam');
    const uploadBtn = stage.querySelector('#pbUploadBtn');
    const fileInput = stage.querySelector('#pbFile');
    const statusEl = stage.querySelector('#pbStatus');
    const formatBtns = [...stage.querySelectorAll('.pb-seg button')];

    capInput.value = defaultCaption;

    const src = document.createElement('canvas');
    const sctx = src.getContext('2d', { willReadFrequently: true });
    const captured = document.createElement('canvas');
    const cctx = captured.getContext('2d', { willReadFrequently: true });
    const sample = document.createElement('canvas');
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });

    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;

    let stream = null;
    let raf = 0;
    let countTimer = 0;
    let devTimer = 0;
    let uploadedImg = null;
    let camOn = false;
    let hasPrint = false;
    let format = 'polaroid';
    let filter = 'halftone';
    let counting = false;

    const PAPER = '#f8f6f1';
    const INK = '#161616';
    const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    function clamp(v) { return Math.max(0, Math.min(255, v)); }

    function drawCover(ctx, source, sw, sh, dx, dy, dw, dh, mirror) {
      if (!sw || !sh) return;
      const sAspect = sw / sh;
      const dAspect = dw / dh;
      let sx = 0, sy = 0, cw = sw, ch = sh;
      if (sAspect > dAspect) {
        cw = sh * dAspect;
        sx = (sw - cw) / 2;
      } else {
        ch = sw / dAspect;
        sy = (sh - ch) / 2;
      }
      ctx.save();
      if (mirror) {
        ctx.translate(dx + dw, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(source, sx, sy, cw, ch, 0, 0, dw, dh);
      } else {
        ctx.drawImage(source, sx, sy, cw, ch, dx, dy, dw, dh);
      }
      ctx.restore();
    }

    function renderFiltered(ctx, sourceCanvas, dx, dy, dw, dh, mode, stepHint) {
      if (mode === 'halftone') {
        const step = Math.max(4, stepHint || Math.round(dw / 68));
        const cols = Math.ceil(dw / step);
        const rows = Math.ceil(dh / step);
        sample.width = cols;
        sample.height = rows;
        sampleCtx.drawImage(sourceCanvas, 0, 0, cols, rows);
        const data = sampleCtx.getImageData(0, 0, cols, rows).data;

        ctx.fillStyle = PAPER;
        ctx.fillRect(dx, dy, dw, dh);
        ctx.fillStyle = INK;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const o = (r * cols + c) * 4;
            let lum = (data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114) / 255;
            lum = Math.max(0, Math.min(1, (lum - 0.5) * 1.28 + 0.52));
            const radius = (1 - lum) * step * 0.58;
            if (radius < 0.45) continue;
            ctx.beginPath();
            ctx.arc(dx + (c + 0.5) * step, dy + (r + 0.5) * step, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        return;
      }

      const w = Math.max(1, Math.round(dw));
      const h = Math.max(1, Math.round(dh));
      sample.width = w;
      sample.height = h;
      sampleCtx.drawImage(sourceCanvas, 0, 0, w, h);
      const imgData = sampleCtx.getImageData(0, 0, w, h);
      const d = imgData.data;

      if (mode === 'noir') {
        for (let i = 0; i < d.length; i += 4) {
          let g = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
          g = (g - 128) * 1.32 + 124;
          const grain = (Math.random() - 0.5) * 26;
          g = clamp(g + grain);
          d[i] = d[i + 1] = d[i + 2] = g;
        }
      } else {
        // soft vintage warm tint
        for (let i = 0; i < d.length; i += 4) {
          const g = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
          const grain = (Math.random() - 0.5) * 12;
          d[i] = clamp(d[i] * 0.42 + g * 0.58 + 10 + grain);
          d[i + 1] = clamp(d[i + 1] * 0.42 + g * 0.58 + 5 + grain);
          d[i + 2] = clamp(d[i + 2] * 0.42 + g * 0.58 - 6 + grain);
        }
      }
      sampleCtx.putImageData(imgData, 0, 0);
      ctx.drawImage(sample, dx, dy, dw, dh);
    }

    function addPaperGrain(ctx, w, h, strength) {
      ctx.save();
      ctx.fillStyle = INK;
      const dots = Math.floor((w * h) / 260);
      for (let i = 0; i < dots; i++) {
        ctx.globalAlpha = Math.random() * strength;
        ctx.fillRect(Math.random() * w, Math.random() * h, 1.2, 1.2);
      }
      ctx.restore();
    }

    function drawCropMarks(ctx, x, y, w, h, len, off) {
      ctx.save();
      ctx.strokeStyle = 'rgba(22, 22, 22, 0.42)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      // top-left
      ctx.moveTo(x - off, y); ctx.lineTo(x - off + len, y);
      ctx.moveTo(x, y - off); ctx.lineTo(x, y - off + len);
      // top-right
      ctx.moveTo(x + w + off, y); ctx.lineTo(x + w + off - len, y);
      ctx.moveTo(x + w, y - off); ctx.lineTo(x + w, y - off + len);
      // bottom-left
      ctx.moveTo(x - off, y + h); ctx.lineTo(x - off + len, y + h);
      ctx.moveTo(x, y + h + off); ctx.lineTo(x, y + h + off - len);
      // bottom-right
      ctx.moveTo(x + w + off, y + h); ctx.lineTo(x + w + off - len, y + h);
      ctx.moveTo(x + w, y + h + off); ctx.lineTo(x + w, y + h + off - len);
      ctx.stroke();
      ctx.restore();
    }

    function renderPrint() {
      if (!captured.width || !captured.height) return;
      if (format === 'polaroid') {
        const W = 640, H = 780;
        const pad = 34, imgW = W - pad * 2, imgH = imgW;
        out.width = W;
        out.height = H;

        octx.fillStyle = '#fbfaf6';
        octx.fillRect(0, 0, W, H);
        octx.strokeStyle = 'rgba(22, 22, 22, 0.14)';
        octx.lineWidth = 1.5;
        octx.strokeRect(0.75, 0.75, W - 1.5, H - 1.5);

        renderFiltered(octx, captured, pad, pad, imgW, imgH, filter, 8);
        octx.strokeStyle = 'rgba(22, 22, 22, 0.18)';
        octx.lineWidth = 1;
        octx.strokeRect(pad, pad, imgW, imgH);

        const caption = capInput.value.trim();
        octx.fillStyle = INK;
        octx.textAlign = 'center';
        octx.font = 'italic 500 32px "Playfair Display", Georgia, serif';
        octx.fillText(caption || ' ', W / 2, pad + imgH + 76);

        octx.fillStyle = 'rgba(22, 22, 22, 0.45)';
        octx.font = '700 12px Manrope, sans-serif';
        octx.fillText(dateStamp, W / 2, pad + imgH + 114);
        addPaperGrain(octx, W, H, 0.045);
      } else {
        // Vintage 2x3 Passport Sheet
        const W = 720, H = 990;
        out.width = W;
        out.height = H;

        octx.fillStyle = '#f9f7f2';
        octx.fillRect(0, 0, W, H);
        octx.strokeStyle = 'rgba(22, 22, 22, 0.16)';
        octx.lineWidth = 1.5;
        octx.strokeRect(0.75, 0.75, W - 1.5, H - 1.5);

        const marginX = 56, marginY = 48, gapX = 32, gapY = 28;
        const cols = 2, rows = 3;
        const tileW = (W - marginX * 2 - gapX) / cols;
        const tileH = 264;

        // Pre-render one filtered tile so all 6 match cleanly
        const tileCanvas = document.createElement('canvas');
        tileCanvas.width = tileW;
        tileCanvas.height = tileH;
        const tctx = tileCanvas.getContext('2d');
        renderFiltered(tctx, captured, 0, 0, tileW, tileH, filter, filter === 'halftone' ? 5 : undefined);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const tx = marginX + c * (tileW + gapX);
            const ty = marginY + r * (tileH + gapY);
            octx.drawImage(tileCanvas, tx, ty, tileW, tileH);
            octx.strokeStyle = 'rgba(22, 22, 22, 0.16)';
            octx.lineWidth = 1;
            octx.strokeRect(tx, ty, tileW, tileH);
            drawCropMarks(octx, tx, ty, tileW, tileH, 10, 6);
          }
        }

        addPaperGrain(octx, W, H, 0.06);
        octx.fillStyle = 'rgba(22, 22, 22, 0.48)';
        octx.textAlign = 'center';
        octx.font = '700 12px Manrope, sans-serif';
        octx.fillText('INK PHOTOBOOTH  ·  PASSPORT SHEET 2×3  ·  ' + dateStamp, W / 2, H - 30);
      }
    }

    function hasSource() {
      return (camOn && video.readyState >= 2) || Boolean(uploadedImg);
    }

    function updateSnapState() {
      snapBtn.disabled = !hasSource() || counting;
      emptyEl.hidden = hasSource();
      capWrap.hidden = format !== 'polaroid';
    }

    function captureFrame() {
      const size = 600;
      captured.width = size;
      captured.height = size;
      if (uploadedImg) {
        drawCover(cctx, uploadedImg, uploadedImg.naturalWidth, uploadedImg.naturalHeight, 0, 0, size, size, false);
      } else if (camOn && video.readyState >= 2) {
        drawCover(cctx, video, video.videoWidth, video.videoHeight, 0, 0, size, size, true);
      }
    }

    function showPrint(withDevelop) {
      hasPrint = true;
      liveBox.hidden = true;
      printBox.hidden = false;
      snapBtn.hidden = true;
      retakeBtn.hidden = false;
      downloadBtn.hidden = false;
      renderPrint();

      if (devTimer) clearTimeout(devTimer);
      if (withDevelop && format === 'polaroid' && !reduceMotion) {
        printBox.classList.add('is-developing');
        void printBox.offsetWidth;
        devTimer = setTimeout(() => printBox.classList.remove('is-developing'), 60);
      } else {
        printBox.classList.remove('is-developing');
      }
      statusEl.textContent = format === 'polaroid'
        ? 'Developing Polaroid — edit caption anytime and download PNG.'
        : 'Printed 2×3 passport sheet — download PNG to keep it.';
    }

    function triggerSnap() {
      if (!hasSource() || counting) return;
      if (uploadedImg && !camOn) {
        captureFrame();
        showPrint(true);
        return;
      }
      counting = true;
      updateSnapState();
      let n = 3;
      countEl.hidden = false;
      countEl.textContent = String(n);
      countTimer = setInterval(() => {
        n--;
        if (n > 0) {
          countEl.textContent = String(n);
          return;
        }
        clearInterval(countTimer);
        countTimer = 0;
        counting = false;
        countEl.hidden = true;
        flashEl.classList.remove('is-on');
        void flashEl.offsetWidth;
        flashEl.classList.add('is-on');
        captureFrame();
        showPrint(true);
        updateSnapState();
      }, 650);
    }

    function retake() {
      hasPrint = false;
      printBox.hidden = true;
      printBox.classList.remove('is-developing');
      liveBox.hidden = false;
      snapBtn.hidden = false;
      retakeBtn.hidden = true;
      downloadBtn.hidden = true;
      updateSnapState();
      statusEl.textContent = camOn
        ? 'Camera live — pick a format and snap.'
        : uploadedImg ? 'Photo loaded — pick a format and snap.' : 'Connect camera or upload a photo.';
    }

    function downloadPng() {
      if (!hasPrint) return;
      const link = document.createElement('a');
      link.download = format === 'polaroid' ? 'ink-polaroid.png' : 'ink-passport-sheet.png';
      link.href = out.toDataURL('image/png');
      link.click();
    }

    function enableCam() {
      if (!window.isSecureContext || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        camBtn.textContent = 'Camera Unavailable';
        statusEl.textContent = window.isSecureContext
          ? 'No camera API in this browser — use Upload Photo instead.'
          : 'Camera requires http://localhost or https — use Upload Photo or open via "Start Portfolio.command".';
        updateSnapState();
        return;
      }
      camBtn.textContent = 'Connecting…';
      statusEl.textContent = 'Requesting camera…';
      navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 640, facingMode: 'user' } })
        .then((s) => {
          if (stream) stream.getTracks().forEach((tr) => tr.stop());
          stream = s;
          uploadedImg = null;
          video.srcObject = s;
          return video.play();
        })
        .then(() => {
          camOn = true;
          camBtn.textContent = 'Camera On ✓';
          statusEl.textContent = 'Camera live — choose Polaroid or Passport 2×3 and hit Snap.';
          updateSnapState();
        })
        .catch(() => {
          camOn = false;
          camBtn.textContent = 'Retry Camera';
          statusEl.textContent = 'Camera blocked or denied — retry or click Upload Photo.';
          updateSnapState();
        });
    }

    formatBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        format = btn.dataset.format;
        formatBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        capWrap.hidden = format !== 'polaroid';
        if (hasPrint) renderPrint();
      });
    });

    filterSel.addEventListener('change', () => {
      filter = filterSel.value;
      if (hasPrint) renderPrint();
    });

    capInput.addEventListener('input', () => {
      if (hasPrint && format === 'polaroid') renderPrint();
    });

    snapBtn.addEventListener('click', triggerSnap);
    retakeBtn.addEventListener('click', retake);
    downloadBtn.addEventListener('click', downloadPng);
    camBtn.addEventListener('click', enableCam);
    uploadBtn.addEventListener('click', () => fileInput.click());

    fileInput.addEventListener('change', () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          uploadedImg = img;
          camOn = false;
          if (stream) { stream.getTracks().forEach((tr) => tr.stop()); stream = null; }
          camBtn.textContent = 'Connect Camera';
          statusEl.textContent = 'Photo loaded — choose Polaroid or Passport 2×3 and hit Snap.';
          if (hasPrint) {
            captureFrame();
            renderPrint();
          }
          updateSnapState();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
      fileInput.value = '';
    });

    function loop() {
      if (!hasPrint && hasSource()) {
        const size = 400;
        if (preview.width !== size || preview.height !== size) {
          preview.width = size;
          preview.height = size;
        }
        src.width = size;
        src.height = size;
        if (uploadedImg) {
          drawCover(sctx, uploadedImg, uploadedImg.naturalWidth, uploadedImg.naturalHeight, 0, 0, size, size, false);
        } else {
          drawCover(sctx, video, video.videoWidth, video.videoHeight, 0, 0, size, size, true);
        }
        renderFiltered(pctx, src, 0, 0, size, size, filter, 6);
      }
      raf = requestAnimationFrame(loop);
    }

    updateSnapState();
    enableCam();
    raf = requestAnimationFrame(loop);

    return function () {
      cancelAnimationFrame(raf);
      if (countTimer) clearInterval(countTimer);
      if (devTimer) clearTimeout(devTimer);
      if (stream) stream.getTracks().forEach((tr) => tr.stop());
    };
  }

  /* ============================================================
     6. INK RUNNER — endless jump game
     ============================================================ */
  function mountRunner(stage) {
    stage.innerHTML =
      '<div class="pg-app">' +
      '  <div class="pg-view"><canvas></canvas></div>' +
      '  <div class="pg-rail">' +
      '    <h4>Ink Runner</h4>' +
      '    <p class="pg-note"><strong>Space</strong>, <strong>↑</strong> or <strong>tap</strong> to jump the glyphs. It gets faster. That is the whole game.</p>' +
      '    <div class="pg-btn-row"><button class="pg-btn" id="rnStart">Start</button></div>' +
      '    <div class="pg-stat" id="rnStat">—</div>' +
      '  </div>' +
      '</div>';

    const canvas = stage.querySelector('canvas');
    let { w, h, ctx } = fitCanvas(canvas);
    let raf = 0, last = 0;
    const lb = mountLeaderboard(stage.querySelector('.pg-rail'), 'runner', (p, b) => { best = b; });
    let best = lb.getBest();
    let newBest = false;

    const G = {
      state: 'ready', // ready | play | over
      y: 0, vy: 0,
      speed: 340,
      obs: [],
      spawnIn: 0.9,
      score: 0,
      squash: 0,
    };
    const R = 11;
    const GLYPHS = ['‡', '¶', '§', '†'];
    function groundY() { return h - 64; }

    function reset() {
      G.y = 0; G.vy = 0; G.speed = 340; G.obs = []; G.spawnIn = 0.9; G.score = 0; G.squash = 0;
    }
    function start() {
      reset();
      newBest = false;
      G.state = 'play';
      stage.querySelector('#rnStart').textContent = 'Restart';
    }
    function jump() {
      if (G.state === 'ready') { start(); return; }
      if (G.state === 'over') { start(); return; }
      if (G.y === 0) { G.vy = -640; }
    }

    stage.querySelector('#rnStart').addEventListener('click', start);
    canvas.addEventListener('pointerdown', jump);
    function onKey(e) {
      if (isTypingTarget(e)) return;
      if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); }
    }
    document.addEventListener('keydown', onKey);

    function onResize() { const f = fitCanvas(canvas); w = f.w; h = f.h; ctx = f.ctx; }
    window.addEventListener('resize', onResize);

    function step(dt) {
      G.speed = Math.min(G.speed + dt * 14, 880);
      G.score += dt * (G.speed / 32);

      // player physics (y is height above ground, negative = up in draw)
      G.vy += 1750 * dt;
      G.y += G.vy * dt;
      if (G.y > 0) { if (G.vy > 260) G.squash = 0.18; G.y = 0; G.vy = 0; }
      G.squash = Math.max(0, G.squash - dt * 0.9);

      // obstacles
      G.spawnIn -= dt;
      if (G.spawnIn <= 0) {
        G.spawnIn = 0.75 + Math.random() * 0.85 * (340 / G.speed) + 0.25;
        G.obs.push({
          x: w + 30,
          w: 15 + Math.random() * 14,
          h: 26 + Math.random() * 30,
          g: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        });
      }
      for (const o of G.obs) o.x -= G.speed * dt;
      G.obs = G.obs.filter((o) => o.x > -60);

      // collision (player circle vs obstacle rect)
      const px = 92, py = groundY() + G.y - R;
      for (const o of G.obs) {
        const ox = Math.max(o.x, Math.min(px, o.x + o.w));
        const oy = Math.max(groundY() - o.h, Math.min(py, groundY()));
        if ((px - ox) * (px - ox) + (py - oy) * (py - oy) < (R - 1.5) * (R - 1.5)) {
          G.state = 'over';
          const r = lb.submit(Math.floor(G.score));
          best = r.best;
          newBest = r.isNewBest;
        }
      }
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const ink = inkRGB();
      const gy = groundY();

      // ground
      ctx.strokeStyle = 'rgba(' + ink + ',0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, gy + 1); ctx.lineTo(w, gy + 1); ctx.stroke();

      // obstacles as serif glyphs
      ctx.fillStyle = 'rgba(' + ink + ',0.9)';
      for (const o of G.obs) {
        ctx.font = 'italic ' + Math.round(o.h * 1.15) + 'px "Playfair Display", serif';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(o.g, o.x, gy - 1);
      }

      // player (squash & stretch)
      const sq = 1 - G.squash, st = 1 + G.squash * 0.9;
      ctx.save();
      ctx.translate(92, gy + G.y - R * sq);
      ctx.scale(st, sq);
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + ink + ',1)';
      ctx.fill();
      ctx.restore();

      // score
      ctx.font = '700 12px Manrope, sans-serif';
      ctx.fillStyle = 'rgba(' + ink + ',0.6)';
      ctx.textAlign = 'right';
      ctx.fillText(Math.floor(G.score) + '  ·  best ' + Math.max(best, Math.floor(G.state === 'over' ? G.score : 0)), w - 20, 30);
      ctx.textAlign = 'left';

      // state text
      if (G.state !== 'play') {
        ctx.textAlign = 'center';
        ctx.font = 'italic 500 30px "Playfair Display", serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.95)';
        ctx.fillText(G.state === 'ready' ? 'tap or press space to run' : 'over — ' + Math.floor(G.score), w / 2, h / 2 - 12);
        ctx.font = '700 11px Manrope, sans-serif';
        ctx.fillStyle = 'rgba(' + ink + ',0.55)';
        ctx.fillText(G.state === 'ready' ? 'jump the falling type' : (newBest ? 'new personal best! · tap to run again' : 'tap to run again'), w / 2, h / 2 + 16);
        ctx.textAlign = 'left';
      }

      stage.querySelector('#rnStat').textContent =
        lb.getPlayer() + ' · score ' + Math.floor(G.score) + ' · best ' + best;
    }

    function loop(now) {
      const dt = Math.min((now - last) / 1000 || 0, 0.033);
      last = now;
      if (G.state === 'play') step(dt);
      draw();
      raf = requestAnimationFrame(loop);
    }
    raf = requestAnimationFrame(loop);

    return function () {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }

  /* ============================================================
     7. PAIRS — memory match
     ============================================================ */
  function mountPairs(stage) {
    stage.innerHTML =
      '<div class="pg-app">' +
      '  <div class="pg-view"><div class="pr-wrap"><div class="pr-grid" id="prGrid"></div><div class="pr-win" id="prWin" hidden><div class="pr-win-big" id="prWinText"></div><button class="pg-btn" id="prAgain">Play Again</button></div></div></div>' +
      '  <div class="pg-rail">' +
      '    <h4>Pairs</h4>' +
      '    <p class="pg-note">Flip two cards; matching glyphs stay open. Clear the board in as few moves as you can.</p>' +
      '    <div class="pg-btn-row"><button class="pg-btn" id="prReset">Shuffle</button></div>' +
      '    <div class="pg-stat" id="prStat">—</div>' +
      '  </div>' +
      '</div>';

    const grid = stage.querySelector('#prGrid');
    const winEl = stage.querySelector('#prWin');
    /* eight distinct glyphs: the deck is this list twice over,
       and the win test compares against its length */
    const GLYPHS = ['∿', '∴', '◐', '⌘', '▞', '✳', '†', '§'];
    let first = null, lock = false, moves = 0, matched = 0, t0 = 0, timer = 0;
    const lb = mountLeaderboard(stage.querySelector('.pg-rail'), 'pairs', (p, b) => { bestMoves = b; stat(); });
    let bestMoves = lb.getBest();

    function stat() {
      const secs = t0 ? Math.floor((Date.now() - t0) / 1000) : 0;
      stage.querySelector('#prStat').textContent =
        lb.getPlayer() + ' · ' + moves + ' moves · ' + secs + 's · best ' + (bestMoves || '—');
    }

    function deal() {
      clearInterval(timer);
      first = null; lock = false; moves = 0; matched = 0; t0 = 0;
      winEl.hidden = true;
      const deck = GLYPHS.concat(GLYPHS)
        .map((g) => ({ g: g, r: Math.random() }))
        .sort((a, b) => a.r - b.r);
      grid.innerHTML = '';
      deck.forEach((card) => {
        const b = el('<button class="pr-card"><span class="pr-in"><span class="pr-back">✕</span><span class="pr-face"></span></span></button>');
        b.querySelector('.pr-face').textContent = card.g;
        b.dataset.g = card.g;
        b.addEventListener('click', () => flip(b));
        grid.appendChild(b);
      });
      timer = setInterval(stat, 1000);
      stat();
    }

    function flip(card) {
      if (lock || card.classList.contains('open') || card.classList.contains('done')) return;
      if (!t0) t0 = Date.now();
      card.classList.add('open');
      if (!first) { first = card; return; }
      moves++;
      if (first.dataset.g === card.dataset.g) {
        first.classList.add('done');
        card.classList.add('done');
        first = null;
        matched++;
        if (matched === GLYPHS.length) win();
      } else {
        lock = true;
        const a = first;
        first = null;
        setTimeout(() => { a.classList.remove('open'); card.classList.remove('open'); lock = false; }, 650);
      }
      stat();
    }

    function win() {
      clearInterval(timer);
      const secs = Math.floor((Date.now() - t0) / 1000);
      const r = lb.submit(moves);
      bestMoves = r.best;
      stage.querySelector('#prWinText').textContent =
        'Cleared in ' + moves + ' moves · ' + secs + 's' + (r.isNewBest ? ' — New best!' : '');
      winEl.hidden = false;
      stat();
    }

    stage.querySelector('#prReset').addEventListener('click', deal);
    stage.querySelector('#prAgain').addEventListener('click', deal);
    deal();

    return function () { clearInterval(timer); };
  }

  /* ============================================================
     Modal management
     ============================================================ */
  const APPS = {
    flappy: { title: '➤ Paper Bird', mount: mountFlappy },
    snake: { title: '∿ Ink Snake', mount: mountSnake },
    breaker: { title: '▤ Brick Breaker', mount: mountBreaker },
    stack: { title: '≡ Stack', mount: mountStack },
    runner: { title: '◉ Ink Runner', mount: mountRunner },
    pairs: { title: '⧉ Pairs', mount: mountPairs },
    booth: { title: '▣ Ink Photobooth', mount: mountBooth },
  };

  function openApp(name) {
    const app = APPS[name];
    if (!app) return;
    if (cleanup) { cleanup(); cleanup = null; }
    stage.innerHTML = '';
    titleEl.textContent = app.title;
    modal.hidden = false;
    currentApp = name;
    cleanup = app.mount(stage);
  }

  function closeModal() {
    if (cleanup) { cleanup(); cleanup = null; }
    stage.innerHTML = '';
    modal.hidden = true;
    modal.classList.remove('ink');
    currentApp = null;
  }

  document.querySelectorAll('.pg-cell[data-app]').forEach((cell) => {
    cell.addEventListener('click', () => openApp(cell.dataset.app));
  });
  closeBtn.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
})();
