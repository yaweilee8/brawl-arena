/**
 * Brawl Arena - Client Game Logic
 */

// Game state
const game = {
  socket: null,
  canvas: null,
  ctx: null,
  minimapCanvas: null,
  minimapCtx: null,
  
  // Game data
  playerId: null,
  players: [],
  bullets: [],
  gems: [],
  obstacles: [],
  scores: { blue: 0, red: 0 },
  
  // Map constants
  mapWidth: 2000,
  mapHeight: 2000,
  
  // Camera
  camera: { x: 0, y: 0 },
  
  // Input
  keys: {},
  mouse: { x: 0, y: 0, down: false },
  
  // Touch/Mobile controls
  touch: {
    joystick: { active: false, startX: 0, startY: 0, currentX: 0, currentY: 0, dx: 0, dy: 0 },
    shooting: false
  },
  
  // Game state
  gameStarted: false,
  gameEnded: false,
  selectedTeam: 'blue',
  selectedCharacter: null,
  availableCharacters: [],
  
  // Visual effects
  particles: [],
  shake: 0
};

// DOM Elements
const elements = {
  loginScreen: document.getElementById('login-screen'),
  gameScreen: document.getElementById('game-screen'),
  playerName: document.getElementById('player-name'),
  joinBtn: document.getElementById('join-btn'),
  characterList: document.getElementById('character-list'),
  canvas: document.getElementById('game-canvas'),
  hud: document.getElementById('hud'),
  blueScore: document.getElementById('blue-score'),
  redScore: document.getElementById('red-score'),
  healthFill: document.getElementById('health-fill'),
  healthText: document.getElementById('health-text'),
  ammoSlots: document.getElementById('ammo-slots'),
  reloadIndicator: document.getElementById('reload-indicator'),
  playerGems: document.getElementById('player-gems'),
  minimapCanvas: document.getElementById('minimap-canvas'),
  killFeed: document.getElementById('kill-feed'),
  respawnScreen: document.getElementById('respawn-screen'),
  respawnTime: document.getElementById('respawn-time'),
  gameOverScreen: document.getElementById('game-over-screen'),
  winnerText: document.getElementById('winner-text'),
  finalBlue: document.getElementById('final-blue'),
  finalRed: document.getElementById('final-red'),
  restartBtn: document.getElementById('restart-btn')
};

// Initialize
function init() {
  // Setup canvas
  game.canvas = elements.canvas;
  game.ctx = game.canvas.getContext('2d');
  resizeCanvas();
  
  game.minimapCanvas = elements.minimapCanvas;
  game.minimapCtx = game.minimapCanvas.getContext('2d');
  
  // Connect to server
  game.socket = io();
  
  // Socket events
  game.socket.on('availableCharacters', (characters) => {
    game.availableCharacters = characters;
    renderCharacterSelection();
  });
  
  game.socket.on('gameJoined', (data) => {
    game.playerId = data.playerId;
    startGame();
  });
  
  game.socket.on('gameState', (state) => {
    updateGameState(state);
  });
  
  game.socket.on('playerKilled', (data) => {
    addKillFeed(data);
    if (data.victimId === game.playerId) {
      showRespawn();
    }
  });
  
  game.socket.on('gameEnd', (data) => {
    endGame(data.winner);
  });
  
  game.socket.on('error', (err) => {
    alert(err.message);
  });
  
  // Event listeners
  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('keydown', handleKeyDown);
  document.addEventListener('keyup', handleKeyUp);
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mousedown', handleMouseDown);
  document.addEventListener('mouseup', handleMouseUp);
  
  // Mobile touch controls
  initMobileControls();
  
  // UI events
  elements.joinBtn.addEventListener('click', joinGame);
  elements.restartBtn.addEventListener('click', () => location.reload());
  
  // Team selection
  document.querySelectorAll('.team-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.team-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      game.selectedTeam = btn.dataset.team;
    });
  });
  
  // Start render loop
  requestAnimationFrame(render);
}

function resizeCanvas() {
  game.canvas.width = window.innerWidth;
  game.canvas.height = window.innerHeight;
}

function renderCharacterSelection() {
  elements.characterList.innerHTML = game.availableCharacters.map(char => `
    <div class="character-card ${game.selectedCharacter === char.id ? 'selected' : ''}" data-character="${char.id}">
      <div class="char-avatar" style="background: ${char.color}">
        ${getCharEmoji(char.id)}
      </div>
      <div class="char-name">${char.name}</div>
      <div class="char-stats">
        <span class="stat">⚔️ <span class="stat-value">${Math.round(char.damage / 100)}</span></span>
        <span class="stat">❤️ <span class="stat-value">${Math.round(char.health / 500)}</span></span>
        <span class="stat">⚡ <span class="stat-value">${Math.round(char.speed * 2)}</span></span>
      </div>
    </div>
  `).join('');
  
  // Select first character by default
  if (!game.selectedCharacter && game.availableCharacters.length > 0) {
    game.selectedCharacter = game.availableCharacters[0].id;
    document.querySelector(`[data-character="${game.selectedCharacter}"]`)?.classList.add('selected');
  }
  
  // Add click handlers
  document.querySelectorAll('.character-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.character-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      game.selectedCharacter = card.dataset.character;
    });
  });
}

function getCharEmoji(charId) {
  const emojis = {
    'COLT': '🔫',
    'SHELLY': '🎯',
    'RICOCHET': '⚡',
    'EL_PRIMO': '👊',
    'PIPER': '🎯',
    'CROW': '🗡️'
  };
  return emojis[charId] || '👤';
}

function joinGame() {
  const name = elements.playerName.value.trim();
  if (!name) {
    alert('Please enter your name');
    return;
  }
  if (!game.selectedCharacter) {
    alert('Please select a character');
    return;
  }
  
  game.socket.emit('joinGame', {
    name: name,
    team: game.selectedTeam,
    characterType: game.selectedCharacter
  });
}

function startGame() {
  game.gameStarted = true;
  elements.loginScreen.classList.remove('active');
  elements.gameScreen.classList.add('active');
  elements.hud.classList.remove('hidden');
  
  // Lock pointer for better control
  game.canvas.requestPointerLock = game.canvas.requestPointerLock || game.canvas.mozRequestPointerLock;
}

function updateGameState(state) {
  game.players = state.players;
  game.bullets = state.bullets;
  game.gems = state.gems;
  game.obstacles = state.obstacles;
  game.scores = state.scores;
  game.gameEnded = state.gameEnded;
  
  // Update HUD
  updateHUD();
  
  // Update camera to follow player
  const me = game.players.find(p => p.id === game.playerId);
  if (me) {
    game.camera.x = me.position.x - game.canvas.width / 2;
    game.camera.y = me.position.y - game.canvas.height / 2;
    
    // Clamp camera to map bounds
    game.camera.x = Math.max(0, Math.min(game.mapWidth - game.canvas.width, game.camera.x));
    game.camera.y = Math.max(0, Math.min(game.mapHeight - game.canvas.height, game.camera.y));
  }
}

function updateHUD() {
  // Scores
  elements.blueScore.textContent = game.scores.blue;
  elements.redScore.textContent = game.scores.red;
  
  // Player stats
  const me = game.players.find(p => p.id === game.playerId);
  if (me) {
    // Health
    const healthPercent = (me.health / me.maxHealth) * 100;
    elements.healthFill.style.width = `${healthPercent}%`;
    elements.healthText.textContent = `${me.health}/${me.maxHealth}`;
    
    // Ammo
    elements.ammoSlots.innerHTML = '';
    for (let i = 0; i < me.maxAmmo; i++) {
      const slot = document.createElement('div');
      slot.className = `ammo-slot ${i < me.ammo ? 'full' : ''}`;
      elements.ammoSlots.appendChild(slot);
    }
    
    // Reload indicator
    elements.reloadIndicator.classList.toggle('visible', me.isReloading);
    
    // Gems
    elements.playerGems.textContent = me.gems;
  }
}

function addKillFeed(data) {
  const killer = game.players.find(p => p.id === data.killerId);
  const victim = game.players.find(p => p.id === data.victimId);
  
  if (killer && victim) {
    const entry = document.createElement('div');
    entry.className = 'kill-entry';
    entry.innerHTML = `
      <span class="killer">${killer.name}</span>
      💀
      <span class="victim">${victim.name}</span>
    `;
    elements.killFeed.appendChild(entry);
    
    // Remove after animation
    setTimeout(() => entry.remove(), 5000);
  }
}

function showRespawn() {
  elements.respawnScreen.classList.remove('hidden');
  let timeLeft = 3;
  elements.respawnTime.textContent = timeLeft;
  
  const interval = setInterval(() => {
    timeLeft--;
    elements.respawnTime.textContent = timeLeft;
    
    if (timeLeft <= 0) {
      clearInterval(interval);
      elements.respawnScreen.classList.add('hidden');
    }
  }, 1000);
}

function endGame(winner) {
  game.gameEnded = true;
  elements.gameOverScreen.classList.remove('hidden');
  elements.winnerText.textContent = winner === 'blue' ? 'Blue Team Wins!' : 'Red Team Wins!';
  elements.winnerText.className = winner === 'blue' ? 'blue-win' : 'red-win';
  elements.finalBlue.textContent = game.scores.blue;
  elements.finalRed.textContent = game.scores.red;
}

// Input handling
function handleKeyDown(e) {
  game.keys[e.code] = true;
  
  // Send input to server
  sendInput();
  
  // Reload
  if (e.code === 'KeyR') {
    game.socket.emit('reload');
  }
  
  // Prevent default for game keys
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
}

function handleKeyUp(e) {
  game.keys[e.code] = false;
  sendInput();
}

function handleMouseMove(e) {
  game.mouse.x = e.clientX;
  game.mouse.y = e.clientY;
  sendInput();
}

function handleMouseDown(e) {
  if (e.button === 0) {
    game.mouse.down = true;
    game.socket.emit('shoot');
  }
}

function handleMouseUp(e) {
  if (e.button === 0) {
    game.mouse.down = false;
  }
}

function sendInput() {
  if (!game.gameStarted) return;
  
  const input = {
    up: game.keys['KeyW'] || game.keys['ArrowUp'],
    down: game.keys['KeyS'] || game.keys['ArrowDown'],
    left: game.keys['KeyA'] || game.keys['ArrowLeft'],
    right: game.keys['KeyD'] || game.keys['ArrowRight'],
    mouseX: game.mouse.x + game.camera.x,
    mouseY: game.mouse.y + game.camera.y,
    shooting: game.mouse.down
  };
  
  game.socket.emit('input', input);
}

// Rendering
function render() {
  if (!game.gameStarted) {
    requestAnimationFrame(render);
    return;
  }
  
  const ctx = game.ctx;
  const canvas = game.canvas;
  
  // Clear canvas
  ctx.fillStyle = '#2c3e50';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Save context for camera transform
  ctx.save();
  ctx.translate(-game.camera.x, -game.camera.y);
  
  // Draw grid
  drawGrid(ctx);
  
  // Draw obstacles
  game.obstacles.forEach(obstacle => drawObstacle(ctx, obstacle));
  
  // Draw gems
  game.gems.forEach(gem => drawGem(ctx, gem));
  
  // Draw bullets
  game.bullets.forEach(bullet => drawBullet(ctx, bullet));
  
  // Draw players
  game.players.forEach(player => drawPlayer(ctx, player));
  
  // Draw particles
  updateAndDrawParticles(ctx);
  
  ctx.restore();
  
  // Draw minimap
  drawMinimap();
  
  // Auto shoot if mouse held
  if (game.mouse.down) {
    game.socket.emit('shoot');
  }
  
  requestAnimationFrame(render);
}

function drawGrid(ctx) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  
  const gridSize = 100;
  
  for (let x = 0; x <= game.mapWidth; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, game.mapHeight);
    ctx.stroke();
  }
  
  for (let y = 0; y <= game.mapHeight; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(game.mapWidth, y);
    ctx.stroke();
  }
  
  // Map border
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, game.mapWidth, game.mapHeight);
}

function drawObstacle(ctx, obstacle) {
  ctx.fillStyle = obstacle.color;
  ctx.beginPath();
  ctx.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Border
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Detail based on type
  if (obstacle.type === 'bush') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.arc(obstacle.x - 5, obstacle.y - 5, obstacle.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGem(ctx, gem) {
  if (!gem.active) return;
  
  const pulse = gem.pulse || 1;
  const radius = gem.radius * pulse;
  
  ctx.save();
  ctx.translate(gem.position.x, gem.position.y);
  
  // Glow
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2);
  gradient.addColorStop(0, 'rgba(155, 89, 182, 0.8)');
  gradient.addColorStop(0.5, 'rgba(155, 89, 182, 0.3)');
  gradient.addColorStop(1, 'rgba(155, 89, 182, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2, 0, Math.PI * 2);
  ctx.fill();
  
  // Gem body
  ctx.fillStyle = '#9b59b6';
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius * 0.8, 0);
  ctx.lineTo(0, radius);
  ctx.lineTo(-radius * 0.8, 0);
  ctx.closePath();
  ctx.fill();
  
  // Shine
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.beginPath();
  ctx.moveTo(0, -radius * 0.5);
  ctx.lineTo(radius * 0.3, 0);
  ctx.lineTo(0, radius * 0.5);
  ctx.lineTo(-radius * 0.3, 0);
  ctx.closePath();
  ctx.fill();
  
  ctx.restore();
}

function drawBullet(ctx, bullet) {
  ctx.save();
  ctx.translate(bullet.position.x, bullet.position.y);
  
  const color = bullet.team === 'blue' ? '#3498db' : '#e74c3c';
  
  // Trail
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-bullet.velocity.x * 2, -bullet.velocity.y * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  
  // Bullet
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, bullet.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Glow
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, bullet.radius * 2);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, bullet.radius * 2, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.restore();
}

function drawPlayer(ctx, player) {
  if (player.dead) return;
  
  ctx.save();
  ctx.translate(player.position.x, player.position.y);
  ctx.rotate(player.angle);
  
  const isMe = player.id === game.playerId;
  const teamColor = player.team === 'blue' ? '#3498db' : '#e74c3c';
  
  // Player shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.arc(5, 5, player.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Player body
  ctx.fillStyle = player.color;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Team indicator ring
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, player.radius + 3, 0, Math.PI * 2);
  ctx.stroke();
  
  // Direction indicator
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.moveTo(player.radius + 5, 0);
  ctx.lineTo(player.radius - 5, -8);
  ctx.lineTo(player.radius - 5, 8);
  ctx.closePath();
  ctx.fill();
  
  ctx.restore();
  
  // Health bar (not rotated)
  ctx.save();
  ctx.translate(player.position.x, player.position.y);
  
  const barWidth = 50;
  const barHeight = 6;
  const healthPercent = player.health / player.maxHealth;
  
  // Background
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(-barWidth / 2, -player.radius - 20, barWidth, barHeight);
  
  // Health fill
  ctx.fillStyle = healthPercent > 0.5 ? '#2ecc71' : healthPercent > 0.25 ? '#f39c12' : '#e74c3c';
  ctx.fillRect(-barWidth / 2, -player.radius - 20, barWidth * healthPercent, barHeight);
  
  // Name
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(player.name, 0, -player.radius - 25);
  
  // Gems carried indicator
  if (player.gems > 0) {
    ctx.fillStyle = '#9b59b6';
    ctx.font = 'bold 14px Arial';
    ctx.fillText(`💎${player.gems}`, 0, player.radius + 20);
  }
  
  // "ME" indicator
  if (isMe) {
    ctx.strokeStyle = '#f39c12';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, player.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  
  ctx.restore();
}

function updateAndDrawParticles(ctx) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const p = game.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.02;
    p.vx *= 0.98;
    p.vy *= 0.98;
    
    if (p.life <= 0) {
      game.particles.splice(i, 1);
      continue;
    }
    
    ctx.globalAlpha = p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function createExplosion(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = 2 + Math.random() * 3;
    game.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      color: color,
      size: 3 + Math.random() * 3
    });
  }
}

function drawMinimap() {
  const ctx = game.minimapCtx;
  const canvas = game.minimapCanvas;
  const scale = canvas.width / game.mapWidth;
  
  // Clear
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw map border
  ctx.strokeStyle = '#fff';
  ctx.strokeRect(0, 0, canvas.width, canvas.height);
  
  // Draw obstacles
  ctx.fillStyle = '#7f8c8d';
  game.obstacles.forEach(obs => {
    ctx.beginPath();
    ctx.arc(obs.x * scale, obs.y * scale, obs.radius * scale, 0, Math.PI * 2);
    ctx.fill();
  });
  
  // Draw gems
  ctx.fillStyle = '#9b59b6';
  game.gems.forEach(gem => {
    if (gem.active && gem.isOnGround) {
      ctx.beginPath();
      ctx.arc(gem.position.x * scale, gem.position.y * scale, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  
  // Draw players
  game.players.forEach(player => {
    if (player.dead) return;
    
    ctx.fillStyle = player.team === 'blue' ? '#3498db' : '#e74c3c';
    ctx.beginPath();
    ctx.arc(player.position.x * scale, player.position.y * scale, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Self indicator
    if (player.id === game.playerId) {
      ctx.strokeStyle = '#f39c12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.position.x * scale, player.position.y * scale, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  });
  
  // Viewport indicator
  const me = game.players.find(p => p.id === game.playerId);
  if (me) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      game.camera.x * scale,
      game.camera.y * scale,
      game.canvas.width * scale,
      game.canvas.height * scale
    );
  }
}

// Mobile Touch Controls
function initMobileControls() {
  const mobileControls = document.getElementById('mobile-controls');
  const joystickZone = document.getElementById('joystick-zone');
  const joystickBase = document.getElementById('joystick-base');
  const joystickKnob = document.getElementById('joystick-knob');
  const shootBtn = document.getElementById('shoot-btn');
  const reloadBtn = document.getElementById('reload-btn');
  
  // Show mobile controls on touch devices
  if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
    mobileControls.classList.remove('hidden');
  }
  
  // Joystick handling
  let joystickActive = false;
  const joystickCenter = { x: 70, y: 70 };
  const maxJoystickDist = 40;
  
  joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = joystickZone.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    
    joystickActive = true;
    game.touch.joystick.active = true;
    game.touch.joystick.startX = x;
    game.touch.joystick.startY = y;
    game.touch.joystick.currentX = x;
    game.touch.joystick.currentY = y;
  }, { passive: false });
  
  joystickZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (!joystickActive) return;
    
    const touch = e.touches[0];
    const rect = joystickZone.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    
    // Calculate distance from center
    let dx = x - joystickCenter.x;
    let dy = y - joystickCenter.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    
    // Clamp to max distance
    if (dist > maxJoystickDist) {
      const ratio = maxJoystickDist / dist;
      dx *= ratio;
      dy *= ratio;
    }
    
    // Update knob position
    joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    
    // Update game state
    game.touch.joystick.dx = dx / maxJoystickDist;
    game.touch.joystick.dy = dy / maxJoystickDist;
  }, { passive: false });
  
  const endJoystick = (e) => {
    e.preventDefault();
    joystickActive = false;
    game.touch.joystick.active = false;
    game.touch.joystick.dx = 0;
    game.touch.joystick.dy = 0;
    joystickKnob.style.transform = 'translate(-50%, -50%)';
  };
  
  joystickZone.addEventListener('touchend', endJoystick);
  joystickZone.addEventListener('touchcancel', endJoystick);
  
  // Shoot button
  shootBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    game.touch.shooting = true;
    shootBtn.style.transform = 'scale(0.9)';
  }, { passive: false });
  
  shootBtn.addEventListener('touchend', (e) => {
    e.preventDefault();
    game.touch.shooting = false;
    shootBtn.style.transform = 'scale(1)';
  });
  
  shootBtn.addEventListener('touchcancel', (e) => {
    e.preventDefault();
    game.touch.shooting = false;
    shootBtn.style.transform = 'scale(1)';
  });
  
  // Reload button
  reloadBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (game.socket && game.playerId) {
      game.socket.emit('reload');
    }
    reloadBtn.style.transform = 'scale(0.9)';
    setTimeout(() => {
      reloadBtn.style.transform = 'scale(1)';
    }, 200);
  }, { passive: false });
}

// Update input to handle touch controls
const originalHandleInput = handleInput;
handleInput = function() {
  // Call original input handler
  originalHandleInput();
  
  // Handle touch movement
  if (game.touch.joystick.active && game.socket && game.playerId) {
    const dx = game.touch.joystick.dx;
    const dy = game.touch.joystick.dy;
    
    if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
      game.socket.emit('input', {
        type: 'move',
        dx: dx,
        dy: dy
      });
    }
  }
  
  // Handle touch shooting
  if (game.touch.shooting && game.socket && game.playerId) {
    const me = game.players.find(p => p.id === game.playerId);
    if (me && !me.reloading && me.ammo > 0) {
      // Auto-aim at nearest enemy
      const nearest = findNearestEnemy(me);
      if (nearest) {
        const dx = nearest.position.x - me.position.x;
        const dy = nearest.position.y - me.position.y;
        const angle = Math.atan2(dy, dx);
        
        game.socket.emit('input', {
          type: 'shoot',
          angle: angle
        });
      }
    }
  }
};

function findNearestEnemy(me) {
  const myTeam = me.team;
  let nearest = null;
  let nearestDist = Infinity;
  
  game.players.forEach(player => {
    if (player.team !== myTeam && player.health > 0) {
      const dx = player.position.x - me.position.x;
      const dy = player.position.y - me.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = player;
      }
    }
  });
  
  return nearest;
}

// Start the game
init();
