/**
 * Main Game Logic
 */
const Player = require('../entities/Player');
const Bullet = require('../entities/Bullet');
const Gem = require('../entities/Gem');
const Obstacle = require('../entities/Obstacle');
const Collision = require('../utils/Collision');
const Vector2D = require('../utils/Vector2D');
const BotAI = require('../ai/BotAI');
const constants = require('../config/constants');

class Game {
  constructor(io) {
    this.io = io;
    this.constants = constants;
    
    // Game entities
    this.players = new Map();
    this.bullets = new Map();
    this.gems = new Map();
    this.obstacles = new Map();
    
    // Game state
    this.gameStarted = false;
    this.gameEnded = false;
    this.winner = null;
    this.lastGemSpawn = 0;
    this.nextBulletId = 0;
    this.nextGemId = 0;
    this.nextObstacleId = 0;
    
    // AI
    this.botAI = new BotAI(this);
    
    // Generate map
    this.generateMap();
    
    // Start game loop
    this.lastTick = Date.now();
    this.tickInterval = 1000 / constants.TICK_RATE;
    this.gameLoop();
  }

  generateMap() {
    // Create obstacles (walls, bushes) - simplified for memory optimization
    const { MAP_WIDTH, MAP_HEIGHT, OBSTACLE_RADIUS } = constants;
    
    // Center block
    this.addObstacle(MAP_WIDTH / 2, MAP_HEIGHT / 2, OBSTACLE_RADIUS * 1.5, 'wall');
    
    // Side walls - reduced from 4 to 2
    for (let i = 0; i < 2; i++) {
      const x = MAP_WIDTH * 0.3 + i * MAP_WIDTH * 0.4;
      const y = MAP_HEIGHT * 0.5;
      this.addObstacle(x, y, OBSTACLE_RADIUS, 'wall');
    }
    
    // Bushes - reduced from 6 to 3
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const dist = 250;
      const x = MAP_WIDTH / 2 + Math.cos(angle) * dist;
      const y = MAP_HEIGHT / 2 + Math.sin(angle) * dist;
      this.addObstacle(x, y, OBSTACLE_RADIUS * 0.8, 'bush');
    }
    
    // Random obstacles - reduced from 8 to 4
    for (let i = 0; i < 4; i++) {
      const x = 300 + Math.random() * (MAP_WIDTH - 600);
      const y = 300 + Math.random() * (MAP_HEIGHT - 600);
      const type = Math.random() > 0.5 ? 'wall' : 'bush';
      this.addObstacle(x, y, OBSTACLE_RADIUS * (0.7 + Math.random() * 0.5), type);
    }
  }

  addObstacle(x, y, radius, type) {
    const id = `obstacle_${this.nextObstacleId++}`;
    this.obstacles.set(id, new Obstacle(id, x, y, radius, type));
  }

  addPlayer(socketId, name, team, characterType) {
    // Check team balance
    const teamCount = this.getTeamCount(team);
    if (teamCount >= constants.MAX_PLAYERS_PER_TEAM) {
      // Auto-assign to other team
      team = team === constants.TEAMS.BLUE ? constants.TEAMS.RED : constants.TEAMS.BLUE;
    }
    
    const player = new Player(socketId, name, team, characterType);
    this.players.set(socketId, player);
    
    // Start game if enough players
    if (this.players.size >= 2 && !this.gameStarted) {
      this.startGame();
    }
    
    return player;
  }

  addBot(team, characterType) {
    const botId = `bot_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const bot = new Player(botId, `Bot ${this.players.size + 1}`, team, characterType, true);
    this.players.set(botId, bot);
    return bot;
  }

  removePlayer(socketId) {
    this.players.delete(socketId);
  }

  getPlayer(id) {
    return this.players.get(id);
  }

  getPlayers() {
    return Array.from(this.players.values());
  }

  getTeamCount(team) {
    return this.getPlayers().filter(p => p.team === team).length;
  }

  getTeamGemCount(team) {
    return this.getPlayers()
      .filter(p => p.team === team)
      .reduce((sum, p) => sum + p.gems, 0);
  }

  getGems() {
    return Array.from(this.gems.values());
  }

  startGame() {
    this.gameStarted = true;
    this.lastGemSpawn = Date.now();
    
    // Add initial gems
    for (let i = 0; i < 3; i++) {
      this.spawnGem();
    }
    
    console.log('Game started!');
  }

  spawnGem() {
    if (this.gems.size >= constants.MAX_GEMS_ON_MAP) return;
    
    const { MAP_WIDTH, MAP_HEIGHT } = constants;
    let x, y, valid;
    let attempts = 0;
    
    do {
      x = 200 + Math.random() * (MAP_WIDTH - 400);
      y = 200 + Math.random() * (MAP_HEIGHT - 400);
      valid = true;
      
      // Check obstacle collision
      for (const obstacle of this.obstacles.values()) {
        const dist = Math.sqrt((x - obstacle.x) ** 2 + (y - obstacle.y) ** 2);
        if (dist < obstacle.radius + 30) {
          valid = false;
          break;
        }
      }
      attempts++;
    } while (!valid && attempts < 50);
    
    const gem = new Gem(`gem_${this.nextGemId++}`, new Vector2D(x, y));
    this.gems.set(gem.id, gem);
  }

  updatePlayerInput(socketId, input) {
    const player = this.players.get(socketId);
    if (player) {
      player.input = { ...player.input, ...input };
    }
  }

  playerShoot(socketId) {
    const player = this.players.get(socketId);
    if (!player || player.dead) return;
    
    const shootResult = player.shoot();
    if (!shootResult) return;
    
    if (shootResult.type === 'shotgun') {
      for (const bulletData of shootResult.bullets) {
        this.createBullet(player.id, player.team, bulletData);
      }
    } else {
      this.createBullet(player.id, player.team, shootResult.bullet);
    }
  }

  createBullet(ownerId, team, bulletData) {
    const bullet = new Bullet(
      `bullet_${this.nextBulletId++}`,
      ownerId,
      bulletData.position,
      bulletData.direction,
      bulletData.damage,
      team,
      this.players.get(ownerId)?.ability
    );
    
    this.bullets.set(bullet.id, bullet);
  }

  update() {
    if (this.gameEnded) return;
    
    const now = Date.now();
    
    // Update players
    for (const player of this.players.values()) {
      // Update bot AI
      if (player.isBot) {
        this.botAI.update(player);
        
        // Bot shooting
        if (player.input.shooting) {
          this.playerShoot(player.id);
        }
      }
      
      player.update();
      
      // Check obstacle collision for players
      if (!player.dead) {
        for (const obstacle of this.obstacles.values()) {
          if (obstacle.blocksPlayers()) {
            const dist = player.position.distance(new Vector2D(obstacle.x, obstacle.y));
            if (dist < player.radius + obstacle.radius) {
              const normal = player.position.subtract(new Vector2D(obstacle.x, obstacle.y)).normalize();
              const push = normal.multiply(player.radius + obstacle.radius - dist + 1);
              player.position = player.position.add(push);
            }
          }
        }
      }
    }
    
    // Update bullets
    for (const bullet of this.bullets.values()) {
      bullet.update();
      
      // Check obstacle collision
      for (const obstacle of this.obstacles.values()) {
        const dist = bullet.position.distance(new Vector2D(obstacle.x, obstacle.y));
        if (dist < bullet.radius + obstacle.radius) {
          if (obstacle.blocksBullets()) {
            if (bullet.ability === 'ricochet' && bullet.bounces < bullet.maxBounces) {
              const normal = bullet.position.subtract(new Vector2D(obstacle.x, obstacle.y)).normalize();
              bullet.bounce(normal);
            } else {
              bullet.active = false;
            }
          }
          break;
        }
      }
      
      // Check player collision
      if (bullet.active) {
        for (const player of this.players.values()) {
          if (player.id === bullet.ownerId || player.dead || player.team === bullet.team) continue;
          
          const dist = bullet.position.distance(player.position);
          if (dist < bullet.radius + player.radius) {
            player.takeDamage(bullet.damage, bullet.ownerId);
            
            if (!bullet.piercing) {
              bullet.active = false;
            }
            
            if (player.dead) {
              this.handleKill(bullet.ownerId, player.id);
            }
            break;
          }
        }
      }
      
      // Remove inactive bullets
      if (!bullet.active) {
        this.bullets.delete(bullet.id);
      }
    }
    
    // Update gems
    for (const gem of this.gems.values()) {
      let carrier = null;
      if (gem.carrierId) {
        carrier = this.players.get(gem.carrierId);
        if (carrier && carrier.dead) {
          gem.drop(carrier.position);
          carrier = null;
        }
      }
      
      gem.update(carrier?.position);
      
      // Check pickup
      if (gem.isOnGround()) {
        for (const player of this.players.values()) {
          if (player.dead) continue;
          
          const dist = gem.position.distance(player.position);
          if (dist < gem.radius + player.radius) {
            if (player.addGem()) {
              gem.pickUp(player.id);
              this.checkWinCondition();
            }
            break;
          }
        }
      }
    }
    
    // Spawn new gems periodically
    if (now - this.lastGemSpawn > constants.GEM_SPAWN_INTERVAL) {
      this.spawnGem();
      this.lastGemSpawn = now;
    }
    
    // Broadcast game state
    this.broadcastState();
  }

  handleKill(killerId, victimId) {
    const killer = this.players.get(killerId);
    const victim = this.players.get(victimId);
    
    if (killer && victim) {
      // Victim drops gems
      const deathInfo = victim.die(killerId);
      
      // Drop gems on ground
      if (deathInfo.droppedGems > 0) {
        for (let i = 0; i < deathInfo.droppedGems; i++) {
          const gem = new Gem(`gem_${this.nextGemId++}`, victim.position);
          // Spread gems out
          gem.position.x += (Math.random() - 0.5) * 50;
          gem.position.y += (Math.random() - 0.5) * 50;
          this.gems.set(gem.id, gem);
        }
      }
      
      this.io.emit('playerKilled', {
        killerId,
        victimId,
        victimTeam: victim.team
      });
    }
  }

  checkWinCondition() {
    for (const team of [constants.TEAMS.BLUE, constants.TEAMS.RED]) {
      const gemCount = this.getTeamGemCount(team);
      if (gemCount >= constants.GEMS_TO_WIN) {
        this.endGame(team);
        break;
      }
    }
  }

  endGame(winner) {
    this.gameEnded = true;
    this.winner = winner;
    this.io.emit('gameEnd', { winner });
  }

  broadcastState() {
    const state = {
      players: this.getPlayers().map(p => p.getPublicState()),
      bullets: Array.from(this.bullets.values()).map(b => b.getState()),
      gems: this.getGems().map(g => g.getState()),
      obstacles: Array.from(this.obstacles.values()).map(o => o.getState()),
      scores: {
        blue: this.getTeamGemCount(constants.TEAMS.BLUE),
        red: this.getTeamGemCount(constants.TEAMS.RED)
      },
      gameEnded: this.gameEnded,
      winner: this.winner
    };
    
    this.io.emit('gameState', state);
  }

  gameLoop() {
    const loop = () => {
      this.update();
      setTimeout(loop, this.tickInterval);
    };
    loop();
  }

  getGameStateForPlayer(playerId) {
    const player = this.players.get(playerId);
    if (!player) return null;
    
    return {
      player: player.getState(),
      constants: {
        MAP_WIDTH: constants.MAP_WIDTH,
        MAP_HEIGHT: constants.MAP_HEIGHT,
        GEMS_TO_WIN: constants.GEMS_TO_WIN
      }
    };
  }
}

module.exports = Game;
