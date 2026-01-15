const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const speedEl = document.getElementById("speed");
const toastEl = document.getElementById("toast");

const GRID = 21;                 // 21x21
const CELL = canvas.width / GRID;

let snake, dir, nextDir, food, timer, running, paused, score, best;

function loadBest() {
  best = Number(localStorage.getItem("snakeBest") || 0);
  bestEl.textContent = best;
}
function saveBest() {
  localStorage.setItem("snakeBest", String(best));
}

function showToast(msg) { toastEl.textContent = msg; }

function reset() {
  snake = [{x:10,y:10},{x:9,y:10},{x:8,y:10}];
  dir = {x:1,y:0};
  nextDir = dir;
  score = 0;
  running = true;
  paused = false;
  scoreEl.textContent = score;
  spawnFood();
  showToast("Go ! ⬅️⬆️⬇️➡️ — Space pour pause");
  restartLoop();
  draw();
}

function spawnFood() {
  while (true) {
    const f = { x: Math.floor(Math.random()*GRID), y: Math.floor(Math.random()*GRID) };
    const hit = snake.some(s => s.x === f.x && s.y === f.y);
    if (!hit) { food = f; return; }
  }
}

function restartLoop() {
  if (timer) clearInterval(timer);
  const ms = Number(speedEl.value);
  timer = setInterval(tick, ms);
}

speedEl.addEventListener("change", () => {
  restartLoop();
  showToast("Vitesse changée ⚡");
});

function tick() {
  if (!running || paused) return;

  dir = nextDir;

  const head = snake[0];
  const newHead = { x: head.x + dir.x, y: head.y + dir.y };

  // murs (collision)
  if (newHead.x < 0 || newHead.x >= GRID || newHead.y < 0 || newHead.y >= GRID) {
    return gameOver();
  }

  // collision avec soi-même
  if (snake.some((s, idx) => idx !== 0 && s.x === newHead.x && s.y === newHead.y)) {
    return gameOver();
  }

  snake.unshift(newHead);

  // manger
  if (newHead.x === food.x && newHead.y === food.y) {
    score++;
    scoreEl.textContent = score;
    if (score > best) { best = score; bestEl.textContent = best; saveBest(); }
    spawnFood();
    // petit boost visuel
    flash();
  } else {
    snake.pop();
  }

  draw();
}

function gameOver() {
  running = false;
  showToast(`💀 Game Over — Score : ${score} (R pour rejouer)`);
  draw(true);
}

function flash() {
  canvas.style.filter = "brightness(1.15)";
  setTimeout(() => canvas.style.filter = "none", 90);
}

function draw(gameOver=false) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // grille subtile
  ctx.globalAlpha = 0.12;
  for (let i = 0; i <= GRID; i++) {
    ctx.beginPath();
    ctx.moveTo(i*CELL, 0); ctx.lineTo(i*CELL, canvas.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i*CELL); ctx.lineTo(canvas.width, i*CELL);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // food
  drawCell(food.x, food.y, "rgba(56,189,248,.95)", true);

  // snake
  snake.forEach((s, idx) => {
    const isHead = idx === 0;
    drawCell(s.x, s.y, isHead ? "rgba(34,197,94,.98)" : "rgba(34,197,94,.75)", isHead);
  });

  if (paused) {
    overlay("⏸ Pause");
  } else if (gameOver) {
    overlay("💀 Game Over");
  }
}

function overlay(text) {
  ctx.fillStyle = "rgba(0,0,0,.45)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "white";
  ctx.font = "700 36px ui-sans-serif, system-ui";
  ctx.textAlign = "center";
  ctx.fillText(text, canvas.width/2, canvas.height/2);
  ctx.font = "500 14px ui-sans-serif, system-ui";
  ctx.fillText("Space = pause | R = restart", canvas.width/2, canvas.height/2 + 28);
}

function drawCell(x, y, fill, glow=false) {
  const px = x*CELL, py = y*CELL;
  const r = 8;

  if (glow) {
    ctx.shadowColor = fill;
    ctx.shadowBlur = 18;
  } else {
    ctx.shadowBlur = 0;
  }

  ctx.fillStyle = fill;
  roundRect(px+2, py+2, CELL-4, CELL-4, r);
  ctx.fill();

  ctx.shadowBlur = 0;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.arcTo(x+w, y, x+w, y+h, r);
  ctx.arcTo(x+w, y+h, x, y+h, r);
  ctx.arcTo(x, y+h, x, y, r);
  ctx.arcTo(x, y, x+w, y, r);
  ctx.closePath();
}

document.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();

  // pause
  if (k === " " || k === "spacebar") {
    paused = !paused;
    showToast(paused ? "⏸ Pause" : "▶️ Reprise");
    draw();
    return;
  }

  // restart
  if (k === "r") {
    reset();
    return;
  }

  // directions (anti demi-tour)
  const map = {
    arrowup: {x:0,y:-1},
    arrowdown: {x:0,y:1},
    arrowleft: {x:-1,y:0},
    arrowright: {x:1,y:0},
  };
  if (!map[k]) return;

  const nd = map[k];
  // empêcher demi-tour
  if (nd.x === -dir.x && nd.y === -dir.y) return;

  nextDir = nd;
});

loadBest();
reset();
