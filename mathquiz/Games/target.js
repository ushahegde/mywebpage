'use strict';

/* ============================================================
   TARGET - the numbers challenge
   ============================================================ */

const SYMBOL = { '+': '+', '-': '−', '*': '×', '/': '÷', '(': '(', ')': ')' };
const BINARY = ['+', '-', '*', '/'];
const STORE_KEY = 'targetGameStats';

/* ---------- Game state ---------- */
let numbers = [];        // the five numbers on the tiles
let used = [];           // used[i] is true once tile i is in the calculation
let tokens = [];         // the calculation so far, one entry per tile / operator
let target = 0;          // the number the player is aiming for
let solution = '';       // one way of reaching the target (for "Show a solution")
let roundDone = false;   // true once solved or once the solution was revealed
let stats = loadStats();
let toastTimer = null;

/* ---------- Page elements ---------- */
const el = {
  target:      document.getElementById('target'),
  numbers:     document.getElementById('numbers'),
  answer:      document.getElementById('answer'),
  preview:     document.getElementById('progress'),
  stats:       document.getElementById('stats'),
  toast:       document.getElementById('toast'),
  dialog:      document.getElementById('dlg'),
  message:     document.getElementById('message'),
  detail:      document.getElementById('detail'),
  retryBtn:    document.getElementById('retrybutton'),
  solutionBtn: document.getElementById('solutionbutton'),
  newBtn:      document.getElementById('playagain'),
  tiles:       []
};

/* ============================================================
   Making a puzzle
   The target is built from the five numbers, so every puzzle
   is guaranteed to have at least one solution.
   ============================================================ */

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Join two pieces with an operator. Returns the new piece
// { value, text, prec } where prec says how "tight" the text binds:
// 3 = a plain number, 2 = multiply/divide, 1 = add/subtract.
function make(op, x, y) {
  const wrap = (item, needed) => (needed ? '(' + item.text + ')' : item.text);
  switch (op) {
    case '+':
      return { value: x.value + y.value, text: x.text + ' + ' + y.text, prec: 1 };
    case '-':
      return { value: x.value - y.value, text: x.text + ' − ' + wrap(y, y.prec === 1), prec: 1 };
    case '*':
      return { value: x.value * y.value, text: wrap(x, x.prec < 2) + ' × ' + wrap(y, y.prec < 2), prec: 2 };
    default: // '/'
      return { value: x.value / y.value, text: wrap(x, x.prec < 2) + ' ÷ ' + wrap(y, y.prec < 3), prec: 2 };
  }
}

// Combine two pieces using a randomly chosen operation that keeps
// everything a whole number above zero.
function combine(a, b) {
  const options = [];
  for (const [x, y] of [[a, b], [b, a]]) {
    options.push(['+', x, y]);
    if (x.value > y.value) options.push(['-', x, y]);
    if (x.value !== 1 && y.value !== 1) options.push(['*', x, y]);
    if (y.value !== 1 && x.value % y.value === 0) options.push(['/', x, y]);
  }
  const [op, x, y] = options[randInt(0, options.length - 1)];
  const piece = make(op, x, y);
  return piece.value > 2000 ? null : piece;
}

function randomExpression(nums) {
  const pool = nums.map(n => ({ value: n, text: String(n), prec: 3 }));
  while (pool.length > 1) {
    shuffle(pool);
    const merged = combine(pool.pop(), pool.pop());
    if (!merged) return null;
    pool.push(merged);
  }
  return pool[0];
}

function generatePuzzle() {
  for (let attempt = 0; attempt < 1000; attempt++) {
    const nums = [randInt(10, 30)];
    for (let i = 0; i < 4; i++) nums.push(randInt(2, 14));
    const result = randomExpression(nums);
    if (result && result.value >= 10 && result.value <= 999 && !nums.includes(result.value)) {
      return { nums: shuffle(nums), target: result.value, solution: result.text };
    }
  }
  // Practically never needed, but the game always has something to show.
  return { nums: [25, 8, 7, 3, 2], target: 223, solution: '25 × 8 + 7 × 3 + 2' };
}

/* ============================================================
   Calculating the player's answer (no eval needed)
   ============================================================ */

function evaluate(toks) {
  let pos = 0;

  function expr() {
    let v = term();
    while (pos < toks.length && (toks[pos].op === '+' || toks[pos].op === '-')) {
      const op = toks[pos++].op;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }

  function term() {
    let v = factor();
    while (pos < toks.length && (toks[pos].op === '*' || toks[pos].op === '/')) {
      const op = toks[pos++].op;
      const r = factor();
      if (op === '/') {
        if (r === 0) throw new Error("You can't divide by zero.");
        v = v / r;
      } else {
        v = v * r;
      }
    }
    return v;
  }

  function factor() {
    const t = toks[pos++];
    if (!t) throw new Error("Your calculation isn't finished yet.");
    if (t.type === 'num') return numbers[t.idx];
    if (t.op === '(') {
      const v = expr();
      const close = toks[pos++];
      if (!close || close.op !== ')') throw new Error('A bracket is not closed.');
      return v;
    }
    throw new Error("That calculation doesn't look right.");
  }

  const result = expr();
  if (pos < toks.length) throw new Error("That calculation doesn't look right.");
  return result;
}

function formatNumber(v) {
  return String(Math.round(v * 10000) / 10000);
}

/* ============================================================
   Building the calculation
   ============================================================ */

function endsWithValue(toks) {
  const t = toks[toks.length - 1];
  return !!t && (t.type === 'num' || t.op === ')');
}

function countOpen(toks) {
  let n = 0;
  for (const t of toks) {
    if (t.op === '(') n++;
    if (t.op === ')') n--;
  }
  return n;
}

function formatTokens(toks) {
  let s = '';
  toks.forEach((t, i) => {
    const prev = toks[i - 1];
    if (i > 0 && prev.op !== '(' && t.op !== ')') s += ' ';
    s += t.text;
  });
  return s;
}

function pickNumber(i) {
  if (used[i]) return;
  if (endsWithValue(tokens)) {
    return nudge('Choose an operator (+ − × ÷) before the next number.');
  }
  used[i] = true;
  tokens.push({ type: 'num', idx: i, text: String(numbers[i]) });
  render();
}

function pickOperator(op) {
  const hasValue = endsWithValue(tokens);
  if (op === '(') {
    if (hasValue) return nudge('Put an operator before an opening bracket.');
  } else if (op === ')') {
    if (!hasValue) return nudge('A closing bracket must come right after a number.');
    if (countOpen(tokens) === 0) return nudge('There is no open bracket to close.');
  } else if (!hasValue) {
    return nudge('Pick a number (or an opening bracket) first.');
  }
  tokens.push({ type: 'op', op: op, text: SYMBOL[op] });
  render();
}

function undo() {
  const t = tokens.pop();
  if (!t) return;
  if (t.type === 'num') used[t.idx] = false;
  render();
}

function clearAll() {
  tokens = [];
  used = numbers.map(() => false);
  render();
}

/* ============================================================
   Checking the answer
   ============================================================ */

function checkAnswer() {
  if (tokens.length === 0) {
    return nudge('Build a calculation first, using the number tiles.');
  }
  if (!endsWithValue(tokens) || countOpen(tokens) !== 0) {
    return nudge("Your calculation isn't finished yet.");
  }

  let value;
  try {
    value = evaluate(tokens);
  } catch (err) {
    return nudge(err.message);
  }

  const unused = used.filter(u => !u).length;
  if (unused > 0) {
    const more = unused + (unused === 1 ? ' more number' : ' more numbers');
    return nudge(Math.abs(value - target) < 1e-9
      ? 'That makes ' + target + ', but you still need to use ' + more + '.'
      : 'You still need to use ' + more + '.');
  }

  if (Math.abs(value - target) < 1e-9) {
    if (!roundDone) {
      roundDone = true;
      stats.solved++;
      stats.streak++;
      stats.best = Math.max(stats.best, stats.streak);
      saveStats();
      renderStats();
    }
    showDialog('Wonderful!!!', 'That is the correct answer!', ['new']);
  } else {
    showDialog('Not quite!',
      'Your calculation makes ' + formatNumber(value) + '. The target is ' + target + '.',
      ['retry', 'solution', 'new']);
  }
}

function showSolution() {
  roundDone = true;
  stats.streak = 0;
  saveStats();
  renderStats();
  showDialog('One way to do it', solution + ' = ' + target, ['new']);
}

/* ============================================================
   Screen updates
   ============================================================ */

function render() {
  el.answer.value = formatTokens(tokens);
  el.tiles.forEach((tile, i) => { tile.disabled = used[i]; });
  updatePreview();
}

// Shows what the calculation comes to so far.
function updatePreview() {
  const toks = tokens.slice();
  while (toks.length) {
    const last = toks[toks.length - 1];
    if (last.type === 'op' && last.op !== ')') toks.pop(); else break;
  }
  for (let i = countOpen(toks); i > 0; i--) toks.push({ type: 'op', op: ')', text: ')' });

  el.preview.textContent = '';
  if (toks.length === 0) return;
  try {
    const v = evaluate(toks);
    if (Number.isFinite(v)) el.preview.textContent = 'So far: ' + formatNumber(v);
  } catch (err) {
    /* not ready to calculate yet - show nothing */
  }
}

function renderTiles() {
  el.numbers.textContent = '';
  numbers.forEach((n, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'number';
    b.dataset.idx = i;
    b.textContent = n;
    b.setAttribute('aria-label', 'Number ' + n);
    el.numbers.appendChild(b);
  });
  el.tiles = Array.from(el.numbers.children);
}

function renderStats() {
  el.stats.textContent =
    'Solved: ' + stats.solved + '  ·  Streak: ' + stats.streak + '  ·  Best streak: ' + stats.best;
}

function nudge(message) {
  el.toast.textContent = message;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2400);
}

function showDialog(title, detail, buttons) {
  el.message.textContent = title;
  el.detail.textContent = detail;
  el.retryBtn.hidden = !buttons.includes('retry');
  el.solutionBtn.hidden = !buttons.includes('solution');
  el.newBtn.hidden = !buttons.includes('new');
  if (!el.dialog.open) el.dialog.showModal();
}

function closeDialog() {
  if (el.dialog.open) el.dialog.close();
}

/* ============================================================
   Saved scores (kept in the browser, never required)
   ============================================================ */

function loadStats() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if (s && Number.isFinite(s.solved) && Number.isFinite(s.streak) && Number.isFinite(s.best)) return s;
  } catch (err) { /* ignore */ }
  return { solved: 0, streak: 0, best: 0 };
}

function saveStats() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(stats));
  } catch (err) { /* ignore */ }
}

/* ============================================================
   Starting a game and listening for input
   ============================================================ */

function newGame(isFirst) {
  // Skipping a puzzle you haven't finished ends your streak.
  if (!isFirst && !roundDone && stats.streak > 0) {
    stats.streak = 0;
    saveStats();
  }
  const puzzle = generatePuzzle();
  numbers = puzzle.nums;
  target = puzzle.target;
  solution = puzzle.solution;
  used = numbers.map(() => false);
  tokens = [];
  roundDone = false;

  closeDialog();
  el.target.textContent = target;
  renderTiles();
  render();
  renderStats();
}

function onClick(e) {
  const btn = e.target.closest('button');
  if (!btn) return;
  const action = btn.dataset.action;

  if (btn.dataset.idx !== undefined) pickNumber(Number(btn.dataset.idx));
  else if (btn.dataset.op) pickOperator(btn.dataset.op);
  else if (action === 'check') checkAnswer();
  else if (action === 'undo') undo();
  else if (action === 'clear') clearAll();
  else if (action === 'retry') { clearAll(); closeDialog(); }
  else if (action === 'solution') showSolution();
  else if (action === 'new') newGame();

  if (e.detail > 0) btn.blur();   // after a mouse click, let Enter mean "Check"
}

function onKey(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || el.dialog.open) return;
  const key = e.key;

  if (/^[1-5]$/.test(key)) {
    pickNumber(Number(key) - 1);
  } else if (key === 'x' || key === 'X' || key === '*') {
    pickOperator('*');
  } else if ('+-/()'.includes(key)) {
    e.preventDefault();
    pickOperator(key);
  } else if (key === 'Backspace') {
    e.preventDefault();
    undo();
  } else if (key === 'Escape') {
    clearAll();
  } else if (key === 'Enter' && document.activeElement === document.body) {
    e.preventDefault();
    checkAnswer();
  }
}

function init() {
  el.dialog.addEventListener('click', e => {
    if (e.target === el.dialog) closeDialog();   // click outside the box
  });
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', onKey);
  newGame(true);
}

init();
