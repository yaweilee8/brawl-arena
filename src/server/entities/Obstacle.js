/**
 * Obstacle Entity (walls, bushes, etc.)
 */
class Obstacle {
  constructor(id, x, y, radius, type = 'wall') {
    this.id = id;
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.type = type; // 'wall', 'bush', 'water'
    this.active = true;
    
    // Visual properties
    this.color = this.getColorByType();
  }

  getColorByType() {
    switch (this.type) {
      case 'wall': return '#7f8c8d';
      case 'bush': return '#27ae60';
      case 'water': return '#3498db';
      default: return '#7f8c8d';
    }
  }

  /**
   * Check if bullets can pass through
   */
  blocksBullets() {
    return this.type === 'wall';
  }

  /**
   * Check if players can walk through
   */
  blocksPlayers() {
    return this.type === 'wall' || this.type === 'water';
  }

  /**
   * Check if players can hide in (bushes)
   */
  isBush() {
    return this.type === 'bush';
  }

  /**
   * Get obstacle state for network sync
   */
  getState() {
    return {
      id: this.id,
      x: this.x,
      y: this.y,
      radius: this.radius,
      type: this.type,
      color: this.color
    };
  }
}

module.exports = Obstacle;
