/**
 * Environment Manager - handles all environment asset loading and placement
 */
class EnvironmentManager {
    constructor(scene) {
        this.scene = scene;
        this.loadedAssets = new Map();
        this.spawnedObjects = [];
        this.assetCategories = this.defineAssetCategories();
    }

    defineAssetCategories() {
        return {
            trees: {
                common: ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5'],
                pine: ['Pine_1', 'Pine_2', 'Pine_3', 'Pine_4', 'Pine_5'],
                twisted: ['TwistedTree_1', 'TwistedTree_2', 'TwistedTree_3', 'TwistedTree_4', 'TwistedTree_5'],
                dead: ['DeadTree_1', 'DeadTree_2', 'DeadTree_3', 'DeadTree_4', 'DeadTree_5']
            },
            vegetation: {
                bushes: ['Bush_Common', 'Bush_Common_Flowers'],
                grass: ['Grass_Common_Short', 'Grass_Common_Tall', 'Grass_Wispy_Short', 'Grass_Wispy_Tall'],
                plants: ['Plant_1', 'Plant_1_Big', 'Plant_7', 'Plant_7_Big'],
                flowers: ['Flower_3_Group', 'Flower_3_Single', 'Flower_4_Group', 'Flower_4_Single'],
                ferns: ['Fern_1'],
                clover: ['Clover_1', 'Clover_2']
            },
            rocks: {
                medium: ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'],
                pebbles_round: ['Pebble_Round_1', 'Pebble_Round_2', 'Pebble_Round_3', 'Pebble_Round_4', 'Pebble_Round_5'],
                pebbles_square: ['Pebble_Square_1', 'Pebble_Square_2', 'Pebble_Square_3', 'Pebble_Square_4', 'Pebble_Square_5', 'Pebble_Square_6']
            },
            fungi: {
                mushrooms: ['Mushroom_Common', 'Mushroom_Laetiporus']
            }
        };
    }

    async generateRandomEnvironment() {
        console.log("Generating random environment...");

        try {
            const generators = [
                { assets: this.getAllTrees(), config: { count: this.randomBetween(5, 8), minDistance: 4, maxDistance: 15, scale: { min: 0.8, max: 1.4 } } },
                { assets: this.assetCategories.vegetation.bushes, config: { count: this.randomBetween(8, 12), minDistance: 2, maxDistance: 12, scale: { min: 0.6, max: 1.2 } } },
                { assets: this.assetCategories.vegetation.grass, config: { count: this.randomBetween(10, 15), minDistance: 1, maxDistance: 8, scale: { min: 0.6, max: 1.3 } } },
                { assets: this.assetCategories.vegetation.flowers, config: { count: this.randomBetween(6, 10), minDistance: 1.5, maxDistance: 10, scale: { min: 0.7, max: 1.1 } } },
                { assets: this.assetCategories.vegetation.plants, config: { count: this.randomBetween(8, 12), minDistance: 1, maxDistance: 9, scale: { min: 0.5, max: 1.0 } } },
                { assets: this.assetCategories.rocks.medium, config: { count: this.randomBetween(3, 6), minDistance: 4, maxDistance: 14, scale: { min: 0.7, max: 1.5 } } }
            ];

            for (const generator of generators) {
                await this.placeAssetGroup(generator.assets, generator.config);
            }

            console.log("Environment generation complete!");

        } catch (error) {
            console.error("Error generating environment:", error);
        }
    }

    getAllTrees() {
        return [
            ...this.assetCategories.trees.common,
            ...this.assetCategories.trees.pine,
            ...this.assetCategories.trees.twisted
        ];
    }

    async placeAssetGroup(assetNames, config) {
        const { count, minDistance, maxDistance, scale } = config;

        for (let i = 0; i < count; i++) {
            const randomAsset = assetNames[Math.floor(Math.random() * assetNames.length)];
            const position = this.generateRandomPosition(minDistance, maxDistance);
            const assetScale = this.randomBetween(scale.min, scale.max);

            await this.placeAsset(randomAsset, position, assetScale);
        }
    }

    async placeAsset(assetName, position, scale = 1.0) {
        try {
            // Load asset if not already cached
            if (!this.loadedAssets.has(assetName)) {
                await this.loadAsset(assetName);
            }

            // Create instance or clone
            const instance = this.createAssetInstance(assetName, position, scale);
            if (instance) {
                this.spawnedObjects.push({
                    name: assetName,
                    mesh: instance,
                    position: position.clone()
                });
            }

        } catch (error) {
            console.warn(`Failed to place asset: ${assetName}`, error);
        }
    }

    async loadAsset(assetName) {
        try {
            const result = await BABYLON.SceneLoader.ImportMeshAsync(
                "",
                "assets/environment/",
                assetName + ".gltf",
                this.scene
            );

            // Find mesh with geometry
            let meshWithGeometry = this.findMeshWithGeometry(result.meshes);

            if (!meshWithGeometry) {
                this.loadedAssets.set(assetName, result.meshes);
            } else {
                this.loadedAssets.set(assetName, meshWithGeometry);
            }
        } catch (error) {
            console.warn(`Failed to load asset: ${assetName}, using fallback`, error);
            // Create a fallback mesh based on asset type
            const fallbackMesh = this.createFallbackMesh(assetName);
            this.loadedAssets.set(assetName, fallbackMesh);
        }
    }

    createFallbackMesh(assetName) {
        let fallbackMesh;

        if (assetName.includes('Tree') || assetName.includes('Pine')) {
            // Create a simple tree-like shape
            fallbackMesh = BABYLON.MeshBuilder.CreateCylinder(assetName + "_fallback", {
                height: 3,
                diameterTop: 0.5,
                diameterBottom: 0.2
            }, this.scene);
            fallbackMesh.material = this.createFallbackMaterial("tree");
        } else if (assetName.includes('Rock')) {
            // Create a simple rock-like shape
            fallbackMesh = BABYLON.MeshBuilder.CreateBox(assetName + "_fallback", {
                width: 1,
                height: 0.5,
                depth: 1
            }, this.scene);
            fallbackMesh.material = this.createFallbackMaterial("rock");
        } else if (assetName.includes('Bush') || assetName.includes('Plant')) {
            // Create a simple bush-like shape
            fallbackMesh = BABYLON.MeshBuilder.CreateSphere(assetName + "_fallback", {
                diameter: 0.8
            }, this.scene);
            fallbackMesh.material = this.createFallbackMaterial("plant");
        } else {
            // Generic fallback
            fallbackMesh = BABYLON.MeshBuilder.CreateBox(assetName + "_fallback", {
                size: 0.5
            }, this.scene);
            fallbackMesh.material = this.createFallbackMaterial("generic");
        }

        // Hide the original and store for cloning/instancing
        fallbackMesh.setEnabled(false);
        return fallbackMesh;
    }

    createFallbackMaterial(type) {
        const materialName = `fallback_${type}_material`;
        let material = this.scene.getMaterialByName(materialName);

        if (!material) {
            material = new BABYLON.StandardMaterial(materialName, this.scene);

            switch (type) {
                case "tree":
                    material.diffuseColor = new BABYLON.Color3(0.4, 0.2, 0.1);
                    break;
                case "rock":
                    material.diffuseColor = new BABYLON.Color3(0.5, 0.5, 0.5);
                    break;
                case "plant":
                    material.diffuseColor = new BABYLON.Color3(0.2, 0.6, 0.2);
                    break;
                default:
                    material.diffuseColor = new BABYLON.Color3(0.7, 0.7, 0.7);
            }
        }

        return material;
    }

    findMeshWithGeometry(meshes) {
        for (let mesh of meshes) {
            if (mesh.geometry || (mesh.getVerticesData && mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind))) {
                return mesh;
            }
        }
        return null;
    }

    createAssetInstance(assetName, position, scale) {
        const originalMesh = this.loadedAssets.get(assetName);
        let instance;

        if (Array.isArray(originalMesh)) {
            // Clone hierarchy
            const clonedMeshes = originalMesh.map(mesh =>
                mesh.clone(assetName + "_clone_" + this.generateUniqueId())
            );
            instance = clonedMeshes[0];
        } else {
            // Create instance or clone
            try {
                instance = originalMesh.createInstance(assetName + "_instance_" + this.generateUniqueId());
            } catch (error) {
                instance = originalMesh.clone(assetName + "_clone_" + this.generateUniqueId());
            }
        }

        if (instance) {
            // Apply transform
            instance.position.copyFrom(position);
            instance.rotation.y = Math.random() * Math.PI * 2;
            instance.scaling.setAll(scale);

            // Add physics for substantial objects
            if (this.shouldHavePhysics(assetName)) {
                instance.physicsImpostor = new BABYLON.PhysicsImpostor(
                    instance,
                    BABYLON.PhysicsImpostor.BoxImpostor,
                    { mass: 0, restitution: 0.1 },
                    this.scene
                );
            }
        }

        return instance;
    }

    shouldHavePhysics(assetName) {
        return assetName.includes('Tree') || assetName.includes('Rock_Medium');
    }

    generateRandomPosition(minDistance, maxDistance) {
        const angle = Math.random() * Math.PI * 2;
        const distance = minDistance + Math.random() * (maxDistance - minDistance);
        const x = Math.cos(angle) * distance;
        const z = Math.sin(angle) * distance;

        return new BABYLON.Vector3(x, 0, z);
    }

    generateUniqueId() {
        return Math.random().toString(36).substr(2, 9);
    }

    randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    /**
     * Clean up all spawned environment objects
     */
    clearEnvironment() {
        this.spawnedObjects.forEach(obj => {
            if (obj.mesh && obj.mesh.dispose) {
                if (obj.mesh.physicsImpostor) {
                    obj.mesh.physicsImpostor.dispose();
                }
                obj.mesh.dispose();
            }
        });

        this.spawnedObjects = [];
        console.log("Environment cleared");
    }

    /**
     * Get all spawned objects (for collision detection, etc.)
     */
    getSpawnedObjects() {
        return this.spawnedObjects.filter(obj => obj.mesh && !obj.mesh.isDisposed());
    }

    /**
     * Regenerate the entire environment
     */
    async regenerateEnvironment() {
        this.clearEnvironment();
        await this.generateRandomEnvironment();
    }
}