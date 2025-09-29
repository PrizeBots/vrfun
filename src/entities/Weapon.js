/**
 * Base Weapon class for all weapons
 */
class Weapon extends Entity {
    constructor(scene, config = {}) {
        super(scene, config);

        this.type = config.type || 'weapon';
        this.weaponType = config.weaponType || 'melee';
        this.damage = config.damage || 10;
        this.range = config.range || 1.0;
        this.isHeld = false;
        this.holder = null;
        this.canPickup = true;
    }

    async init() {
        await this.loadModel();
        this.setupPickupBehavior();
        this.addPhysicsToWeapon();
    }

    async loadModel() {
        const modelPath = `assets/weapons/${this.type}.glb`;

        try {
            const result = await BABYLON.SceneLoader.ImportMeshAsync("", "", modelPath, this.scene);

            if (result.meshes.length > 0) {
                this.mesh = result.meshes[0];
                this.mesh.position.copyFrom(this.position);
                this.mesh.rotation.copyFrom(this.rotation);
                this.mesh.scaling.copyFrom(this.scale);

                console.log(`Weapon ${this.type} loaded successfully`);
            }
        } catch (error) {
            console.warn(`Failed to load weapon model: ${this.type}, using fallback`);
            this.createFallbackMesh();
        }
    }

    createFallbackMesh() {
        console.log(`Creating fallback mesh for ${this.type}`);

        // Create a simple fallback based on weapon type
        if (this.type === 'glock') {
            this.mesh = BABYLON.MeshBuilder.CreateBox(this.type + "_fallback", {
                width: 0.5,   // Realistic glock size
                height: 0.8,  // Realistic glock size
                depth: 1.2    // Realistic glock size
            }, this.scene);

            const material = new BABYLON.StandardMaterial(this.type + "_material", this.scene);
            material.diffuseColor = new BABYLON.Color3(0.3, 0.3, 0.3); // Slightly lighter for visibility
            this.mesh.material = material;
        } else if (this.type === 'wooden_stick') {
            this.mesh = BABYLON.MeshBuilder.CreateCylinder(this.type + "_fallback", {
                height: 1.2,  // Reasonable stick length
                diameter: 0.08 // Reasonable stick thickness
            }, this.scene);

            const material = new BABYLON.StandardMaterial(this.type + "_material", this.scene);
            material.diffuseColor = new BABYLON.Color3(0.6, 0.4, 0.2);
            this.mesh.material = material;
        } else {
            // Generic fallback
            this.mesh = BABYLON.MeshBuilder.CreateBox(this.type + "_fallback", {
                size: 0.5
            }, this.scene);

            const material = new BABYLON.StandardMaterial(this.type + "_material", this.scene);
            material.diffuseColor = new BABYLON.Color3(0.7, 0.7, 0.7);
            this.mesh.material = material;
        }

        if (this.mesh) {
            this.mesh.position.copyFrom(this.position);
            this.mesh.rotation.copyFrom(this.rotation);
            this.mesh.scaling.copyFrom(this.scale);
            this.mesh.setEnabled(true);

            console.log(`Fallback mesh created for ${this.type}`);
        }
    }

    setupPickupBehavior() {
        // This will be handled by the main game's pickup system
    }

    addPhysicsToWeapon() {
        if (!this.mesh) {
            console.warn(`No mesh found for ${this.type}, cannot add physics`);
            return;
        }

        // Choose appropriate impostor based on weapon type
        let impostor = BABYLON.PhysicsImpostor.BoxImpostor;
        if (this.type === 'wooden_stick') {
            impostor = BABYLON.PhysicsImpostor.CylinderImpostor;
        }

        // Add physics directly to the visible mesh for stable interactions
        this.mesh.physicsImpostor = new BABYLON.PhysicsImpostor(
            this.mesh,
            impostor,
            {
                mass: 2,
                restitution: 0.1,
                friction: 0.9
            },
            this.scene
        );

        // Ensure clean initial state
        if (this.mesh.physicsImpostor) {
            this.mesh.physicsImpostor.setLinearVelocity(new BABYLON.Vector3(0, 0, 0));
            this.mesh.physicsImpostor.setAngularVelocity(new BABYLON.Vector3(0, 0, 0));
        }

        console.log(`Physics added to ${this.type}`);
    }

    pickup(holder) {
        if (!this.canPickup || this.isHeld) return false;

        this.isHeld = true;
        this.holder = holder;

        // Remove physics when held
        if (this.mesh && this.mesh.physicsImpostor) {
            this.mesh.physicsImpostor.dispose();
            this.mesh.physicsImpostor = null;
        }

        console.log(`${this.type} picked up`);
        return true;
    }

    drop() {
        if (!this.isHeld) return;

        this.isHeld = false;
        this.holder = null;

        // Restore physics on the visible mesh
        if (this.mesh) {
            this.mesh.setParent(null);
            const impostor = this.type === 'wooden_stick' ? BABYLON.PhysicsImpostor.CylinderImpostor : BABYLON.PhysicsImpostor.BoxImpostor;
            this.addPhysics(impostor, { mass: 1.5, restitution: 0.1, friction: 0.9 });
        }

        console.log(`${this.type} dropped`);
    }

    // Virtual methods to be overridden
    use(target = null) {
        // Override in subclasses
    }

    canUse() {
        return this.isHeld;
    }

    destroy() {
        // Clean up collision marker if it exists
        if (this.collisionMarker) {
            this.collisionMarker.dispose();
            this.collisionMarker = null;
        }

        // Call parent destroy method (handles mesh and physics cleanup)
        super.destroy();
    }
}

/**
 * Glock pistol weapon
 */
class Glock extends Weapon {
    constructor(scene, config = {}) {
        const glockConfig = {
            ...config,
            type: 'glock',
            weaponType: 'firearm',
            damage: 25,
            range: 50,
            ammo: 17,
            maxAmmo: 17,
            fireRate: 0.2, // Seconds between shots
            scale: new BABYLON.Vector3(1.5, 1.5, 1.5) // Make glock 1.5x larger for visibility
        };

        super(scene, glockConfig);

        this.ammo = this.maxAmmo;
        this.lastShotTime = 0;
    }

    use(target = null) {
        if (!this.canShoot()) return false;

        this.shoot();
        return true;
    }

    canShoot() {
        if (!this.isHeld) return false;
        if (this.ammo <= 0) return false;

        const currentTime = Date.now() / 1000;
        if (currentTime - this.lastShotTime < this.fireRate) return false;

        return true;
    }

    shoot() {
        if (!this.canShoot()) return;

        this.ammo--;
        this.lastShotTime = Date.now() / 1000;

        console.log(`Glock fired! Ammo remaining: ${this.ammo}`);

        // Create muzzle flash effect
        this.createMuzzleFlash();

        // Perform raycast to hit enemies
        this.performRaycast();

        // Play sound effect (placeholder)
        console.log("BANG!");
    }

    createMuzzleFlash() {
        if (!this.mesh) return;

        // Create a simple muzzle flash effect
        const flash = BABYLON.MeshBuilder.CreateSphere("muzzleFlash", { diameter: 0.1 }, this.scene);
        flash.position = this.mesh.position.clone();
        flash.position.z += 0.15; // Forward from gun

        const flashMaterial = new BABYLON.StandardMaterial("flashMat", this.scene);
        flashMaterial.emissiveColor = new BABYLON.Color3(1, 1, 0);
        flash.material = flashMaterial;

        // Remove flash after short duration
        setTimeout(() => {
            flash.dispose();
        }, 100);
    }

    performRaycast() {
        if (!this.mesh) return;

        // Get the forward direction of the gun
        const forward = this.mesh.getDirection(BABYLON.Vector3.Forward());
        const origin = this.mesh.position.clone();

        // Create ray
        const ray = new BABYLON.Ray(origin, forward);

        // Perform raycast
        const hit = this.scene.pickWithRay(ray);

        if (hit.hit && hit.pickedMesh) {
            console.log("Shot hit:", hit.pickedMesh.name);

            // Check if we hit an enemy
            this.checkEnemyHit(hit.pickedMesh, hit.pickedPoint);
        }
    }

    checkEnemyHit(mesh, hitPoint) {
        // Find the enemy associated with this mesh
        const gameManager = this.scene.gameManager;
        if (gameManager && gameManager.enemyManager) {
            const enemies = gameManager.enemyManager.getEnemies();

            for (let enemy of enemies) {
                if (enemy.mesh === mesh || (enemy.mesh && enemy.mesh.getChildren().includes(mesh))) {
                    enemy.takeDamage(this.damage);
                    this.createHitEffect(hitPoint);
                    console.log(`Enemy hit for ${this.damage} damage!`);
                    break;
                }
            }
        }
    }

    createHitEffect(position) {
        // Create a simple hit effect
        const hitSphere = BABYLON.MeshBuilder.CreateSphere("hitEffect", { diameter: 0.2 }, this.scene);
        hitSphere.position = position;

        const hitMaterial = new BABYLON.StandardMaterial("hitMat", this.scene);
        hitMaterial.emissiveColor = new BABYLON.Color3(1, 0, 0);
        hitSphere.material = hitMaterial;

        // Remove effect after short duration
        setTimeout(() => {
            hitSphere.dispose();
        }, 200);
    }

    reload() {
        this.ammo = this.maxAmmo;
        console.log("Glock reloaded");
    }

    getAmmoInfo() {
        return {
            current: this.ammo,
            max: this.maxAmmo
        };
    }
}

/**
 * Wooden stick weapon (melee)
 */
class WoodenStick extends Weapon {
    constructor(scene, config = {}) {
        const stickConfig = {
            ...config,
            type: 'wooden_stick',
            weaponType: 'melee',
            damage: 15,
            range: 1.5,
            scale: new BABYLON.Vector3(1, 1, 1) // Normal size
        };

        super(scene, stickConfig);
    }


    use(target = null) {
        if (!this.isHeld) return false;

        this.meleeAttack();
        return true;
    }

    meleeAttack() {
        console.log("Swinging wooden stick!");

        // Check for enemies in range
        this.checkMeleeHit();
    }

    checkMeleeHit() {
        if (!this.holder) return;

        const gameManager = this.scene.gameManager;
        if (gameManager && gameManager.enemyManager) {
            const enemies = gameManager.enemyManager.getEnemies();
            const playerPos = this.holder.position || this.holder;

            for (let enemy of enemies) {
                const distance = BABYLON.Vector3.Distance(
                    playerPos instanceof BABYLON.Vector3 ? playerPos : new BABYLON.Vector3(playerPos.x, playerPos.y, playerPos.z),
                    enemy.position
                );

                if (distance <= this.range) {
                    enemy.takeDamage(this.damage);
                    this.createMeleeEffect(enemy.position);
                    console.log(`Enemy hit with stick for ${this.damage} damage!`);
                }
            }
        }
    }

    createMeleeEffect(position) {
        // Create a simple melee hit effect
        const effect = BABYLON.MeshBuilder.CreateSphere("meleeEffect", { diameter: 0.3 }, this.scene);
        effect.position = position.clone();
        effect.position.y += 1;

        const material = new BABYLON.StandardMaterial("meleeMat", this.scene);
        material.emissiveColor = new BABYLON.Color3(1, 1, 0);
        effect.material = material;

        setTimeout(() => {
            effect.dispose();
        }, 300);
    }
}