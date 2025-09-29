/**
 * Base Enemy class
 */
class Enemy extends Entity {
    constructor(scene, config = {}) {
        super(scene, config);

        this.type = config.type || 'basic';
        this.speed = config.speed || 2.0;
        this.attackDistance = config.attackDistance || 1.5;
        this.health = config.health || 100;
        this.damage = config.damage || 10;
        this.animationGroups = [];
        this.currentAnimation = null;
        this.target = null;
        this.state = EnemyState.SPAWNING;
        this.attackCooldown = 0;
        this.attackRate = 1.0; // Attacks per second
        this.maxHealth = this.health;
        this.healthBar = null;
    }

    async init() {
        await this.loadModel();
        this.setupAnimations();
        this.createHealthBar();
        this.addPhysics(BABYLON.PhysicsImpostor.BoxImpostor, { mass: 1, restitution: 0.1 });
        this.state = EnemyState.IDLE;
        console.log(`Enemy ${this.id} initialized at position:`, this.position);
    }

    async loadModel() {
        const modelPath = `assets/enemies/${this.type}.glb`;

        try {
            console.log(`Loading enemy model: ${modelPath}`);
            const result = await BABYLON.SceneLoader.ImportMeshAsync("", "", modelPath, this.scene);

            if (result.meshes.length > 0) {
                this.mesh = result.meshes[0];
                this.animationGroups = result.animationGroups || [];

                // Apply initial transform
                this.mesh.position.copyFrom(this.position);
                this.mesh.rotation.copyFrom(this.rotation);
                this.mesh.scaling.copyFrom(this.scale);

                console.log(`Enemy ${this.type} loaded successfully, mesh:`, this.mesh);
                console.log(`Enemy ${this.id} initial position:`, this.position);
            } else {
                console.error(`No meshes found in model: ${modelPath}`);
                // Create a fallback mesh if model fails to load
                this.createFallbackMesh();
            }
        } catch (error) {
            console.error(`Failed to load enemy model: ${this.type}`, error);
            // Create a fallback mesh if model fails to load
            this.createFallbackMesh();
        }
    }

    createFallbackMesh() {
        console.log(`Creating fallback mesh for enemy ${this.id}`);
        // Create a simple box as fallback
        this.mesh = BABYLON.MeshBuilder.CreateBox(`enemy_${this.id}`, {size: 1}, this.scene);

        // Make it red so we can see it's a fallback
        const material = new BABYLON.StandardMaterial(`enemyMat_${this.id}`, this.scene);
        material.diffuseColor = new BABYLON.Color3(1, 0, 0);
        this.mesh.material = material;

        // Apply initial transform
        this.mesh.position.copyFrom(this.position);
        this.mesh.rotation.copyFrom(this.rotation);
        this.mesh.scaling.copyFrom(this.scale);

        console.log(`Fallback mesh created for enemy ${this.id} at position:`, this.position);
    }

    setupAnimations() {
        if (this.animationGroups.length === 0) return;

        // Find and categorize animations
        this.animations = {
            idle: null,
            walk: null,
            run: null,
            attack: null
        };

        this.animationGroups.forEach(animGroup => {
            const name = animGroup.name.toLowerCase();

            if (name.includes('idle')) {
                this.animations.idle = animGroup;
            } else if (name.includes('walk')) {
                this.animations.walk = animGroup;
            } else if (name.includes('run')) {
                this.animations.run = animGroup;
            } else if (name.includes('attack')) {
                this.animations.attack = animGroup;
            }
        });

        // Start with idle animation
        this.playAnimation('idle');
    }

    createHealthBar() {
        // Create health bar background
        const healthBarBg = BABYLON.MeshBuilder.CreatePlane("healthBarBg_" + this.id, {
            width: 1.5,
            height: 0.2
        }, this.scene);

        const bgMaterial = new BABYLON.StandardMaterial("healthBarBgMat_" + this.id, this.scene);
        bgMaterial.diffuseColor = new BABYLON.Color3(0.2, 0.2, 0.2);
        bgMaterial.emissiveColor = new BABYLON.Color3(0.1, 0.1, 0.1);
        healthBarBg.material = bgMaterial;

        // Create health bar fill
        const healthBarFill = BABYLON.MeshBuilder.CreatePlane("healthBarFill_" + this.id, {
            width: 1.4,
            height: 0.15
        }, this.scene);

        const fillMaterial = new BABYLON.StandardMaterial("healthBarFillMat_" + this.id, this.scene);
        fillMaterial.diffuseColor = new BABYLON.Color3(0, 1, 0);
        fillMaterial.emissiveColor = new BABYLON.Color3(0, 0.3, 0);
        healthBarFill.material = fillMaterial;

        // Position health bars above the enemy
        healthBarBg.position = new BABYLON.Vector3(0, 2.5, 0);
        healthBarFill.position = new BABYLON.Vector3(0, 2.5, 0.01);

        // Make health bars face the camera
        healthBarBg.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;
        healthBarFill.billboardMode = BABYLON.Mesh.BILLBOARDMODE_ALL;

        // Store references
        this.healthBar = {
            background: healthBarBg,
            fill: healthBarFill,
            fillMaterial: fillMaterial
        };

        // Parent to enemy position
        if (this.mesh) {
            healthBarBg.setParent(this.mesh);
            healthBarFill.setParent(this.mesh);
        } else {
            // If no mesh yet, position at entity position
            healthBarBg.position.addInPlace(this.position);
            healthBarFill.position.addInPlace(this.position);
        }
    }

    updateHealthBar() {
        if (!this.healthBar) return;

        const healthPercent = Math.max(0, this.health / this.maxHealth);

        // Update health bar width
        this.healthBar.fill.scaling.x = healthPercent;

        // Change color based on health
        if (healthPercent > 0.7) {
            this.healthBar.fillMaterial.diffuseColor = new BABYLON.Color3(0, 1, 0); // Green
            this.healthBar.fillMaterial.emissiveColor = new BABYLON.Color3(0, 0.3, 0);
        } else if (healthPercent > 0.3) {
            this.healthBar.fillMaterial.diffuseColor = new BABYLON.Color3(1, 1, 0); // Yellow
            this.healthBar.fillMaterial.emissiveColor = new BABYLON.Color3(0.3, 0.3, 0);
        } else {
            this.healthBar.fillMaterial.diffuseColor = new BABYLON.Color3(1, 0, 0); // Red
            this.healthBar.fillMaterial.emissiveColor = new BABYLON.Color3(0.3, 0, 0);
        }

        // Hide health bar if at full health (optional)
        const visible = healthPercent < 1.0;
        this.healthBar.background.setEnabled(visible);
        this.healthBar.fill.setEnabled(visible);
    }

    playAnimation(animationName) {
        if (!this.animations[animationName]) return;

        // Stop current animation
        if (this.currentAnimation) {
            this.currentAnimation.stop();
        }

        // Play new animation
        this.currentAnimation = this.animations[animationName];
        this.currentAnimation.start(true, 1.0, this.currentAnimation.from, this.currentAnimation.to, false);
    }

    update(deltaTime) {
        if (!this.isActive || !this.mesh) return;

        switch (this.state) {
            case EnemyState.IDLE:
                this.handleIdleState(deltaTime);
                break;
            case EnemyState.STALKING:
                this.handleStalkingState(deltaTime);
                break;
            case EnemyState.ATTACKING:
                this.handleAttackingState(deltaTime);
                break;
        }

        // Ensure enemy stays on ground and sync mesh position
        this.position.y = 0;
        if (this.mesh) {
            this.mesh.position.x = this.position.x;
            this.mesh.position.y = this.position.y;
            this.mesh.position.z = this.position.z;
            // Rotation is now handled in moveTowards() and lookAt() methods
        }
    }

    handleIdleState(deltaTime) {
        if (this.target) {
           // console.log(`Enemy ${this.id} transitioning from IDLE to STALKING`);
            this.state = EnemyState.STALKING;
            this.playAnimation('walk');
        }
    }

    handleStalkingState(deltaTime) {
        if (!this.target) {
            this.state = EnemyState.IDLE;
            this.playAnimation('idle');
            return;
        }

        const distanceToTarget = this.distanceTo(this.target);

        // Check for invalid distance
        if (isNaN(distanceToTarget)) {
            console.error(`Enemy ${this.id} got NaN distance! Target:`, this.target);
            return;
        }

        // Debug logging - show positions and distance (occasional)
        if (Math.random() < 0.05) { // 5% chance to log
            const targetPos = this.target instanceof Entity ? this.target.position :
                              (this.target.position ? this.target.position : this.target);
           // console.log(`Enemy ${this.id}: pos(${this.position.x.toFixed(1)}, ${this.position.z.toFixed(1)}) -> target(${targetPos.x.toFixed(1)}, ${targetPos.z.toFixed(1)}) distance: ${distanceToTarget.toFixed(2)} attackDist: ${this.attackDistance}`);
        }

        if (distanceToTarget > this.attackDistance) {
            // Move toward target aggressively (this will handle rotation automatically)
            this.moveTowards(this.target, deltaTime);
            // Only play run animation if not already playing it
            if (this.currentAnimation !== this.animations.run) {
                this.playAnimation('run');
            }
        } else {
            // Close enough to attack - switch to attacking state
           /// console.log(`Enemy ${this.id} switching to attack mode - distance ${distanceToTarget.toFixed(2)} <= ${this.attackDistance}`);
            this.state = EnemyState.ATTACKING;
            this.attackCooldown = 0; // Allow immediate attack

            // Face the target when attacking (but not moving)
            this.lookAt(this.target);
        }
    }

    handleAttackingState(deltaTime) {
        if (!this.target) {
            this.state = EnemyState.IDLE;
            this.playAnimation('idle');
            return;
        }

        const distanceToTarget = this.distanceTo(this.target);

        // If target moved away, go back to stalking
        if (distanceToTarget > this.attackDistance + 0.5) {
            this.state = EnemyState.STALKING;
            return;
        }

        // Handle attack cooldown
        this.attackCooldown -= deltaTime;

        if (this.attackCooldown <= 0) {
            // Perform attack
            this.attack(this.target);
            this.attackCooldown = 0.5; // Short cooldown between attacks

            // After attacking, briefly return to stalking to create pursuit behavior
            this.state = EnemyState.STALKING;
        }

        // Face the target while attacking
        this.lookAt(this.target);
    }

    moveTowards(target, deltaTime) {
        if (!target) return;

        const targetPos = target instanceof Entity ? target.position :
                          (target.position ? target.position : target);

        if (!targetPos) return;

        // Create fresh Vector3 objects to avoid reference issues
        const targetVector = new BABYLON.Vector3(
            targetPos.x || 0,
            targetPos.y || 0,
            targetPos.z || 0
        );

        const myPosition = new BABYLON.Vector3(
            this.position.x || 0,
            this.position.y || 0,
            this.position.z || 0
        );

        const direction = targetVector.subtract(myPosition);
        const length = direction.length();

        if (length > 0) {
            direction.scaleInPlace(1 / length); // Normalize
            const moveDistance = this.speed * deltaTime;
            const movement = direction.scale(moveDistance);

            // Update position directly
            this.position.x += movement.x;
            this.position.z += movement.z;

            // Immediately update mesh position
            if (this.mesh) {
                this.mesh.position.x = this.position.x;
                this.mesh.position.z = this.position.z;

                // Make enemy face the target directly while moving
                this.mesh.lookAt(targetVector);
            }
        }
    }

    moveAway(target, deltaTime) {
        if (!target) return;

        const targetPos = target instanceof Entity ? target.position :
                          (target.position ? target.position : target);

        if (!targetPos) return;

        // Create fresh Vector3 objects to avoid reference issues
        const targetVector = new BABYLON.Vector3(
            targetPos.x || 0,
            targetPos.y || 0,
            targetPos.z || 0
        );

        const myPosition = new BABYLON.Vector3(
            this.position.x || 0,
            this.position.y || 0,
            this.position.z || 0
        );

        const direction = myPosition.subtract(targetVector);
        const length = direction.length();

        if (length > 0) {
            direction.scaleInPlace(1 / length); // Normalize
            const moveDistance = this.speed * deltaTime;
            const movement = direction.scale(moveDistance);

            // Update position directly
            this.position.x += movement.x;
            this.position.z += movement.z;

            // Calculate rotation to face movement direction
            const angle = Math.atan2(direction.x, direction.z);
            this.rotation.y = angle;

            // Immediately update mesh position and rotation
            if (this.mesh) {
                this.mesh.position.x = this.position.x;
                this.mesh.position.z = this.position.z;
                this.mesh.rotation.y = this.rotation.y;
            }
        }
    }

    setTarget(target) {
        console.log(`Enemy ${this.id} setting target:`, target?.position || target);
        console.log(`Enemy ${this.id} current state: ${this.state}`);
        this.target = target;
        if (target && this.state === EnemyState.IDLE) {
            console.log(`Enemy ${this.id} transitioning from IDLE to STALKING due to target assignment`);
            this.state = EnemyState.STALKING;
            this.playAnimation('walk');
        }
    }

    attack(target) {
        console.log(`Enemy ${this.id} attacks for ${this.damage} damage! (DISABLED FOR TESTING)`);

        // TEMPORARILY DISABLED FOR TESTING MOVEMENT
        /*
        // Deal damage to target if it has health
        if (target && target.health !== undefined) {
            target.health -= this.damage;
            console.log(`Target health: ${target.health}`);

            if (target.health <= 0) {
                console.log("Player defeated!");
                // Could trigger game over here
            }
        }
        */

        // Play attack animation once (not looping)
        if (this.animations.attack) {
            this.currentAnimation = this.animations.attack;
            this.currentAnimation.start(false, 1.0, this.currentAnimation.from, this.currentAnimation.to, false);
        }
    }

    takeDamage(damage) {
        this.health -= damage;
        this.updateHealthBar();

        console.log(`Enemy ${this.id} took ${damage} damage. Health: ${this.health}/${this.maxHealth}`);

        if (this.health <= 0) {
            this.die();
        }
    }

    die() {
        this.state = EnemyState.DEAD;
        this.playAnimation('idle'); // Could be death animation
        this.isActive = false;

        // Hide health bar when dead
        if (this.healthBar) {
            this.healthBar.background.setEnabled(false);
            this.healthBar.fill.setEnabled(false);
        }

        console.log(`Enemy ${this.id} died!`);
        // Could add death effects, loot drops, etc.
    }
}

/**
 * Enemy state enumeration
 */
const EnemyState = {
    SPAWNING: 'spawning',
    IDLE: 'idle',
    STALKING: 'stalking',
    ATTACKING: 'attacking',
    DEAD: 'dead'
};

/**
 * Skeleton Enemy class
 */
class SkeletonEnemy extends Enemy {
    constructor(scene, config = {}) {
        const skeletonConfig = {
            ...config,
            speed: 1.5 + Math.random() * 1.0, // Slower: 1.5-2.5 instead of 3.0-5.0
            attackDistance: 0.5, // Distance at which enemy attacks - very close
            health: 50 + Math.random() * 50,
            damage: 10 + Math.random() * 5
        };

        super(scene, skeletonConfig);
    }
}

/**
 * Skeleton factory for creating different skeleton types
 */
class SkeletonFactory {
    static types = ['Skeleton_Mage', 'Skeleton_Minion', 'Skeleton_Rogue', 'Skeleton_Warrior'];

    static create(scene, config = {}) {
        const type = config.type || this.getRandomType();

        return new SkeletonEnemy(scene, {
            ...config,
            type: type
        });
    }

    static getRandomType() {
        return this.types[Math.floor(Math.random() * this.types.length)];
    }
}