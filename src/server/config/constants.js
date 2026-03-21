/**
 * Game Constants
 */

module.exports = {
  // Game settings (optimized for low-memory VPS)
  TICK_RATE: 20,  // Reduced from 60 to save CPU
  MAP_WIDTH: 1500, // Reduced map size
  MAP_HEIGHT: 1500,
  
  // Team settings
  TEAMS: {
    BLUE: 'blue',
    RED: 'red'
  },
  MAX_PLAYERS_PER_TEAM: 3,
  
  // Game modes
  GAME_MODE: 'gem_grab',
  GEMS_TO_WIN: 10,
  MAX_GEMS_ON_MAP: 5,
  GEM_SPAWN_INTERVAL: 5000, // ms
  
  // Player settings
  PLAYER_RADIUS: 20,
  PLAYER_BASE_SPEED: 4,
  PLAYER_MAX_HEALTH: 3000,
  PLAYER_RESPAWN_TIME: 3000, // ms
  
  // Bullet settings
  BULLET_RADIUS: 6,
  BULLET_SPEED: 12,
  MAX_BULLET_DISTANCE: 600,
  
  // Obstacles
  OBSTACLE_RADIUS: 40,
  
  // Character classes
  CHARACTERS: {
    COLT: {
      name: 'Colt',
      health: 2800,
      speed: 4,
      damage: 300,
      range: 500,
      fireRate: 200, // ms between shots
      reloadTime: 1500,
      ammo: 6,
      color: '#3498db',
      ability: 'rapid_fire'
    },
    SHELLY: {
      name: 'Shelly',
      health: 3200,
      speed: 3.8,
      damage: 400,
      range: 350,
      fireRate: 350,
      reloadTime: 1800,
      ammo: 5,
      color: '#e74c3c',
      ability: 'shotgun'
    },
    RICOCHET: {
      name: 'Ricochet',
      health: 2600,
      speed: 4.2,
      damage: 280,
      range: 600,
      fireRate: 250,
      reloadTime: 1600,
      ammo: 5,
      color: '#2ecc71',
      ability: 'ricochet'
    },
    EL_PRIMO: {
      name: 'El Primo',
      health: 4500,
      speed: 3.2,
      damage: 360,
      range: 200,
      fireRate: 400,
      reloadTime: 2000,
      ammo: 3,
      color: '#9b59b6',
      ability: 'melee'
    },
    PIPER: {
      name: 'Piper',
      health: 2400,
      speed: 3.5,
      damage: 900,
      range: 800,
      fireRate: 500,
      reloadTime: 2200,
      ammo: 3,
      color: '#f39c12',
      ability: 'sniper'
    },
    CROW: {
      name: 'Crow',
      health: 2200,
      speed: 4.5,
      damage: 200,
      range: 400,
      fireRate: 300,
      reloadTime: 1400,
      ammo: 3,
      color: '#1abc9c',
      ability: 'poison'
    }
  },
  
  // Collision layers
  COLLISION: {
    PLAYER: 0x01,
    BULLET: 0x02,
    OBSTACLE: 0x04,
    GEM: 0x08
  }
};
