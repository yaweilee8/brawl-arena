/**
 * Collision Detection Utilities
 */
const Vector2D = require('./Vector2D');

class Collision {
  /**
   * Check circle-circle collision
   */
  static circleCircle(c1, c2) {
    const distance = c1.position.distance(c2.position);
    return distance < (c1.radius + c2.radius);
  }

  /**
   * Check circle-rectangle collision
   */
  static circleRectangle(circle, rect) {
    const closestX = Math.max(rect.x, Math.min(circle.position.x, rect.x + rect.width));
    const closestY = Math.max(rect.y, Math.min(circle.position.y, rect.y + rect.height));
    
    const distanceX = circle.position.x - closestX;
    const distanceY = circle.position.y - closestY;
    
    const distanceSquared = distanceX * distanceX + distanceY * distanceY;
    return distanceSquared < (circle.radius * circle.radius);
  }

  /**
   * Resolve circle-circle collision (push apart)
   */
  static resolveCircleCircle(c1, c2) {
    const dx = c2.position.x - c1.position.x;
    const dy = c2.position.y - c1.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return;
    
    const overlap = (c1.radius + c2.radius) - distance;
    const separationX = (dx / distance) * overlap * 0.5;
    const separationY = (dy / distance) * overlap * 0.5;
    
    c1.position.x -= separationX;
    c1.position.y -= separationY;
    c2.position.x += separationX;
    c2.position.y += separationY;
  }

  /**
   * Get collision normal between two circles
   */
  static getCollisionNormal(c1, c2) {
    const dx = c2.position.x - c1.position.x;
    const dy = c2.position.y - c1.position.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance === 0) return new Vector2D(1, 0);
    
    return new Vector2D(dx / distance, dy / distance);
  }

  /**
   * Check if a point is inside a circle
   */
  static pointInCircle(point, circle) {
    return point.distance(circle.position) <= circle.radius;
  }

  /**
   * Check line segment - circle collision
   */
  static lineSegmentCircle(p1, p2, circle) {
    const lineVector = p2.subtract(p1);
    const circleVector = circle.position.subtract(p1);
    
    const lineLengthSquared = lineVector.dot(lineVector);
    
    if (lineLengthSquared === 0) {
      return p1.distance(circle.position) <= circle.radius;
    }
    
    const t = Math.max(0, Math.min(1, circleVector.dot(lineVector) / lineLengthSquared));
    const closestPoint = p1.add(lineVector.multiply(t));
    
    return closestPoint.distance(circle.position) <= circle.radius;
  }

  /**
   * Reflect a vector off a normal
   */
  static reflect(vector, normal) {
    const dot = vector.dot(normal);
    return vector.subtract(normal.multiply(2 * dot));
  }
}

module.exports = Collision;
