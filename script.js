const COLS = 10;
const ROWS = 20;
const EMPTY = 0;

const COLORS = {
  I: "#35e2ff",
  O: "#f0dc56",
  T: "#c774ff",
  S: "#5ee37d",
  Z: "#ff6b6b",
  J: "#6da3ff",
  L: "#ffb357"
};

const SHAPES = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]]
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]]
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]]
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]]
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]]
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]]
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]]
  ]
};

const gridEl = document.getElementById("grid");
const nextEl = document.getElementById("next");
const scoreEl = document.getElementById("score");
const linesEl = document.getElementById("lines");
const levelEl = document.getElementById("level");
const overlayEl = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayText = document.getElementById("overlay-text");
const restartBtn = document.getElementById("restart-btn");
const btnLeft = document.getElementById("btn-left");
const btnRight = document.getElementById("btn-right");
const btnRotate = document.getElementById("btn-rotate");
const btnSoft = document.getElementById("btn-soft");
const btnHard = document.getElementById("btn-hard");

let board = createBoard();
let current = null;
let nextPiece = randomPiece();
let dropTimer = 0;
let dropInterval = 900;
let score = 0;
let lines = 0;
let level = 1;
let lastTime = 0;
let running = true;

init();

function init() {
  renderEmptyGrid();
  renderMiniGrid();
  spawnPiece();
  document.addEventListener("keydown", handleKey);
  restartBtn.addEventListener("click", resetGame);
  wireTouchButtons();
  wireGestures();
  requestAnimationFrame(update);
}

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));
}

function renderEmptyGrid() {
  gridEl.innerHTML = "";
  for (let i = 0; i < ROWS * COLS; i += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    gridEl.appendChild(cell);
  }
}

function renderMiniGrid() {
  nextEl.innerHTML = "";
  for (let i = 0; i < 16; i += 1) {
    const cell = document.createElement("div");
    cell.className = "cell";
    nextEl.appendChild(cell);
  }
}

function randomPiece() {
  const keys = Object.keys(SHAPES);
  const type = keys[Math.floor(Math.random() * keys.length)];
  return {
    type,
    rotation: 0,
    positions: SHAPES[type][0].map(([x, y]) => ({ x, y }))
  };
}

function spawnPiece() {
  current = nextPiece;
  nextPiece = randomPiece();
  current.x = 3;
  current.y = 0;
  if (collides(current, board)) {
    endGame();
  }
  draw();
}

function collides(piece, grid) {
  const blocks = SHAPES[piece.type][piece.rotation];
  return blocks.some(([x, y]) => {
    const newX = x + piece.x;
    const newY = y + piece.y;
    return (
      newX < 0 ||
      newX >= COLS ||
      newY >= ROWS ||
      (newY >= 0 && grid[newY][newX] !== EMPTY)
    );
  });
}

function mergePiece() {
  const color = COLORS[current.type];
  SHAPES[current.type][current.rotation].forEach(([x, y]) => {
    const row = current.y + y;
    const col = current.x + x;
    if (row >= 0) {
      board[row][col] = color;
    }
  });
}

function clearLines() {
  let cleared = 0;
  board = board.filter(row => !row.every(cell => cell !== EMPTY));
  cleared = ROWS - board.length;
  while (board.length < ROWS) {
    board.unshift(Array(COLS).fill(EMPTY));
  }
  if (cleared > 0) {
    lines += cleared;
    const lineScore = [0, 100, 300, 500, 800][cleared] || cleared * 200;
    score += lineScore * level;
    level = 1 + Math.floor(lines / 10);
    dropInterval = Math.max(120, 900 - (level - 1) * 70);
    updateScore();
  }
}

function rotatePiece() {
  const prevRotation = current.rotation;
  current.rotation = (current.rotation + 1) % 4;

  // Try basic wall kicks by nudging horizontally.
  const offsets = [0, -1, 1, -2, 2];
  const valid = offsets.some(offset => {
    const shifted = { ...current, x: current.x + offset };
    if (!collides(shifted, board)) {
      current.x = shifted.x;
      return true;
    }
    return false;
  });

  if (!valid) {
    current.rotation = prevRotation;
  }
}

function move(dx, dy) {
  const moved = { ...current, x: current.x + dx, y: current.y + dy };
  if (!collides(moved, board)) {
    current = moved;
    return true;
  }
  return false;
}

function hardDrop() {
  while (move(0, 1)) {
    score += 2;
  }
  lockPiece();
}

function lockPiece() {
  mergePiece();
  clearLines();
  spawnPiece();
}

function update(time = 0) {
  if (!running) return;
  const delta = time - lastTime;
  lastTime = time;
  dropTimer += delta;

  if (dropTimer > dropInterval) {
    dropTimer = 0;
    if (!move(0, 1)) {
      lockPiece();
    }
    draw();
  }

  requestAnimationFrame(update);
}

function draw() {
  const cells = Array.from(gridEl.children);
  board.forEach((row, y) => {
    row.forEach((value, x) => {
      const idx = y * COLS + x;
      const cell = cells[idx];
      cell.style.background = value || "rgba(255,255,255,0.03)";
      cell.classList.toggle("filled", Boolean(value));
    });
  });

  // Draw current piece on top of board state.
  SHAPES[current.type][current.rotation].forEach(([x, y]) => {
    const drawX = current.x + x;
    const drawY = current.y + y;
    if (drawY >= 0) {
      const idx = drawY * COLS + drawX;
      const cell = cells[idx];
      cell.style.background = COLORS[current.type];
      cell.classList.add("filled");
    }
  });

  drawNext();
}

function drawNext() {
  const cells = Array.from(nextEl.children);
  cells.forEach(cell => {
    cell.style.background = "rgba(255,255,255,0.03)";
    cell.classList.remove("filled");
  });
  SHAPES[nextPiece.type][nextPiece.rotation].forEach(([x, y]) => {
    const idx = y * 4 + x;
    const cell = cells[idx];
    if (cell) {
      cell.style.background = COLORS[nextPiece.type];
      cell.classList.add("filled");
    }
  });
}

function updateScore() {
  scoreEl.textContent = score;
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function handleKey(event) {
  if (!running && event.key === "Enter") {
    resetGame();
    return;
  }
  if (!running) return;

  switch (event.key) {
    case "ArrowLeft":
      move(-1, 0);
      draw();
      break;
    case "ArrowRight":
      move(1, 0);
      draw();
      break;
    case "ArrowDown":
      if (move(0, 1)) {
        score += 1;
        updateScore();
      } else {
        lockPiece();
      }
      draw();
      break;
    case "ArrowUp":
      rotatePiece();
      draw();
      break;
    case " ":
      hardDrop();
      draw();
      break;
    default:
      break;
  }
}

function wireTouchButtons() {
  const press = (el, fn) => el.addEventListener("click", fn);
  press(btnLeft, () => {
    move(-1, 0);
    draw();
  });
  press(btnRight, () => {
    move(1, 0);
    draw();
  });
  press(btnRotate, () => {
    rotatePiece();
    draw();
  });
  press(btnSoft, () => {
    if (move(0, 1)) {
      score += 1;
      updateScore();
    } else {
      lockPiece();
    }
    draw();
  });
  press(btnHard, () => {
    hardDrop();
    draw();
  });
}

function wireGestures() {
  let startX = 0;
  let startY = 0;
  let moved = false;
  const threshold = 24;

  gridEl.addEventListener("touchstart", e => {
    if (!running) return;
    const touch = e.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
    moved = false;
  }, { passive: true });

  gridEl.addEventListener("touchmove", e => {
    if (!running) return;
    const touch = e.touches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > threshold) {
        move(1, 0);
        draw();
        moved = true;
        startX = touch.clientX;
      } else if (dx < -threshold) {
        move(-1, 0);
        draw();
        moved = true;
        startX = touch.clientX;
      }
    }
  }, { passive: true });

  gridEl.addEventListener("touchend", e => {
    if (!running) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (!moved && absX < threshold && absY < threshold) {
      rotatePiece();
      draw();
      return;
    }
    if (absY > absX && absY > threshold) {
      if (dy > 0) {
        hardDrop();
        draw();
      } else {
        rotatePiece();
        draw();
      }
    }
  }, { passive: true });
}

function endGame() {
  running = false;
  overlayTitle.textContent = "Game Over";
  overlayText.textContent = "Press Enter to restart";
  overlayEl.classList.remove("hidden");
}

function resetGame() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  dropInterval = 900;
  nextPiece = randomPiece();
  running = true;
  overlayEl.classList.add("hidden");
  updateScore();
  spawnPiece();
  draw();
  dropTimer = 0;
  lastTime = performance.now();
  requestAnimationFrame(update);
}

updateScore();
