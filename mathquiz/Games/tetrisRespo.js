(() => {
  "use strict";

  /* ---------- Settings ---------- */
  const PHONE = window.matchMedia("(max-width: 620px)").matches;
  const COLS = PHONE ? 8 : 10;  // fewer on phones
  const ROWS = PHONE ? 14 : 20; // fewer on phones, so each block is bigger
  const CLEAR_DELAY = 280; // ms the matched blocks glow/shrink before they are removed

  // Every piece is a square matrix; 1 = block. Each block gets its own number (1-9) when created.
  const SHAPES = [
    [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], // I
    [[1, 1], [1, 1]],                                         // O
    [[0, 1, 0], [1, 1, 1], [0, 0, 0]],                        // T
    [[0, 1, 1], [1, 1, 0], [0, 0, 0]],                        // S
    [[1, 1, 0], [0, 1, 1], [0, 0, 0]],                        // Z
    [[1, 0, 0], [1, 1, 1], [0, 0, 0]],                        // J
    [[0, 0, 1], [1, 1, 1], [0, 0, 0]],                        // L
  ];

  /* ---------- Page elements ---------- */
  const $ = (id) => document.getElementById(id);
  const gridEl = $("tetris-grid");
  gridEl.style.setProperty("--cols", COLS); // lets the CSS match the column count
  gridEl.style.setProperty("--rows", ROWS); // ...and the row count
  const nextEl = $("next-grid");
  const scoreEl = $("score");
  const levelEl = $("level");
  const clearedEl = $("cleared");
  const playBtn = $("play");
  const pauseBtn = $("pause");

  function buildGrid(el, cols, rows) {
    el.textContent = "";
    const cells = [];
    for (let i = 0; i < cols * rows; i++) {
      const d = document.createElement("div");
      el.appendChild(d);
      cells.push(d);
    }
    return cells;
  }

  const cells = buildGrid(gridEl, COLS, ROWS);
  const cellKeys = new Array(cells.length).fill("");
  const nextCells = nextEl ? buildGrid(nextEl, 4, 4) : [];
  const nextKeys = new Array(nextCells.length).fill("");

  // Overlay shown on the board for "ready", "paused" and "game over"
  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.innerHTML = "<h2></h2><p></p>";
  gridEl.parentElement.appendChild(overlay);

  function showOverlay(title, text) {
    overlay.querySelector("h2").textContent = title;
    overlay.querySelector("p").textContent = text;
    overlay.classList.add("show");
  }
  function hideOverlay() {
    overlay.classList.remove("show");
  }

  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

  /* ---------- Game state ---------- */
  let board = emptyBoard();
  let piece = null;
  let next = randomPiece();
  let clearing = new Set();
  let state = "idle"; // idle | playing | paused | resolving | over
  let score = 0, level = 1, cleared = 0;
  let generation = 0; // lets a restart cancel any clear animation still waiting
  let acc = 0, last = 0, dirty = true;

  function emptyBoard() {
    return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
  }

  function randomPiece() {
    const shape = SHAPES[rand(0, SHAPES.length - 1)];
    const m = shape.map((row) => row.map((v) => (v ? rand(1, 9) : 0)));
    const top = m.findIndex((row) => row.some(Boolean));
    return { m, x: Math.floor((COLS - m[0].length) / 2), y: -top };
  }

  function forEachBlock(m, fn) {
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (m[r][c]) fn(m[r][c], r, c);
      }
    }
  }

  function collide(m, x, y) {
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const fx = x + c, fy = y + r;
        if (fx < 0 || fx >= COLS || fy >= ROWS) return true;
        if (fy >= 0 && board[fy][fx]) return true;
      }
    }
    return false;
  }

  const rotateCW = (m) => m[0].map((_, c) => m.map((row) => row[c]).reverse());

  /* ---------- Drawing ---------- */
  function paint(el, keys, i, value, cls) {
    const key = value + "|" + cls;
    if (keys[i] === key) return; // nothing changed for this cell
    keys[i] = key;
    el.textContent = value || "";
    if (value) el.dataset.v = value; else delete el.dataset.v;
    el.className = cls;
  }

  function render() {
    const view = board.map((row) => row.slice());
    const ghost = new Set();

    if (piece && (state === "playing" || state === "paused")) {
      let gy = piece.y;
      while (!collide(piece.m, piece.x, gy + 1)) gy++;
      forEachBlock(piece.m, (v, r, c) => {
        const gyy = gy + r;
        if (gyy >= 0) ghost.add(gyy * COLS + piece.x + c);
        const fy = piece.y + r;
        if (fy >= 0) view[fy][piece.x + c] = v;
      });
    }

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const v = view[r][c];
        const cls = clearing.has(i) ? "clearing" : (!v && ghost.has(i)) ? "ghost" : "";
        paint(cells[i], cellKeys, i, v, cls);
      }
    }

    // Next-piece preview, centred in a 4x4 box
    if (nextCells.length) {
      let minR = 9, maxR = -1, minC = 9, maxC = -1;
      forEachBlock(next.m, (v, r, c) => {
        minR = Math.min(minR, r); maxR = Math.max(maxR, r);
        minC = Math.min(minC, c); maxC = Math.max(maxC, c);
      });
      const oy = Math.floor((4 - (maxR - minR + 1)) / 2) - minR;
      const ox = Math.floor((4 - (maxC - minC + 1)) / 2) - minC;
      const grid = Array.from({ length: 4 }, () => new Array(4).fill(0));
      forEachBlock(next.m, (v, r, c) => { grid[r + oy][c + ox] = v; });
      for (let i = 0; i < 16; i++) {
        paint(nextCells[i], nextKeys, i, grid[Math.floor(i / 4)][i % 4], "");
      }
    }

    scoreEl.textContent = "Score: " + score;
    if (levelEl) levelEl.textContent = level;
    if (clearedEl) clearedEl.textContent = cleared;
  }

  /* ---------- Rules ---------- */
  const dropInterval = () => Math.max(100, 800 - (level - 1) * 70);

  function spawn() {
    piece = next;
    next = randomPiece();
    return !collide(piece.m, piece.x, piece.y);
  }

  function lock() {
    let overTop = false;
    forEachBlock(piece.m, (v, r, c) => {
      const fy = piece.y + r;
      if (fy < 0) overTop = true; else board[fy][piece.x + c] = v;
    });
    piece = null;
    if (overTop) return endGame();
    resolve(1);
  }

  // Find touching blocks that add up to 10 and any full rows, remove them, drop what is above, repeat.
  function resolve(chain) {
    state = "resolving";
    const hit = new Set();
    let rows = 0;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = board[r][c];
        if (!v) continue;
        const right = c + 1 < COLS ? board[r][c + 1] : 0;
        const below = r + 1 < ROWS ? board[r + 1][c] : 0;
        if (right && v + right === 10) { hit.add(r * COLS + c); hit.add(r * COLS + c + 1); }
        if (below && v + below === 10) { hit.add(r * COLS + c); hit.add((r + 1) * COLS + c); }
      }
    }
    for (let r = 0; r < ROWS; r++) {
      if (board[r].every(Boolean)) {
        rows++;
        for (let c = 0; c < COLS; c++) hit.add(r * COLS + c);
      }
    }

    if (!hit.size) {
      state = "playing";
      acc = 0;
      if (!spawn()) endGame();
      dirty = true;
      return;
    }

    clearing = hit;
    dirty = true;
    const gen = generation;
    setTimeout(() => {
      if (gen !== generation) return; // game was restarted meanwhile
      hit.forEach((i) => { board[Math.floor(i / COLS)][i % COLS] = 0; });
      clearing = new Set();
      score += (hit.size * 10 + rows * 100) * chain;
      cleared += hit.size;
      level = 1 + Math.floor(cleared / 40);
      applyGravity();
      dirty = true;
      resolve(chain + 1);
    }, CLEAR_DELAY);
  }

  function applyGravity() {
    for (let c = 0; c < COLS; c++) {
      let write = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r][c]) {
          const v = board[r][c];
          board[r][c] = 0;
          board[write][c] = v;
          write--;
        }
      }
    }
  }

  function endGame() {
    state = "over";
    piece = null;
    playBtn.textContent = "Play again";
    pauseBtn.textContent = "Pause";
    showOverlay("Game over", "Final score: " + score);
    dirty = true;
  }

  function newGame() {
    generation++;
    board = emptyBoard();
    clearing = new Set();
    score = 0; level = 1; cleared = 0;
    next = randomPiece();
    spawn();
    state = "playing";
    acc = 0;
    playBtn.textContent = "Restart";
    pauseBtn.textContent = "Pause";
    hideOverlay();
    dirty = true;
  }

  /* ---------- Player actions ---------- */
  const playing = () => state === "playing";

  function move(dx) {
    if (!playing()) return;
    if (!collide(piece.m, piece.x + dx, piece.y)) { piece.x += dx; dirty = true; }
  }

  function rotate() {
    if (!playing()) return;
    const m = rotateCW(piece.m);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collide(m, piece.x + kick, piece.y)) {
        piece.m = m; piece.x += kick; dirty = true;
        return;
      }
    }
  }

  function softDrop() {
    if (!playing()) return;
    if (!collide(piece.m, piece.x, piece.y + 1)) {
      piece.y++; score += 1; acc = 0;
    } else {
      lock();
    }
    dirty = true;
  }

  function hardDrop() {
    if (!playing()) return;
    while (!collide(piece.m, piece.x, piece.y + 1)) { piece.y++; score += 2; }
    lock();
    dirty = true;
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseBtn.textContent = "Resume";
      showOverlay("Paused", "Press Resume or P to continue");
    } else if (state === "paused") {
      state = "playing";
      acc = 0;
      pauseBtn.textContent = "Pause";
      hideOverlay();
    }
    dirty = true;
  }

  /* ---------- Controls ---------- */
  function bind(btn, fn) {
    btn.addEventListener("click", () => { fn(); btn.blur(); }); // blur so Space doesn't re-press the button
  }
  bind(playBtn, newGame);
  bind(pauseBtn, togglePause);
  bind($("rotate"), rotate);
  bind($("left"), () => move(-1));
  bind($("right"), () => move(1));
  bind($("down"), softDrop);

  const keyActions = {
    ArrowLeft: () => move(-1),
    ArrowRight: () => move(1),
    ArrowDown: softDrop,
    ArrowUp: rotate,
    Space: hardDrop,
    KeyP: togglePause,
  };
  const repeatable = new Set(["ArrowLeft", "ArrowRight", "ArrowDown"]);

  document.addEventListener("keydown", (e) => {
    const action = keyActions[e.code];
    if (!action) return;
    e.preventDefault(); // stop the page from scrolling
    if (e.repeat && !repeatable.has(e.code)) return;
    action();
  });

  /* ---------- Main loop ---------- */
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = t - last;
    last = t;
    if (state === "playing") {
      acc += dt;
      if (acc >= dropInterval()) {
        acc = 0;
        if (!collide(piece.m, piece.x, piece.y + 1)) piece.y++; else lock();
        dirty = true;
      }
    }
    if (dirty) { dirty = false; render(); }
  }

  showOverlay("Tetris Sums", "Press Play to start");
  requestAnimationFrame(frame);
})();
