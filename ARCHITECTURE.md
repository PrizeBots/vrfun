# WebXR Game Architecture

## Overview
This project has been refactored into a clean, modular, object-oriented architecture that follows best practices for maintainability and extensibility.

## Directory Structure
```
├── src/
│   ├── entities/
│   │   ├── Entity.js          # Base entity class
│   │   └── Enemy.js           # Enemy classes and factory
│   └── managers/
│       ├── EnvironmentManager.js  # Environment asset management
│       └── GameManager.js         # Core game logic and state
├── assets/
│   ├── environment/           # Environment GLTF models
│   └── enemies/              # Enemy GLB models
├── game.js                   # Main WebXR game class
└── index.html               # Entry point
```

## Core Classes

### Entity (Base Class)
- **Purpose**: Abstract base class for all game objects
- **Features**: Position, rotation, scale management, physics integration, lifecycle methods
- **Methods**: `init()`, `update()`, `destroy()`, `addPhysics()`, `distanceTo()`, `lookAt()`

### Enemy Classes
- **Enemy**: Base enemy class extending Entity
- **SkeletonEnemy**: Specific skeleton implementation
- **SkeletonFactory**: Factory for creating different skeleton types
- **EnemyState**: Enumeration for enemy states (IDLE, STALKING, ATTACKING, etc.)

### EnvironmentManager
- **Purpose**: Handles all environment asset loading and placement
- **Features**: Asset categorization, random generation, caching, cleanup
- **Methods**: `generateRandomEnvironment()`, `placeAsset()`, `clearEnvironment()`

### GameManager + EnemyManager
- **Purpose**: Core game logic, state management, entity coordination
- **Features**: Game state tracking, entity management, event system
- **Methods**: `initialize()`, `update()`, `addEntity()`, `restartGame()`

### WebXRGame (Main Class)
- **Purpose**: Entry point, scene setup, WebXR integration
- **Features**: Clean separation of concerns, modular initialization
- **Responsibilities**: Scene creation, WebXR setup, game loop coordination

## Key Design Patterns

### 1. Entity-Component System
- Base `Entity` class with shared functionality
- Specialized classes inherit and extend behavior
- Clean separation of concerns

### 2. Manager Pattern
- `EnvironmentManager` handles all environment logic
- `GameManager` coordinates game state and entities
- `EnemyManager` manages enemy-specific operations

### 3. Factory Pattern
- `SkeletonFactory` creates different enemy types
- Extensible for adding new enemy varieties
- Encapsulates creation logic

### 4. Observer Pattern
- Event system in GameManager for loose coupling
- Game state changes trigger events
- Easy to extend with new listeners

## Benefits of New Architecture

### Maintainability
- **Single Responsibility**: Each class has one clear purpose
- **Loose Coupling**: Managers don't depend on each other directly
- **Clear Interfaces**: Well-defined public APIs

### Extensibility
- **Easy to Add**: New enemies, environment objects, game mechanics
- **Modular**: Can modify one system without affecting others
- **Scalable**: Architecture supports complex game features

### Debugging
- **Separation of Concerns**: Issues are isolated to specific classes
- **Debug Methods**: Built-in debugging and inspection tools
- **Clear Data Flow**: Easy to trace problems

## Usage Examples

### Adding New Enemy Type
```javascript
class ZombieEnemy extends Enemy {
    constructor(scene, config) {
        super(scene, { ...config, type: 'Zombie' });
        this.speed = 1.5; // Slower than skeletons
    }
}

// Register in factory
ZombieFactory.create(scene, { position: new BABYLON.Vector3(5, 0, 5) });
```

### Custom Environment Scene
```javascript
await environmentManager.placeAsset('CustomTree_1',
    new BABYLON.Vector3(10, 0, 10), 1.5);
```

### Game State Events
```javascript
gameManager.on('gameOver', (data) => {
    console.log('Game ended!', data);
});
```

## Debug Commands

Available in browser console:
- `debugGame()` - Show current game state
- `restartGame()` - Restart the entire game
- `window.game` - Access main game instance

## Performance Optimizations

1. **Asset Caching**: Environment assets loaded once, instanced multiple times
2. **Efficient Updates**: Delta-time based animations and movement
3. **Memory Management**: Proper cleanup and disposal methods
4. **Physics Optimization**: Physics only on objects that need it

## Future Extensibility

This architecture easily supports adding:
- ✅ New enemy types and behaviors
- ✅ Complex environment generation algorithms
- ✅ Player progression and inventory systems
- ✅ Multiplayer networking
- ✅ Save/load game state
- ✅ Audio and particle systems
- ✅ UI and menu systems

The modular design ensures new features can be added without refactoring existing code.