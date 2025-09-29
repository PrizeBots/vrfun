/**
 * Game Manager - handles game state, entities, and core game logic
 */
class GameManager {
    constructor(scene, engine) {
        this.scene = scene;
        this.engine = engine;

        // Managers
        this.environmentManager = new EnvironmentManager(scene);
        this.enemyManager = new EnemyManager(scene);

        // Game state
        this.gameState = GameState.INITIALIZING;
        this.entities = new Map();
        this.player = null;

        // Game settings
        this.settings = {
            maxEnemies: 6,
            enemySpawnRadius: { min: 15, max: 20 },
            difficulty: 1.0
        };

        // Event system
        this.eventListeners = new Map();
    }

    async initialize() {
        console.log("Initializing Game Manager...");

        try {
            this.gameState = GameState.LOADING;

            // Initialize environment
            await this.environmentManager.generateRandomEnvironment();

            // Create player representation
            this.createPlayer();

            // Spawn initial enemies
            await this.enemyManager.spawnRandomEnemies(this.settings.maxEnemies, this.settings.enemySpawnRadius);

            // Set all enemies to target the player
            this.enemyManager.setTargetForAllEnemies(this.player);

            this.gameState = GameState.PLAYING;
            console.log("Game Manager initialized successfully");
            console.log("Player position:", this.player.position);
            console.log("Enemy count:", this.enemyManager.getEnemyCount());

        } catch (error) {
            console.error("Failed to initialize Game Manager:", error);
            this.gameState = GameState.ERROR;
        }
    }

    createPlayer() {
        // Create a simple player representation (invisible entity for position tracking)
        // Player starts in right endzone (positive X), opposite from enemies
        this.player = {
            position: new BABYLON.Vector3(45, 1.6, 0),
            health: 100,
            isAlive: true
        };
    }

    update(deltaTime) {
        if (this.gameState !== GameState.PLAYING) return;

        // Update all entities
        this.updateEntities(deltaTime);

        // Update enemy manager
        this.enemyManager.update(deltaTime);

        // Check game conditions
        this.checkGameConditions();
    }

    updateEntities(deltaTime) {
        this.entities.forEach(entity => {
            if (entity.isActive) {
                entity.update(deltaTime);
            }
        });
    }

    checkGameConditions() {
        // Check for game over conditions
        if (this.player.health <= 0) {
            this.gameOver();
        }

        // Check for win conditions
        // Add your win conditions here
    }

    gameOver() {
        this.gameState = GameState.GAME_OVER;
        console.log("Game Over!");
        this.emit('gameOver');
    }

    restartGame() {
        console.log("Restarting game...");

        // Clear current state
        this.clearAllEntities();
        this.enemyManager.clearAllEnemies();
        this.environmentManager.clearEnvironment();

        // Reinitialize
        this.initialize();
    }

    addEntity(entity) {
        this.entities.set(entity.id, entity);
        return entity.id;
    }

    removeEntity(id) {
        const entity = this.entities.get(id);
        if (entity) {
            entity.destroy();
            this.entities.delete(id);
        }
    }

    clearAllEntities() {
        this.entities.forEach(entity => entity.destroy());
        this.entities.clear();
    }

    getPlayer() {
        return this.player;
    }

    getGameState() {
        return this.gameState;
    }

    // Event system
    on(event, callback) {
        if (!this.eventListeners.has(event)) {
            this.eventListeners.set(event, []);
        }
        this.eventListeners.get(event).push(callback);
    }

    emit(event, data) {
        if (this.eventListeners.has(event)) {
            this.eventListeners.get(event).forEach(callback => callback(data));
        }
    }

    // Debug methods
    getDebugInfo() {
        return {
            gameState: this.gameState,
            entityCount: this.entities.size,
            enemyCount: this.enemyManager.getEnemyCount(),
            playerPosition: this.player.position,
            environmentObjects: this.environmentManager.getSpawnedObjects().length
        };
    }
}

/**
 * Enemy Manager - handles all enemy-related operations
 */
class EnemyManager {
    constructor(scene) {
        this.scene = scene;
        this.enemies = [];
        this.maxEnemies = 6;
    }

    async spawnRandomEnemies(count, spawnRadius) {
        console.log(`Spawning ${count} enemies...`);

        for (let i = 0; i < count; i++) {
            const position = this.generateSpawnPosition(spawnRadius);
            console.log(`Enemy ${i} spawned at:`, position);
            const enemy = SkeletonFactory.create(this.scene, { position });
            await enemy.init();
            this.enemies.push(enemy);
        }

        console.log(`Successfully spawned ${this.enemies.length} enemies`);
    }

    generateSpawnPosition(spawnRadius) {
        // Spawn enemies in the left endzone (negative X side of football field)
        const x = -45 + Math.random() * -10; // Between X = -45 and -55 (left endzone)
        const z = -25 + Math.random() * 50;  // Random Z between -25 and 25 (field width)

        return new BABYLON.Vector3(x, 0, z);
    }

    setTargetForAllEnemies(target) {
        this.enemies.forEach(enemy => {
            enemy.setTarget(target);
        });
    }

    update(deltaTime) {
        // Remove dead enemies
        this.enemies = this.enemies.filter(enemy => {
            if (!enemy.isActive) {
                enemy.destroy();
                return false;
            }
            return true;
        });

        // Update remaining enemies
        this.enemies.forEach(enemy => {
            enemy.update(deltaTime);
        });
    }

    getEnemyCount() {
        return this.enemies.length;
    }

    getEnemies() {
        return [...this.enemies];
    }

    clearAllEnemies() {
        this.enemies.forEach(enemy => enemy.destroy());
        this.enemies = [];
    }

    spawnEnemy(type, position) {
        const enemy = SkeletonFactory.create(this.scene, { type, position });
        enemy.init().then(() => {
            this.enemies.push(enemy);
        });
        return enemy;
    }
}

/**
 * Game state enumeration
 */
const GameState = {
    INITIALIZING: 'initializing',
    LOADING: 'loading',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'gameOver',
    ERROR: 'error'
};