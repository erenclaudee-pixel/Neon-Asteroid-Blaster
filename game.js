// ==========================================
//  NEON ASTEROID BLASTER – game.js
//  PWA Final Project · ITST 304
// ==========================================

// ─── STATE ───────────────────────────────
let currentUser = null;
let deferredInstallPrompt = null;
const keyState = {};

// ─── STORAGE HELPERS ─────────────────────
function getUsers() { return JSON.parse(localStorage.getItem('nab_users') || '{}'); }
function saveUsers(u) { localStorage.setItem('nab_users', JSON.stringify(u)); }
function getUserData(name) {
  const u = getUsers(); return u[name] || { password: '', highScore: 0, bestStage: 0 };
}
function saveUserData(name, data) {
  const u = getUsers(); u[name] = data; saveUsers(u);
}

// ─── TOAST ───────────────────────────────
function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

// ─── AUTH ────────────────────────────────
function showTab(tab) {
  document.getElementById('login-form').style.display = tab === 'login' ? '' : 'none';
  document.getElementById('register-form').style.display = tab === 'register' ? '' : 'none';
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  setAuthMessage('', '');
}

function setAuthMessage(msg, type) {
  const el = document.getElementById('auth-message');
  el.textContent = msg;
  el.className = 'auth-message' + (type ? ' ' + type : '');
}

function login() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  if (!username || !password) { setAuthMessage('Please fill in all fields.', 'error'); return; }
  const users = getUsers();
  if (!users[username]) { setAuthMessage('User not found. Please register.', 'error'); return; }
  if (users[username].password !== btoa(password)) { setAuthMessage('Incorrect password.', 'error'); return; }
  currentUser = username;
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
  setAuthMessage('', '');
  goToStages();
  showToast(`Welcome back, ${username}! 🚀`);
}

function register() {
  const username = document.getElementById('reg-username').value.trim();
  const password = document.getElementById('reg-password').value;
  if (!username || !password) { setAuthMessage('Please fill in all fields.', 'error'); return; }
  if (username.length < 3) { setAuthMessage('Username must be at least 3 characters.', 'error'); return; }
  if (password.length < 4) { setAuthMessage('Password must be at least 4 characters.', 'error'); return; }
  const users = getUsers();
  if (users[username]) { setAuthMessage('Username already taken.', 'error'); return; }
  users[username] = { password: btoa(password), highScore: 0, bestStage: 0 };
  saveUsers(users);
  setAuthMessage('Account created! Please login.', 'success');
  showTab('login');
  document.getElementById('login-username').value = username;
  showToast('Account created! 🎉');
}

function logout() {
  currentUser = null;
  if (gameLoop) { cancelAnimationFrame(gameLoop); gameLoop = null; }
  gameRunning = false;
  showScreen('menu-screen');
  updateHighscorePreview();
}

// ─── SCREENS ─────────────────────────────
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function goToStages() {
  if (!currentUser) { showScreen('menu-screen'); return; }
  const data = getUserData(currentUser);
  document.getElementById('player-name-display').textContent = `👾 ${currentUser}`;
  document.getElementById('player-score-display').textContent = `🏆 ${data.highScore}`;
  buildStagesGrid(data.bestStage);
  showScreen('stage-screen');
}

// ─── STAGES DEFINITION ───────────────────
const STAGES = [
  { name: 'Nebula',      emoji: '🌌', asteroids: 4,  speed: 1.2, fireRate: 800,  lives: 3 },
  { name: 'Void',        emoji: '⚫', asteroids: 6,  speed: 1.5, fireRate: 720,  lives: 3 },
  { name: 'Comet Belt',  emoji: '☄️', asteroids: 8,  speed: 1.8, fireRate: 650,  lives: 3 },
  { name: 'Dark Matter', emoji: '🌑', asteroids: 10, speed: 2.1, fireRate: 580,  lives: 2 },
  { name: 'Supernova',   emoji: '💥', asteroids: 12, speed: 2.4, fireRate: 500,  lives: 2 },
  { name: 'Black Hole',  emoji: '🕳️', asteroids: 15, speed: 2.8, fireRate: 420,  lives: 2 },
  { name: 'Galactic',    emoji: '🌠', asteroids: 18, speed: 3.2, fireRate: 380,  lives: 1 },
  { name: 'Infinity',    emoji: '∞',  asteroids: 22, speed: 3.6, fireRate: 320,  lives: 1 },
];

function buildStagesGrid(bestStage) {
  const grid = document.getElementById('stages-grid');
  grid.innerHTML = '';
  STAGES.forEach((s, i) => {
    const unlocked = i <= bestStage;
    const completed = i < bestStage;
    const card = document.createElement('div');
    card.className = 'stage-card' + (!unlocked ? ' locked' : '') + (completed ? ' completed' : '');
    const data = getUserData(currentUser);
    const stageBest = data['stageBest_' + i] || 0;
    const stars = getStars(stageBest, i);
    card.innerHTML = `
      <div class="${unlocked ? 'stage-emoji' : 'stage-lock'}">${unlocked ? s.emoji : '🔒'}</div>
      <div class="stage-num">${i + 1}</div>
      <div class="stage-name">${s.name}</div>
      ${unlocked ? `<div class="stage-stars">${stars}</div>` : ''}
      ${unlocked && stageBest ? `<div class="stage-best">${stageBest}</div>` : ''}
    `;
    if (unlocked) {
      card.onclick = () => startGame(i);
      card.setAttribute('id', `stage-card-${i}`);
    }
    grid.appendChild(card);
  });
}

function getStars(score, stageIdx) {
  if (!score) return '☆☆☆';
  const thresholds = [200, 500, 1000];
  const mult = stageIdx + 1;
  const filled = score >= thresholds[2] * mult ? 3 : score >= thresholds[1] * mult ? 2 : score >= thresholds[0] * mult ? 1 : 0;
  return '★'.repeat(filled) + '☆'.repeat(3 - filled);
}

// ─── GAME ENGINE ─────────────────────────
let canvas, ctx;
let gameRunning = false, gamePaused = false, gameLoop = null;
let score = 0, lives = 3, stageIdx = 0;
let ship, bullets = [], asteroids = [], particles = [], stars = [], powerups = [];
let lastBulletTime = 0, asteroidTimer = 0, powerupTimer = 0;
let stageConfig, levelCleared = false;
let asteroidsDestroyed = 0, asteroidsNeeded = 20;

function initCanvas() {
  canvas = document.getElementById('game-canvas');
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  if (!canvas) return;
  const hud = document.getElementById('game-hud');
  const ctrl = document.getElementById('mobile-controls');
  const hudH = hud?.offsetHeight || 56;
  const ctrlH = (window.innerWidth < 768) ? 175 : 0;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight - hudH - ctrlH;
}

function startGame(stage) {
  stageIdx = stage;
  stageConfig = STAGES[stage];
  score = 0; lives = stageConfig.lives;
  bullets = []; asteroids = []; particles = []; powerups = [];
  asteroidsDestroyed = 0;
  asteroidsNeeded = stageConfig.asteroids * 5;
  levelCleared = false;
  gamePaused = false;
  gameRunning = true;

  showScreen('game-screen');
  document.getElementById('hud-stage').textContent = stage + 1;
  updateHUD();

  if (!canvas) initCanvas();
  else resizeCanvas();

  // Generate background stars
  stars = [];
  for (let i = 0; i < 80; i++) {
    stars.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3, blink: Math.random() });
  }

  // Ship
  ship = { x: canvas.width / 2, y: canvas.height / 2, angle: -Math.PI / 2,
    vx: 0, vy: 0, r: 18, thrusting: false, invincible: 0 };

  if (gameLoop) cancelAnimationFrame(gameLoop);
  gameLoop = requestAnimationFrame(tick);
}

// ─── PAUSE ───────────────────────────────
let pauseOverlay = null;
function togglePause() {
  gamePaused = !gamePaused;
  if (!pauseOverlay) {
    pauseOverlay = document.createElement('div');
    pauseOverlay.id = 'pause-overlay';
    pauseOverlay.innerHTML = `<h2>⏸ PAUSED</h2>
      <button class="btn-primary" style="width:200px" onclick="togglePause()">▶ RESUME</button>
      <button class="btn-secondary" style="width:200px" onclick="endGame(false, true)">🏠 QUIT</button>`;
    document.body.appendChild(pauseOverlay);
  }
  pauseOverlay.classList.toggle('visible', gamePaused);
  if (!gamePaused) { gameLoop = requestAnimationFrame(tick); }
}

// ─── MAIN TICK ───────────────────────────
let lastTime = 0;
function tick(timestamp) {
  if (!gameRunning || gamePaused) return;
  const dt = Math.min((timestamp - lastTime) / 16.67, 3);
  lastTime = timestamp;

  update(dt, timestamp);
  draw();
  gameLoop = requestAnimationFrame(tick);
}

// ─── UPDATE ──────────────────────────────
function update(dt, timestamp) {
  // Ship rotation & thrust
  if (keyState['ArrowLeft'])  ship.angle -= 0.065 * dt;
  if (keyState['ArrowRight']) ship.angle += 0.065 * dt;
  ship.thrusting = keyState['ArrowUp'] || keyState['ArrowDown'];
  if (keyState['ArrowUp'])   { ship.vx += Math.cos(ship.angle)*0.28*dt; ship.vy += Math.sin(ship.angle)*0.28*dt; }
  if (keyState['ArrowDown']) { ship.vx -= Math.cos(ship.angle)*0.12*dt; ship.vy -= Math.sin(ship.angle)*0.12*dt; }

  // Speed cap & friction
  const spd = Math.hypot(ship.vx, ship.vy);
  if (spd > 7) { ship.vx = ship.vx/spd*7; ship.vy = ship.vy/spd*7; }
  ship.vx *= 0.985; ship.vy *= 0.985;

  // Move ship
  ship.x = (ship.x + ship.vx * dt + canvas.width)  % canvas.width;
  ship.y = (ship.y + ship.vy * dt + canvas.height) % canvas.height;
  if (ship.invincible > 0) ship.invincible -= dt;

  // Auto-fire
  if ((keyState[' '] || keyState['Enter']) && timestamp - lastBulletTime > stageConfig.fireRate) {
    bullets.push({ x: ship.x + Math.cos(ship.angle)*ship.r, y: ship.y + Math.sin(ship.angle)*ship.r,
      vx: Math.cos(ship.angle)*9, vy: Math.sin(ship.angle)*9, life: 60 });
    lastBulletTime = timestamp;
  }

  // Spawn asteroids
  asteroidTimer -= dt;
  if (asteroidTimer <= 0 && asteroids.length < stageConfig.asteroids && asteroidsDestroyed < asteroidsNeeded) {
    spawnAsteroid();
    asteroidTimer = 60 / stageConfig.asteroids;
  }

  // Spawn powerups
  powerupTimer -= dt;
  if (powerupTimer <= 0) { spawnPowerup(); powerupTimer = 400 + Math.random()*300; }

  // Update bullets
  bullets = bullets.filter(b => {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    b.x = (b.x + canvas.width)  % canvas.width;
    b.y = (b.y + canvas.height) % canvas.height;
    return b.life > 0;
  });

  // Update asteroids & collision
  asteroids.forEach(a => {
    a.x = (a.x + a.vx * dt + canvas.width)  % canvas.width;
    a.y = (a.y + a.vy * dt + canvas.height) % canvas.height;
    a.angle += a.spin * dt;
  });

  // Bullet-asteroid collision
  for (let bi = bullets.length - 1; bi >= 0; bi--) {
    for (let ai = asteroids.length - 1; ai >= 0; ai--) {
      const b = bullets[bi], a = asteroids[ai];
      if (!b || !a) continue;
      if (Math.hypot(b.x - a.x, b.y - a.y) < a.r) {
        explode(a); bullets.splice(bi, 1);
        if (a.r > 28) {
          // Split
          for (let s = 0; s < 2; s++) {
            const spdBoost = stageConfig.speed * (1 + Math.random());
            const ang = Math.random() * Math.PI * 2;
            asteroids.push({ x: a.x, y: a.y, r: a.r * 0.55,
              vx: Math.cos(ang)*spdBoost, vy: Math.sin(ang)*spdBoost,
              angle: 0, spin: (Math.random()-0.5)*0.06, hp: 1 });
          }
        }
        asteroids.splice(ai, 1);
        const pts = Math.round(100 / a.r * 18 * (stageIdx + 1));
        score += pts; asteroidsDestroyed++;
        updateHUD();
        break;
      }
    }
  }

  // Ship-asteroid collision
  if (ship.invincible <= 0) {
    for (let ai = asteroids.length - 1; ai >= 0; ai--) {
      const a = asteroids[ai];
      if (Math.hypot(ship.x - a.x, ship.y - a.y) < ship.r + a.r - 4) {
        lives--;
        explodeShip();
        ship.invincible = 120;
        updateHUD();
        if (lives <= 0) { setTimeout(() => endGame(false), 500); return; }
        break;
      }
    }
  }

  // Powerup collision
  for (let pi = powerups.length - 1; pi >= 0; pi--) {
    const p = powerups[pi];
    p.life -= dt;
    if (Math.hypot(ship.x - p.x, ship.y - p.y) < ship.r + p.r) {
      applyPowerup(p.type); powerups.splice(pi, 1);
    } else if (p.life <= 0) { powerups.splice(pi, 1); }
  }

  // Update particles
  particles = particles.filter(p => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.vx *= 0.97; p.vy *= 0.97;
    return p.life > 0;
  });

  // Check stage clear
  if (asteroidsDestroyed >= asteroidsNeeded && asteroids.length === 0 && !levelCleared) {
    levelCleared = true;
    setTimeout(() => endGame(true), 800);
  }
}

// ─── HELPERS ─────────────────────────────
function spawnAsteroid() {
  const side = Math.floor(Math.random() * 4);
  let x, y;
  if (side === 0) { x = Math.random()*canvas.width; y = -40; }
  else if (side === 1) { x = canvas.width+40; y = Math.random()*canvas.height; }
  else if (side === 2) { x = Math.random()*canvas.width; y = canvas.height+40; }
  else { x = -40; y = Math.random()*canvas.height; }
  const angle = Math.atan2(canvas.height/2 - y, canvas.width/2 - x) + (Math.random()-0.5)*1.2;
  const s = stageConfig.speed * (0.7 + Math.random()*0.7);
  const r = 20 + Math.random()*32;
  asteroids.push({ x, y, r, vx: Math.cos(angle)*s, vy: Math.sin(angle)*s,
    angle: 0, spin: (Math.random()-0.5)*0.05, hp: 1 });
}

function spawnPowerup() {
  if (Math.random() > 0.35) return;
  const types = ['shield','rapidfire','triple'];
  const type = types[Math.floor(Math.random()*types.length)];
  powerups.push({ x: Math.random()*(canvas.width-60)+30, y: Math.random()*(canvas.height-60)+30,
    r: 14, type, life: 300 });
}

function applyPowerup(type) {
  if (type === 'shield') { ship.invincible += 180; showToast('🛡️ Shield Activated!'); }
  if (type === 'rapidfire') { stageConfig.fireRate = Math.max(120, stageConfig.fireRate - 150); setTimeout(()=>{ stageConfig.fireRate = STAGES[stageIdx].fireRate; },5000); showToast('⚡ Rapid Fire!'); }
  if (type === 'triple') { score += 300; showToast('✨ Triple Bonus +300!'); }
}

function explode(a) {
  const colors = ['#00f5ff','#ff00cc','#ffdd00','#00ff88','#ff8800'];
  for (let i = 0; i < 14; i++) {
    const ang = Math.random()*Math.PI*2;
    const spd = 1 + Math.random()*4;
    particles.push({ x: a.x, y: a.y, vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd,
      life: 25 + Math.random()*20, maxLife: 45, r: 2+Math.random()*3,
      color: colors[Math.floor(Math.random()*colors.length)] });
  }
}

function explodeShip() {
  for (let i = 0; i < 20; i++) {
    const ang = Math.random()*Math.PI*2, spd = 2+Math.random()*5;
    particles.push({ x: ship.x, y: ship.y, vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd,
      life: 30+Math.random()*25, maxLife: 55, r: 1.5+Math.random()*2.5, color: '#ff4444' });
  }
  showToast(`💥 Hit! ${lives} lives left`);
}

function updateHUD() {
  document.getElementById('hud-score').textContent = score;
  document.getElementById('hud-lives').textContent = '❤️'.repeat(Math.max(0,lives));
}

// ─── DRAW ────────────────────────────────
function draw() {
  ctx.fillStyle = '#0a0a1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Stars
  stars.forEach(s => {
    s.blink += 0.01;
    const a = 0.4 + 0.6*Math.abs(Math.sin(s.blink));
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI*2);
    ctx.fillStyle = `rgba(200,220,255,${a})`; ctx.fill();
  });

  // Powerups
  powerups.forEach(p => {
    const t = Date.now()/1000;
    const icons = { shield:'🛡️', rapidfire:'⚡', triple:'✨' };
    ctx.save();
    ctx.globalAlpha = 0.7 + 0.3*Math.sin(t*4);
    ctx.font = '22px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(icons[p.type], p.x, p.y);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r+2, 0, Math.PI*2);
    ctx.strokeStyle = '#ffdd00'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
  });

  // Asteroids
  asteroids.forEach(a => drawAsteroid(a));

  // Bullets
  bullets.forEach(b => {
    ctx.save();
    ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI*2);
    ctx.fillStyle = '#00f5ff';
    ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 12; ctx.fill();
    ctx.restore();
  });

  // Particles
  particles.forEach(p => {
    const a = p.life / p.maxLife;
    ctx.save(); ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r*a, 0, Math.PI*2);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color; ctx.shadowBlur = 8; ctx.fill();
    ctx.restore();
  });

  // Ship
  drawShip();

  // Progress bar
  const prog = Math.min(asteroidsDestroyed / asteroidsNeeded, 1);
  ctx.fillStyle = 'rgba(0,245,255,0.12)';
  ctx.fillRect(0, canvas.height-4, canvas.width, 4);
  ctx.fillStyle = '#00f5ff';
  ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 6;
  ctx.fillRect(0, canvas.height-4, canvas.width*prog, 4);
  ctx.shadowBlur = 0;
}

function drawShip() {
  if (!ship) return;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Invincible flicker
  if (ship.invincible > 0 && Math.floor(ship.invincible/6)%2 === 1) { ctx.restore(); return; }

  // Thruster flame
  if (ship.thrusting) {
    ctx.beginPath();
    ctx.moveTo(-ship.r+2, -5); ctx.lineTo(-ship.r-14-Math.random()*10, 0); ctx.lineTo(-ship.r+2, 5);
    const flameGrad = ctx.createLinearGradient(-ship.r+2,0,-ship.r-18,0);
    flameGrad.addColorStop(0,'rgba(255,136,0,0.9)'); flameGrad.addColorStop(1,'rgba(255,50,0,0)');
    ctx.fillStyle = flameGrad; ctx.fill();
  }

  // Ship body
  ctx.shadowColor = '#00f5ff'; ctx.shadowBlur = 18;
  ctx.strokeStyle = '#00f5ff'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(ship.r, 0);
  ctx.lineTo(-ship.r*0.65, -ship.r*0.65);
  ctx.lineTo(-ship.r*0.3, 0);
  ctx.lineTo(-ship.r*0.65, ship.r*0.65);
  ctx.closePath();
  ctx.stroke();

  // Cockpit glow
  ctx.beginPath(); ctx.arc(ship.r*0.25, 0, 5, 0, Math.PI*2);
  ctx.fillStyle = '#ff00cc'; ctx.shadowColor = '#ff00cc'; ctx.fill();

  ctx.restore();
}

function drawAsteroid(a) {
  ctx.save();
  ctx.translate(a.x, a.y); ctx.rotate(a.angle);
  const r = a.r;
  ctx.beginPath();
  const pts = 7 + Math.floor(r/12);
  for (let i = 0; i < pts; i++) {
    const ang = (i/pts)*Math.PI*2;
    const seed = Math.sin(i*13.7 + r*3.1)*0.22 + 1;
    const pr = r*seed;
    if (i===0) ctx.moveTo(pr*Math.cos(ang), pr*Math.sin(ang));
    else ctx.lineTo(pr*Math.cos(ang), pr*Math.sin(ang));
  }
  ctx.closePath();
  ctx.strokeStyle = '#7040ff'; ctx.lineWidth = 2;
  ctx.shadowColor = '#7040ff'; ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,20,120,0.5)'; ctx.fill();
  ctx.restore();
}

// ─── GAME END ────────────────────────────
function endGame(won, quit = false) {
  gameRunning = false;
  if (gameLoop) { cancelAnimationFrame(gameLoop); gameLoop = null; }
  if (pauseOverlay) pauseOverlay.classList.remove('visible');

  // Save scores
  if (currentUser && !quit) {
    const data = getUserData(currentUser);
    const stageBestKey = 'stageBest_' + stageIdx;
    if (score > (data[stageBestKey] || 0)) data[stageBestKey] = score;
    if (score > data.highScore) data.highScore = score;
    if (won && stageIdx + 1 > data.bestStage) data.bestStage = stageIdx + 1;
    saveUserData(currentUser, data);
  }

  const data = getUserData(currentUser || '');
  document.getElementById('res-score').textContent = score;
  document.getElementById('res-stage').textContent = stageIdx + 1;
  document.getElementById('res-best').textContent = data.highScore || score;

  if (quit) {
    goToStages(); return;
  }

  if (won) {
    document.getElementById('result-icon').textContent = '🏆';
    document.getElementById('result-title').textContent = 'STAGE CLEAR!';
    document.getElementById('result-title').style.color = '#00ff88';
    const isLast = stageIdx === STAGES.length - 1;
    document.getElementById('result-message').textContent = isLast
      ? '🌟 You\'ve conquered all stages! Legend!' : `${STAGES[stageIdx].name} cleared! Stage ${stageIdx+2} unlocked!`;
    showToast('🏆 Stage Cleared! ' + score + ' pts');
    // Push notification on win
    sendWinNotification(stageIdx+1, score);
  } else {
    document.getElementById('result-icon').textContent = '💀';
    document.getElementById('result-title').textContent = 'GAME OVER';
    document.getElementById('result-title').style.color = '#ff4444';
    document.getElementById('result-message').textContent = `You were destroyed in the ${STAGES[stageIdx].name}. Fight back!`;
  }
  showScreen('result-screen');
}

// ─── KEYBOARD ────────────────────────────
document.addEventListener('keydown', e => { keyState[e.key] = true; if(e.key===' ')e.preventDefault(); });
document.addEventListener('keyup',   e => { keyState[e.key] = false; });

// ─── PWA – SERVICE WORKER ─────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      console.log('✅ SW registered:', reg.scope);
    } catch (e) { console.error('SW failed:', e); }
  });
}

// ─── PWA – INSTALL PROMPT ─────────────────
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  document.getElementById('install-btn').style.display = 'block';
});

document.getElementById('install-btn').addEventListener('click', async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  const { outcome } = await deferredInstallPrompt.userChoice;
  if (outcome === 'accepted') {
    showToast('🎉 App installed!');
    document.getElementById('install-btn').style.display = 'none';
  }
  deferredInstallPrompt = null;
});

window.addEventListener('appinstalled', () => {
  document.getElementById('install-btn').style.display = 'none';
  showToast('📲 App installed successfully!');
});

// ─── PWA – OFFLINE DETECTION ──────────────
function updateOnlineStatus() {
  const banner = document.getElementById('offline-banner');
  if (!navigator.onLine) banner.classList.add('visible');
  else banner.classList.remove('visible');
}
window.addEventListener('online',  updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);
updateOnlineStatus();

// ─── NOTIFICATIONS ───────────────────────
document.getElementById('notify-btn').addEventListener('click', requestNotificationPermission);

async function requestNotificationPermission() {
  if (!('Notification' in window)) { showToast('Notifications not supported'); return; }
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    showToast('🔔 Notifications enabled!');
    document.getElementById('notify-btn').style.display = 'none';
    sendTestNotification();
  } else {
    showToast('Notification permission denied');
  }
}

function sendTestNotification() {
  if (Notification.permission !== 'granted') return;
  new Notification('🚀 Neon Asteroid Blaster', {
    body: 'Notifications enabled! You\'ll get alerts when you clear stages.',
    icon: 'icons/icon-192.png',
    badge: 'icons/icon-72.png',
    tag: 'welcome'
  });
}

function sendWinNotification(stage, pts) {
  if (Notification.permission !== 'granted') return;
  new Notification('🏆 Stage Cleared!', {
    body: `You cleared Stage ${stage} with ${pts} points! Keep going!`,
    icon: 'icons/icon-192.png',
    tag: 'stage-clear-' + stage
  });
}

// ─── INIT ────────────────────────────────
function updateHighscorePreview() {
  const preview = document.getElementById('highscore-preview');
  const users = getUsers();
  const leaderboard = Object.entries(users)
    .map(([name, d]) => ({ name, score: d.highScore || 0 }))
    .sort((a,b) => b.score - a.score).slice(0,3);
  if (leaderboard.length) {
    preview.innerHTML = '🏆 TOP SCORES<br>' +
      leaderboard.map((u,i)=>`<span style="color:#ffdd00">${['🥇','🥈','🥉'][i]}</span> ${u.name}: <strong style="color:#00f5ff">${u.score}</strong>`).join('<br>');
  }
}

// Show notification button if permission not yet granted
if ('Notification' in window && Notification.permission === 'default') {
  document.getElementById('notify-btn').style.display = 'block';
}

updateHighscorePreview();
showScreen('menu-screen');
