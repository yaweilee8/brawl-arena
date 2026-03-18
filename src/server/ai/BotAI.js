/**
 * Bot AI Controller
 */
const Vector2D = require('../utils/Vector2D');

class BotAI {
  constructor(game) {
    this.game = game;
  }

  update(bot) {
    if (bot.dead) return;
    
    const now = Date.now();
    if (now - bot.ai.lastDecision < bot.ai.decisionInterval) {
      this.executeCurrentState(bot);
      return;
    }
    
    bot.ai.lastDecision = now;
    
    // Make new decision
    const decision = this.makeDecision(bot);
    bot.ai.state = decision.state;
    bot.ai.targetId = decision.targetId;
    bot.ai.targetPosition = decision.targetPosition;
    
    this.executeCurrentState(bot);
  }

  makeDecision(bot) {
    const players = this.game.getPlayers();
    const gems = this.game.getGems();
    const teamGems = this.game.getTeamGemCount(bot.team);
    const enemyGems = this.game.getTeamGemCount(bot.team === 'blue' ? 'red' : 'blue');
    
    // Find nearest enemy
    let nearestEnemy = null;
    let nearestEnemyDist = Infinity;
    
    // Find nearest gem
    let nearestGem = null;
    let nearestGemDist = Infinity;
    
    for (const player of players) {
      if (player.id === bot.id || player.dead || player.team === bot.team) continue;
      
      const dist = bot.position.distance(player.position);
      if (dist < nearestEnemyDist && dist < bot.range * 1.5) {
        nearestEnemyDist = dist;
        nearestEnemy = player;
      }
    }
    
    for (const gem of gems) {
      if (!gem.isOnGround()) continue;
      
      const dist = bot.position.distance(gem.position);
      if (dist < nearestGemDist) {
        nearestGemDist = dist;
        nearestGem = gem;
      }
    }
    
    // Decision making
    if (bot.gems >= 7) {
      // Flee with many gems
      if (nearestEnemy && nearestEnemyDist < 300) {
        const fleeDirection = bot.position.subtract(nearestEnemy.position).normalize();
        return {
          state: 'flee',
          targetId: null,
          targetPosition: bot.position.add(fleeDirection.multiply(200))
        };
      }
    }
    
    if (nearestEnemy && nearestEnemyDist < bot.range) {
      // Attack enemy
      return {
        state: 'chase',
        targetId: nearestEnemy.id,
        targetPosition: nearestEnemy.position.clone()
      };
    }
    
    if (nearestGem && bot.gems < 5) {
      // Collect gems
      return {
        state: 'collect',
        targetId: null,
        targetPosition: nearestGem.position.clone()
      };
    }
    
    // Patrol center
    const centerX = this.game.constants.MAP_WIDTH / 2;
    const centerY = this.game.constants.MAP_HEIGHT / 2;
    const patrolOffset = (bot.id.charCodeAt(0) % 3 - 1) * 200;
    
    return {
      state: 'patrol',
      targetId: null,
      targetPosition: new Vector2D(centerX + patrolOffset, centerY + Math.random() * 200 - 100)
    };
  }

  executeCurrentState(bot) {
    // Update target position if chasing a player
    if (bot.ai.state === 'chase' && bot.ai.targetId) {
      const target = this.game.getPlayer(bot.ai.targetId);
      if (target && !target.dead) {
        bot.ai.targetPosition = target.position.clone();
      }
    }
    
    // Calculate movement
    if (bot.ai.targetPosition) {
      const direction = bot.ai.targetPosition.subtract(bot.position);
      const distance = direction.magnitude();
      
      if (distance > 30) {
        const normalized = direction.normalize();
        bot.input.up = normalized.y < -0.3;
        bot.input.down = normalized.y > 0.3;
        bot.input.left = normalized.x < -0.3;
        bot.input.right = normalized.x > 0.3;
      } else {
        bot.input.up = bot.input.down = bot.input.left = bot.input.right = false;
      }
    }
    
    // Aim and shoot
    let aimTarget = null;
    
    if (bot.ai.state === 'chase' && bot.ai.targetId) {
      const target = this.game.getPlayer(bot.ai.targetId);
      if (target && !target.dead) {
        aimTarget = target.position;
      }
    }
    
    if (!aimTarget) {
      // Aim at nearest enemy
      const nearest = this.findNearestEnemy(bot);
      if (nearest) {
        aimTarget = nearest.position;
      }
    }
    
    if (aimTarget) {
      bot.input.mouseX = aimTarget.x;
      bot.input.mouseY = aimTarget.y;
      
      const dist = bot.position.distance(aimTarget);
      bot.input.shooting = dist <= bot.range && bot.canShoot();
    } else {
      bot.input.shooting = false;
      // Aim in movement direction
      const moveDir = new Vector2D(
        (bot.input.right ? 1 : 0) - (bot.input.left ? 1 : 0),
        (bot.input.down ? 1 : 0) - (bot.input.up ? 1 : 0)
      );
      if (moveDir.magnitude() > 0) {
        const aimPos = bot.position.add(moveDir.normalize().multiply(100));
        bot.input.mouseX = aimPos.x;
        bot.input.mouseY = aimPos.y;
      }
    }
  }

  findNearestEnemy(bot) {
    let nearest = null;
    let nearestDist = Infinity;
    
    for (const player of this.game.getPlayers()) {
      if (player.id === bot.id || player.dead || player.team === bot.team) continue;
      
      const dist = bot.position.distance(player.position);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = player;
      }
    }
    
    return nearest;
  }
}

module.exports = BotAI;
