# 🎮 Brawl Arena

A Brawl Stars-like multiplayer arena shooter game built with Node.js, Express, Socket.io, and HTML5 Canvas.

![Game Preview](https://img.shields.io/badge/Status-Ready%20to%20Play-brightgreen)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-blue)
![Socket.io](https://img.shields.io/badge/Socket.io-4.6%2B-orange)

## 🎯 Features

### Game Modes
- **Gem Grab**: Collect and hold 10 gems to win the match!
- Drop gems when eliminated
- Strategic team-based gameplay

### Characters (6 Unique Classes)
| Character | Health | Speed | Damage | Range | Ability |
|-----------|--------|-------|--------|-------|---------|
| **Colt** | 2800 | ⭐⭐⭐⭐ | 300 | 500 | Rapid Fire |
| **Shelly** | 3200 | ⭐⭐⭐ | 400 | 350 | Shotgun Spread |
| **Ricochet** | 2600 | ⭐⭐⭐⭐ | 280 | 600 | Bouncing Bullets |
| **El Primo** | 4500 | ⭐⭐⭐ | 360 | 200 | Melee |
| **Piper** | 2400 | ⭐⭐⭐ | 900 | 800 | Sniper |
| **Crow** | 2200 | ⭐⭐⭐⭐⭐ | 200 | 400 | Poison |

### Multiplayer
- Real-time 3v3 team battles
- Automatic bot filling for testing
- Low-latency Socket.io networking

### Controls
- **WASD** or **Arrow Keys** - Move
- **Mouse** - Aim
- **Left Click** or **Space** - Shoot
- **R** - Reload

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed

### Installation

```bash
# Clone or navigate to the project
cd brawl-game

# Install dependencies
npm install

# Start the server
npm start
```

### Play the Game

1. Open your browser and navigate to: `http://localhost:3000`
2. Enter your name
3. Select your team (Blue or Red)
4. Choose a character
5. Click **Join Battle!**

## 📁 Project Structure

```
brawl-game/
├── src/
│   ├── server/
│   │   ├── server.js           # Main server entry
│   │   ├── game/
│   │   │   └── Game.js         # Core game logic
│   │   ├── entities/
│   │   │   ├── Player.js       # Player entity
│   │   │   ├── Bullet.js       # Bullet/projectile
│   │   │   ├── Gem.js          # Gem collectible
│   │   │   └── Obstacle.js     # Map obstacles
│   │   ├── ai/
│   │   │   └── BotAI.js        # Bot AI controller
│   │   ├── utils/
│   │   │   ├── Vector2D.js     # 2D vector math
│   │   │   └── Collision.js    # Collision detection
│   │   └── config/
│   │       └── constants.js    # Game constants
│   └── client/
│       └── public/
│           ├── index.html      # Game UI
│           ├── style.css       # Styles
│           └── game.js         # Client game logic
├── package.json
└── README.md
```

## 🎮 Game Mechanics

### Gem Grab Mode
- Collect gems scattered across the map
- Hold 10 gems to win
- Gems are dropped when a player is eliminated
- Protect teammates with many gems!

### Combat System
- Each character has unique stats
- Ammo system with reload mechanic
- Health regeneration after avoiding damage
- Strategic positioning matters

### Map Features
- **Walls**: Block bullets and movement
- **Bushes**: Hide from enemies
- **Open areas**: Risk vs reward positioning

## 🤖 AI Bots

The game includes intelligent AI bots that:
- Collect gems strategically
- Engage enemies within range
- Flee when carrying many gems
- Patrol the map when idle

Bots automatically fill empty player slots for testing!

## 🔧 Configuration

Edit `src/server/config/constants.js` to customize:

```javascript
TICK_RATE: 60,           // Server update rate
MAP_WIDTH: 2000,         // Map width
MAP_HEIGHT: 2000,        // Map height
GEMS_TO_WIN: 10,         // Gems needed to win
MAX_PLAYERS_PER_TEAM: 3, // Max team size
```

## 🛠️ Development

```bash
# Run with auto-reload (requires nodemon)
npm run dev

# Access game at http://localhost:3000
```

## 🌐 Deployment

### Local Network
```bash
# Find your local IP
ipconfig  # Windows
ifconfig  # Mac/Linux

# Others can access via http://YOUR_IP:3000
```

### Cloud Deployment
Compatible with:
- Heroku
- Railway
- Render
- Any Node.js hosting

## 📝 License

MIT License - Feel free to use and modify!

## 🙏 Credits

Built with:
- [Node.js](https://nodejs.org/)
- [Express](https://expressjs.com/)
- [Socket.io](https://socket.io/)
- Inspired by Brawl Stars

---

**Have fun battling!** 🎮⚔️💎
