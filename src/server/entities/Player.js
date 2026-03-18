/**
 * Player Entity
 */
const Vector2D = require('../utils/Vector2D');
const { 
  PLAYER_RADIUS, 
  PLAYER_RESPAWN_TIME, 
  CHARACTERS,
  MAP_WIDTH,
  MAP_HEIGHT 
} = require('../config/constants');

class Player {
  constructor(id, name, team, characterType, isBot = false) {
    this.id = id;
    this.name = name;
    this.team = team;
    this.characterType = characterType;
    this.isBot = isBot;
    
    // Get character stats
    const character = CHARACTERS[characterType];
    this.maxHealth = character.health;
    this.health = this.maxHealth;
    this.speed = character.speed;
    this.damage = character.damage;
    this.range = character.range;
    this.fireRate = character.fireRate;
    this.reloadTime = character.reloadTime;
    this.maxAmmo = character.ammo;
    this.color = character.color;
    this.ability = character.ability;
    
    // Position
    this.radius = PLAYER_RADIUS;
    this.position = this.getSpawnPosition(team);
    this.velocity = new Vector2D(0, 0);
    
    // Combat
    this.ammo = this.maxAmmo;
    this.lastShotTime = 0;
    this.isReloading = false;
    this.reloadStartTime = 0;
    
    // Gems (for Gem Grab mode)
    this.gems = 0;
    this.maxGems = 10;
    
    // State
    this.active = true;
    this.dead = false;
    this.deathTime = 0;
    this.angle = 0; // Facing direction
    
    // Input
    this.input = {
      up: false,
      down: false,
      left: false,
      right: false,
      mouseX: 0,
      mouseY: 0,
      shooting: false
    };
    
    // Bot AI
    this.ai = isBot ? {
      targetId: null,
      targetPosition: null,
      state: 'idle', // idle, chase, flee, collect
      lastDecision: 0,
      decisionInterval: 500 + Math.random() * 500
    } : null;
  }

  getSpawnPosition(team) {
    // Spawn at team base
    const margin = 200;
    if (team === 'blue') {
      return new Vector2D(margin + Math.random() * 200, MAP_HEIGHT / 2 + (Math.random() - 0.5) * 200);
    } else {
      return new Vector2D(MAP_WIDTH - margin - Math.random() * 200, MAP_HEIGHT / 2 + (Math.random() - 0.5) * 200);
    }
  }

  update() {
    if (this.dead) {
      // Check respawn
      if (Date.now() - this.deathTime >= PLAYER_RESPAWN_TIME) {
        this.respawn();
      }
      return;
    }

    // Handle reloading
    if (this.isReloading) {
      if (Date.now() - this.reloadStartTime >= this.reloadTime) {
        this.ammo = this.maxAmmo;
        this.isReloading = false;
      }
    }

    // Apply movement based on input
    this.velocity = new Vector2D(0, 0);
    
    if (this.input.up) this.velocity.y -= 1;
    if (this.input.down) this.velocity.y += 1;
    if (this.input.left) this.velocity.x -= 1;
    if (this.input.right) this.velocity.x += 1;
    
    // Normalize and apply speed
    if (this.velocity.magnitude() > 0) {
      this.velocity = this.velocity.normalize().multiply(this.speed);
    }
    
    // Update position
    this.position = this.position.add(this.velocity);
    
    // Clamp to map bounds
    this.position.x = Math.max(this.radius, Math.min(MAP_WIDTH - this.radius, this.position.x));
    this.position.y = Math.max(this.radius, Math.min(MAP_HEIGHT - this.radius, this.position.y));
    
    // Update facing angle based on mouse position
    const dx = this.input.mouseX - this.position.x;
    const dy = this.input.mouseY - this.position.y;
    this.angle = Math.atan2(dy, dx);
  }

  canShoot() {
    if (this.dead || this.isReloading) return false;
    if (this.ammo <= 0) {
      this.startReload();
      return false;
    }
    if (Date.now() - this.lastShotTime < this.fireRate) return false;
    return true;
  }

  shoot() {
    if (!this.canShoot()) return null;
    
    this.ammo--;
    this.lastShotTime = Date.now();
    
    // Create bullet direction
    const direction = new Vector2D(Math.cos(this.angle), Math.sin(this.angle));
    
    // Special handling for shotgun ability
    if (this.ability === 'shotgun') {
      const bullets = [];
      for (let i = -1; i <= 1; i++) {
        const spreadAngle = this.angle + i * 0.15;
        const spreadDir = new Vector2D(Math.cos(spreadAngle), Math.sin(spreadAngle));
        bullets.push({
          position: this.position.clone(),
          direction: spreadDir,
          damage: Math.floor(this.damage * 0.6)
        });
      }
      return { type: 'shotgun', bullets };
    }
    
    return {
      type: 'single',
      bullet: {
        position: this.position.clone(),
        direction: direction,
        damage: this.damage
      }
    };
  }

  startReload() {
    if (this.isReloading || this.ammo >= this.maxAmmo) return;
    this.isReloading = true;
    this.reloadStartTime = Date.now();
  }

  takeDamage(damage, attackerId) {
    if (this.dead) return;
    
    this.health -= damage;
    
    if (this.health <= 0) {
      this.die(attackerId);
    }
  }

  die(killerId) {
    this.dead = true;
    this.deathTime = Date.now();
    this.health = 0;
    
    // Drop gems
    const droppedGems = this.gems;
    this.gems = 0;
    
    return { killerId, droppedGems };
  }

  respawn() {
    this.dead = false;
    this.health = this.maxHealth;
    this.ammo = this.maxAmmo;
    this.gems = 0;
    this.isReloading = false;
    this.position = this.getSpawnPosition(this.team);
    this.velocity = new Vector2D(0, 0);
  }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  addGem() {
    if (this.gems < this.maxGems) {
      this.gems++;
      return true;
    }
    return false;
  }

  /**
   * Get player state for network sync
   */
  getState() {
    return {
      id: this.id,
      name: this.name,
      team: this.team,
      characterType: this.characterType,
      position: { x: this.position.x, y: this.position.y },
      angle: this.angle,
      health: this.health,
      maxHealth: this.maxHealth,
      ammo: this.ammo,
      maxAmmo: this.maxAmmo,
      gems: this.gems,
      dead: this.dead,
      isReloading: this.isReloading,
      color: this.color,
      radius: this.radius
    };
  }

  /**
   * Get simplified state for minimap/other players
   */
  getPublicState() {
    return {
      id: this.id,
      team: this.team,
      position: { x: this.position.x, y: this.position.y },
      angle: this.angle,
      health: this.health,
      maxHealth: this.maxHealth,
      gems: this.gems,
      dead: this.dead,
      color: this.color,
      characterType: this.characterType
    };
  }
}

module.exports = Player;
