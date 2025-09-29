/**
 * Base Entity class for all game objects
 */
class Entity {
    constructor(scene, config = {}) {
        this.scene = scene;
        this.mesh = null;
        this.position = config.position || new BABYLON.Vector3(0, 0, 0);
        this.rotation = config.rotation || new BABYLON.Vector3(0, 0, 0);
        this.scale = config.scale || new BABYLON.Vector3(1, 1, 1);
        this.isActive = true;
        this.id = Entity.generateId();
    }

    static generateId() {
        return 'entity_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Initialize the entity (abstract method)
     */
    async init() {
        throw new Error('init() method must be implemented by subclass');
    }

    /**
     * Update the entity each frame
     */
    update(deltaTime) {
        // Base update logic - can be overridden
        if (this.mesh && this.isActive) {
            this.mesh.position.copyFrom(this.position);
            this.mesh.rotation.copyFrom(this.rotation);
            this.mesh.scaling.copyFrom(this.scale);
        }
    }

    /**
     * Set position of the entity
     */
    setPosition(x, y, z) {
        this.position.set(x, y, z);
        if (this.mesh) {
            this.mesh.position.copyFrom(this.position);
        }
    }

    /**
     * Set rotation of the entity
     */
    setRotation(x, y, z) {
        this.rotation.set(x, y, z);
        if (this.mesh) {
            this.mesh.rotation.copyFrom(this.rotation);
        }
    }

    /**
     * Set scale of the entity
     */
    setScale(x, y, z) {
        this.scale.set(x, y, z);
        if (this.mesh) {
            this.mesh.scaling.copyFrom(this.scale);
        }
    }

    /**
     * Get distance to another entity or position
     */
    distanceTo(target) {
        const targetPos = target instanceof Entity ? target.position :
                         (target.position ? target.position : target);

        const distance = BABYLON.Vector3.Distance(this.position, targetPos);

        // Debug logging for distance calculation (limited)
        if (this.id && this.id.includes('enemy') && Math.random() < 0.1) {
            console.log(`${this.id}: distance to target = ${distance.toFixed(2)}`);
            console.log(`  Enemy pos: (${this.position.x.toFixed(1)}, ${this.position.z.toFixed(1)})`);
            console.log(`  Target pos: (${targetPos.x.toFixed(1)}, ${targetPos.z.toFixed(1)})`);
        }

        return distance;
    }

    /**
     * Look at target position
     */
    lookAt(target) {
        if (!this.mesh) return;

        const targetPos = target instanceof Entity ? target.position : target;
        if (!targetPos) return;

        // Ensure we have a proper Vector3 object
        const lookAtVector = targetPos instanceof BABYLON.Vector3 ? targetPos :
                            new BABYLON.Vector3(targetPos.x || 0, targetPos.y || 0, targetPos.z || 0);

        this.mesh.lookAt(lookAtVector);
    }

    /**
     * Destroy the entity
     */
    destroy() {
        this.isActive = false;

        // Clean up health bar if it exists (for enemies)
        if (this.healthBar) {
            if (this.healthBar.background) {
                this.healthBar.background.dispose();
            }
            if (this.healthBar.fill) {
                this.healthBar.fill.dispose();
            }
            this.healthBar = null;
        }

        if (this.mesh) {
            if (this.mesh.physicsImpostor) {
                this.mesh.physicsImpostor.dispose();
            }
            this.mesh.dispose();
            this.mesh = null;
        }
    }

    /**
     * Add physics to the entity
     */
    addPhysics(impostor = BABYLON.PhysicsImpostor.BoxImpostor, options = {}) {
        if (!this.mesh) return;

        const defaultOptions = { mass: 0, restitution: 0.3 };
        const physicsOptions = { ...defaultOptions, ...options };

        this.mesh.physicsImpostor = new BABYLON.PhysicsImpostor(
            this.mesh,
            impostor,
            physicsOptions,
            this.scene
        );
    }
}