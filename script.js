const zones = [
  { x: 25, y: 20, keeperX: 27, keeperY: 31, dive: "dive-left" },
  { x: 50, y: 20, keeperX: 50, keeperY: 30, dive: "" },
  { x: 75, y: 20, keeperX: 73, keeperY: 31, dive: "dive-right" },
  { x: 25, y: 38, keeperX: 29, keeperY: 44, dive: "dive-left" },
  { x: 50, y: 38, keeperX: 50, keeperY: 45, dive: "" },
  { x: 75, y: 38, keeperX: 71, keeperY: 44, dive: "dive-right" }
];

const keyMap = {
  q: 0,
  w: 1,
  e: 2,
  a: 3,
  s: 4,
  d: 5
};

const state = {
  active: false,
  acceptingSave: false,
  score: 0,
  streak: 0,
  lives: 3,
  shot: 0,
  currentZone: 0,
  speed: 1350,
  animationFrame: null,
  shotStartedAt: 0
};

const pitch = document.getElementById("pitch");
const ball = document.getElementById("ball");
const keeper = document.getElementById("keeper");
const message = document.getElementById("message");
const startButton = document.getElementById("startButton");
const scoreEl = document.getElementById("score");
const streakEl = document.getElementById("streak");
const livesEl = document.getElementById("lives");
const bestEl = document.getElementById("best");
const saveZones = [...document.querySelectorAll(".save-zone")];
const zoneKeys = [...document.querySelectorAll(".zone-key")];

bestEl.textContent = localStorage.getItem("goalkeeperBest") || "0";

function updateStats() {
  scoreEl.textContent = state.score;
  streakEl.textContent = state.streak;
  livesEl.textContent = state.lives;
}

function resetKeeper() {
  keeper.className = "keeper";
  keeper.style.setProperty("--keeper-x", "50%");
  keeper.style.setProperty("--keeper-y", "48%");
}

function setBallPosition(x, y, scale = 1) {
  ball.style.setProperty("--x", `${x}%`);
  ball.style.setProperty("--y", `${y}%`);
  ball.style.setProperty("--ball-scale", scale);
}

function showMessage(title, body, buttonText) {
  message.querySelector("h1").textContent = title;
  message.querySelector("p").textContent = body;
  startButton.textContent = buttonText;
  message.classList.remove("hidden");
}

function hideMessage() {
  message.classList.add("hidden");
}

function startGame() {
  state.active = true;
  state.acceptingSave = false;
  state.score = 0;
  state.streak = 0;
  state.lives = 3;
  state.shot = 0;
  state.speed = 1350;
  updateStats();
  resetKeeper();
  hideMessage();
  queueShot(450);
}

function queueShot(delay = 700) {
  window.clearTimeout(state.nextShot);
  state.nextShot = window.setTimeout(takeShot, delay);
}

function takeShot() {
  if (!state.active) return;

  resetKeeper();
  clearZoneFlash();
  state.acceptingSave = true;
  state.shot += 1;
  state.currentZone = pickZone();
  state.shotStartedAt = performance.now();
  ball.classList.add("in-flight");
  setBallPosition(50, 74, 0.86);
  flyBall();
}

function pickZone() {
  const previous = state.currentZone;
  let next = Math.floor(Math.random() * zones.length);
  if (state.shot > 1 && next === previous) {
    next = (next + 1 + Math.floor(Math.random() * 5)) % zones.length;
  }
  return next;
}

function flyBall(now = performance.now()) {
  const target = zones[state.currentZone];
  const progress = Math.min((now - state.shotStartedAt) / state.speed, 1);
  const ease = progress * progress * (3 - 2 * progress);
  const x = 50 + (target.x - 50) * ease;
  const y = 74 + (target.y - 74) * ease;
  const scale = 0.86 + ease * 0.54;

  setBallPosition(x, y, scale);

  if (progress < 1 && state.acceptingSave) {
    state.animationFrame = requestAnimationFrame(flyBall);
    return;
  }

  if (state.acceptingSave) {
    miss();
  }
}

function attemptSave(zone) {
  if (!state.active || !state.acceptingSave) return;

  state.acceptingSave = false;
  cancelAnimationFrame(state.animationFrame);
  moveKeeper(zone);

  if (zone === state.currentZone) {
    save(zone);
  } else {
    miss(zone);
  }
}

function moveKeeper(zone) {
  const target = zones[zone];
  keeper.style.setProperty("--keeper-x", `${target.keeperX}%`);
  keeper.style.setProperty("--keeper-y", `${target.keeperY}%`);
  if (target.dive) keeper.classList.add(target.dive);
}

function save(zone) {
  const target = zones[state.currentZone];
  setBallPosition(target.x, target.y, 1.32);
  state.streak += 1;
  state.score += 10 + Math.min(state.streak, 10) * 2;
  state.speed = Math.max(620, state.speed - 38);
  updateStats();
  flashZone(zone, "flash-save");
  pulse(scoreEl);
  queueShot(540);
}

function miss(chosenZone) {
  const target = zones[state.currentZone];
  setBallPosition(target.x, target.y, 1.38);
  state.lives -= 1;
  state.streak = 0;
  updateStats();
  flashZone(state.currentZone, "flash-goal");
  shakePitch();

  if (typeof chosenZone === "number") {
    flashZone(chosenZone, "flash-goal");
  }

  if (state.lives <= 0) {
    endGame();
    return;
  }

  state.speed = Math.max(660, state.speed - 18);
  queueShot(760);
}

function endGame() {
  state.active = false;
  state.acceptingSave = false;
  ball.classList.remove("in-flight");
  const best = Math.max(Number(localStorage.getItem("goalkeeperBest") || 0), state.score);
  localStorage.setItem("goalkeeperBest", String(best));
  bestEl.textContent = best;
  showMessage("Full Time", `You finished with ${state.score} points. Best score: ${best}.`, "Play Again");
}

function flashZone(zone, className) {
  saveZones[zone].classList.add(className);
  window.setTimeout(() => saveZones[zone].classList.remove(className), 260);
}

function clearZoneFlash() {
  saveZones.forEach((zone) => zone.classList.remove("flash-save", "flash-goal"));
}

function pulse(element) {
  element.classList.remove("pop");
  void element.offsetWidth;
  element.classList.add("pop");
}

function shakePitch() {
  pitch.classList.remove("shake");
  void pitch.offsetWidth;
  pitch.classList.add("shake");
}

saveZones.forEach((zone) => {
  zone.addEventListener("click", () => attemptSave(Number(zone.dataset.zone)));
});

zoneKeys.forEach((key) => {
  key.addEventListener("click", () => attemptSave(Number(key.dataset.zone)));
});

window.addEventListener("keydown", (event) => {
  const zone = keyMap[event.key.toLowerCase()];
  if (zone !== undefined) {
    event.preventDefault();
    attemptSave(zone);
  }
});

startButton.addEventListener("click", startGame);
updateStats();
setBallPosition(50, 74, 0.9);
