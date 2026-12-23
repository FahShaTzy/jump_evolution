import { VERSIONS } from './versions.js';
import { PlatformerGame } from './game.js';
import { EvolutionScene } from './scene.js';

const params = new URLSearchParams(window.location.search);
const startV = parseInt(params.get('v') || '1', 10) || 1;
const autoParam = params.get('auto') === '1';

const appEl = document.getElementById('app');
const versionNumEl = document.getElementById('version-num');
const versionLabelEl = document.getElementById('version-label');
const progressBarEl = document.getElementById('progress-bar');
const coinsValEl = document.getElementById('coins-val');
const jumpsValEl = document.getElementById('jumps-val');
const maxBannerEl = document.getElementById('max-banner');
const finaleCaptionEl = document.getElementById('finale-caption');
const finaleRestartBtn = document.getElementById('finale-restart');
const flashEl = document.getElementById('flash');

const gameoverEl = document.getElementById('gameover');
const goVersionEl = document.getElementById('go-version');
const goJumpsEl = document.getElementById('go-jumps');
const goCoinsEl = document.getElementById('go-coins');
const goRestartBtn = document.getElementById('go-restart');

const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnAuto = document.getElementById('btn-auto');
const btnRestart = document.getElementById('btn-restart');

// Build clickable 20-segment progress bar
const segs = [];
for (let i = 1; i <= 20; i++) {
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.title = `Version ${i}: ${VERSIONS[i - 1].label}`;
  seg.addEventListener('click', (e) => {
    e.stopPropagation();
    game.setVersion(i);
  });
  progressBarEl.appendChild(seg);
  segs.push(seg);
}

const game = new PlatformerGame(startV);
game.autoPlay = autoParam;
const evoScene = new EvolutionScene(appEl, game);

function updateHUD(v, pulse = false) {
  const meta = VERSIONS[v - 1] || VERSIONS[0];
  versionNumEl.textContent = String(v);
  versionNumEl.classList.toggle('is-max', v >= 20);
  versionLabelEl.textContent = meta.label;
  coinsValEl.textContent = String(game.coins);
  jumpsValEl.textContent = String(game.jumps);
  maxBannerEl.classList.toggle('show', v >= 20);

  segs.forEach((seg, idx) => {
    seg.classList.toggle('active', idx < v);
  });

  if (pulse) {
    versionNumEl.classList.remove('pop');
    void versionNumEl.offsetWidth;
    versionNumEl.classList.add('pop');
    setTimeout(() => versionNumEl.classList.remove('pop'), 240);

    flashEl.classList.add('pulse');
    requestAnimationFrame(() => flashEl.classList.remove('pulse'));
  }

  btnAuto.textContent = game.autoPlay ? 'Auto: ON' : 'Auto';
}

game.onVersionChange = (v) => {
  evoScene.applyVersion(v);
  updateHUD(v, true);
};

game.onJump = () => {
  jumpsValEl.textContent = String(game.jumps);
};

game.onCoin = () => {
  coinsValEl.textContent = String(game.coins);
};

game.onGameOver = () => {
  goVersionEl.textContent = String(game.version);
  goJumpsEl.textContent = String(game.jumps);
  goCoinsEl.textContent = String(game.coins);
  gameoverEl.classList.add('show');
};

function doRestart() {
  gameoverEl.classList.remove('show');
  document.body.classList.remove('cinematic');
  finaleCaptionEl.classList.remove('show');
  game.reset(1);
  updateHUD(game.version, false);
}

// Initial HUD paint
updateHUD(game.version, false);

// Controls: keyboard
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (!e.repeat) {
      if (game.state === 'gameover') doRestart();
      else game.triggerJump();
    }
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    game.keys.right = true;
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    game.keys.left = true;
  } else if (e.code === 'BracketLeft') {
    game.setVersion(game.version - 1);
  } else if (e.code === 'BracketRight') {
    game.setVersion(game.version + 1);
  } else if (e.code === 'KeyR') {
    doRestart();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    game.keys.right = false;
  } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    game.keys.left = false;
  }
});

// Controls: click / tap anywhere on canvas to jump!
evoScene.renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  if (game.state === 'playing') {
    game.triggerJump();
  }
});

// Buttons
btnPrev.addEventListener('click', (e) => { e.stopPropagation(); game.setVersion(game.version - 1); });
btnNext.addEventListener('click', (e) => { e.stopPropagation(); game.setVersion(game.version + 1); });
btnRestart.addEventListener('click', (e) => { e.stopPropagation(); doRestart(); });
goRestartBtn.addEventListener('click', (e) => { e.stopPropagation(); doRestart(); });
finaleRestartBtn.addEventListener('click', (e) => { e.stopPropagation(); doRestart(); });
btnAuto.addEventListener('click', (e) => {
  e.stopPropagation();
  game.autoPlay = !game.autoPlay;
  if (!game.autoPlay) {
    game.keys.left = false;
    game.keys.right = false;
  }
  updateHUD(game.version, false);
});

// Resize
window.addEventListener('resize', () => {
  evoScene.resize(window.innerWidth, window.innerHeight);
});

// Debug / showcase hooks
window.__game = {
  get state() { return game.state; },
  get version() { return game.version; },
  get score() { return game.jumps; },
  get coins() { return game.coins; },
  get x() { return game.player.x; },
  get y() { return game.player.y; },
  get finale() { return game.finale; },
  get finaleT() { return evoScene.finaleT; },
  setVersion(n) { game.setVersion(n); },
  jump() { return game.triggerJump(); },
  restart() { doRestart(); },
  setAuto(on) { game.autoPlay = !!on; updateHUD(game.version, false); },
};

// Fixed-clamped animation loop
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  game.update(dt);
  evoScene.update(dt);
  document.body.classList.toggle('cinematic', game.finale);
  finaleCaptionEl.classList.toggle('show', game.finale && evoScene.finaleT > 5.8);
}
requestAnimationFrame(loop);
