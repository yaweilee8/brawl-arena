/**
 * Brawl Stars-like Multiplayer Arena Shooter - Server
 */
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const Game = require('./game/Game');
const { CHARACTERS } = require('./config/constants');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Serve static files
app.use(express.static(path.join(__dirname, '../../public')));

// Game instance
const game = new Game(io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);
  
  // Send available characters
  socket.emit('availableCharacters', Object.keys(CHARACTERS).map(key => ({
    id: key,
    ...CHARACTERS[key]
  })));
  
  // Join game
  socket.on('joinGame', (data) => {
    const { name, team, characterType } = data;
    
    // Validate character type
    if (!CHARACTERS[characterType]) {
      socket.emit('error', { message: 'Invalid character type' });
      return;
    }
    
    const player = game.addPlayer(socket.id, name || 'Unknown', team, characterType);
    
    // Send initial game state
    socket.emit('gameJoined', {
      playerId: socket.id,
      player: player.getState(),
      gameState: game.getGameStateForPlayer(socket.id)
    });
    
    console.log(`Player ${name} joined team ${player.team} as ${characterType}`);
    
    // Add bots if not enough players
    if (game.players.size < 6) {
      ensureBots();
    }
  });
  
  // Player input
  socket.on('input', (input) => {
    if (input.type === 'move') {
      // Mobile joystick input
      const player = game.getPlayer(socket.id);
      if (player) {
        player.input.up = input.dy < -0.3;
        player.input.down = input.dy > 0.3;
        player.input.left = input.dx < -0.3;
        player.input.right = input.dx > 0.3;
      }
    } else if (input.type === 'shoot') {
      // Mobile shoot with angle
      const player = game.getPlayer(socket.id);
      if (player) {
        player.angle = input.angle;
        game.playerShoot(socket.id);
      }
    } else {
      // Desktop keyboard/mouse input
      game.updatePlayerInput(socket.id, input);
    }
  });
  
  // Player shoot
  socket.on('shoot', () => {
    game.playerShoot(socket.id);
  });
  
  // Reload
  socket.on('reload', () => {
    const player = game.getPlayer(socket.id);
    if (player) {
      player.startReload();
    }
  });
  
  // Disconnect
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    game.removePlayer(socket.id);
  });
});

// Ensure minimum bots for testing
function ensureBots() {
  const blueCount = game.getTeamCount('blue');
  const redCount = game.getTeamCount('red');
  const characterKeys = Object.keys(CHARACTERS);
  
  // Add bots to balance teams (reduced to 4 for memory optimization)
  while (blueCount + redCount < 4) {
    const team = blueCount <= redCount ? 'blue' : 'red';
    const randomChar = characterKeys[Math.floor(Math.random() * characterKeys.length)];
    game.addBot(team, randomChar);
  }
}

// Add some initial bots
setTimeout(() => {
  ensureBots();
}, 1000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║      🎮 Brawl Arena Server Running! 🎮                  ║
║                                                          ║
║   Open http://localhost:${PORT} in your browser         ║
║                                                          ║
║   Desktop Controls:                                      ║
║   - WASD or Arrow Keys: Move                            ║
║   - Mouse: Aim                                          ║
║   - Left Click or Space: Shoot                          ║
║   - R: Reload                                           ║
║                                                          ║
║   Mobile Controls:                                       ║
║   - Left Joystick: Move                                 ║
║   - Right Fire Button: Shoot (Auto-aim)                 ║
║   - Reload Button: Reload                               ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
  `);
});
