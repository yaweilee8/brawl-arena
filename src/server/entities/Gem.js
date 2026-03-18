/**
 * Gem Entity (for Gem Grab mode)
 */
const Vector2D = require('../utils/Vector2D');

class Gem {
  constructor(id, position) {
    this.id = id;
    this.position = position.clone();
    this.radius = 12;
    this.active = true;
    this.carrierId = null; // Player ID if being carried
    this.spawnTime = Date.now();
    this.pulsePhase = Math.random() * Math.PI * 2;
  }

  /**
   * Pick up the gem
   */
  pickUp(playerId) {
    this.carrierId = playerId;
  }

  /**
   * Drop the gem (when carrier dies)
   */
  drop(position) {
    this.carrierId = null;
    this.position = position.clone();
    // Add small random offset to prevent stacking
    this.position.x += (Math.random() - 0.5) * 30;
    this.position.y += (Math.random() - 0.5) * 30;
  }

  /**
   * Update gem position if being carried
   */
  update(carrierPosition) {
    if (this.carrierId && carrierPosition) {
      this.position = carrierPosition.clone();
    }
    this.pulsePhase += 0.1;
  }

  /**
   * Check if gem is on the ground (not carried)
   */
  isOnGround() {
    return this.carrierId === null;
  }

  /**
   * Get gem state for network sync
   */
  getState() {
    return {
      id: this.id,
      position: { x: this.position.x, y: this.position.y },
      radius: this.radius,
      active: this.active,
      carrierId: this.carrierId,
      pulse: Math.sin(this.pulsePhase) * 0.3 + 0.7 // For visual pulsing effect
    };
  }
}

module.exports = Gem;
