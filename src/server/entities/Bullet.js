/**
 * Bullet Entity
 */
const Vector2D = require('../utils/Vector2D');
const { BULLET_RADIUS, BULLET_SPEED, MAX_BULLET_DISTANCE } = require('../config/constants');

class Bullet {
  constructor(id, ownerId, position, direction, damage, team, ability = 'normal') {
    this.id = id;
    this.ownerId = ownerId;
    this.position = position.clone();
    this.velocity = direction.normalize().multiply(BULLET_SPEED);
    this.damage = damage;
    this.team = team;
    this.radius = BULLET_RADIUS;
    this.ability = ability;
    
    this.distanceTraveled = 0;
    this.active = true;
    this.createdAt = Date.now();
    
    // Special properties based on ability
    this.bounces = 0;
    this.maxBounces = ability === 'ricochet' ? 3 : 0;
    this.poisoned = ability === 'poison';
    this.piercing = ability === 'sniper';
  }

  update() {
    // Move bullet
    const delta = this.velocity.clone();
    this.position = this.position.add(delta);
    this.distanceTraveled += delta.magnitude();
    
    // Check max distance
    if (this.distanceTraveled >= MAX_BULLET_DISTANCE) {
      this.active = false;
    }
  }

  /**
   * Bounce off an obstacle (for ricochet ability)
   */
  bounce(normal) {
    if (this.bounces >= this.maxBounces) {
      this.active = false;
      return;
    }
    
    // Reflect velocity
    const dot = this.velocity.dot(normal);
    this.velocity = this.velocity.subtract(normal.multiply(2 * dot));
    this.bounces++;
  }

  /**
   * Get bullet state for network sync
   */
  getState() {
    return {
      id: this.id,
      position: { x: this.position.x, y: this.position.y },
      velocity: { x: this.velocity.x, y: this.velocity.y },
      radius: this.radius,
      team: this.team,
      ability: this.ability
    };
  }
}

module.exports = Bullet;
