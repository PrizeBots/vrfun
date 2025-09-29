/**
 * Debug Menu - UI modal for debugging features
 */
class DebugMenu {
    constructor(scene) {
        this.scene = scene;
        this.isVisible = false;
        this.debugPanel = null;
        this.showCollisionBoxes = false;
        this.collisionWireframes = [];
    }

    create() {
        // Create UI using Babylon.js GUI
        const advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateFullscreenUI("DebugUI");

        // Create main panel
        this.debugPanel = new BABYLON.GUI.Rectangle("debugPanel");
        this.debugPanel.widthInPixels = 300;
        this.debugPanel.heightInPixels = 400;
        this.debugPanel.cornerRadius = 10;
        this.debugPanel.color = "white";
        this.debugPanel.thickness = 2;
        this.debugPanel.background = "rgba(0, 0, 0, 0.8)";
        this.debugPanel.horizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_RIGHT;
        this.debugPanel.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
        this.debugPanel.paddingRightInPixels = 20;
        this.debugPanel.paddingTopInPixels = 20;
        this.debugPanel.isVisible = false;

        advancedTexture.addControl(this.debugPanel);

        // Create title
        const title = new BABYLON.GUI.TextBlock("debugTitle", "Debug Menu");
        title.color = "white";
        title.fontSize = 20;
        title.fontWeight = "bold";
        title.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
        title.paddingTopInPixels = 10;
        this.debugPanel.addControl(title);

        // Create collision box toggle
        const collisionToggle = BABYLON.GUI.Button.CreateSimpleButton("collisionToggle", "Show Collision Boxes: OFF");
        collisionToggle.widthInPixels = 250;
        collisionToggle.heightInPixels = 40;
        collisionToggle.color = "white";
        collisionToggle.cornerRadius = 5;
        collisionToggle.background = "rgba(50, 50, 50, 0.8)";
        collisionToggle.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_TOP;
        collisionToggle.paddingTopInPixels = 60;

        collisionToggle.onPointerUpObservable.add(() => {
            this.toggleCollisionBoxes();
            collisionToggle.textBlock.text = `Show Collision Boxes: ${this.showCollisionBoxes ? 'ON' : 'OFF'}`;
        });

        this.debugPanel.addControl(collisionToggle);

        // Create close button
        const closeButton = BABYLON.GUI.Button.CreateSimpleButton("closeDebug", "Close");
        closeButton.widthInPixels = 100;
        closeButton.heightInPixels = 30;
        closeButton.color = "white";
        closeButton.cornerRadius = 5;
        closeButton.background = "rgba(100, 50, 50, 0.8)";
        closeButton.verticalAlignment = BABYLON.GUI.Control.VERTICAL_ALIGNMENT_BOTTOM;
        closeButton.paddingBottomInPixels = 20;

        closeButton.onPointerUpObservable.add(() => {
            this.hide();
        });

        this.debugPanel.addControl(closeButton);

        console.log("Debug menu created");
    }

    show() {
        if (this.debugPanel) {
            this.debugPanel.isVisible = true;
            this.isVisible = true;
        }
    }

    hide() {
        if (this.debugPanel) {
            this.debugPanel.isVisible = false;
            this.isVisible = false;
        }
    }

    toggle() {
        if (this.isVisible) {
            this.hide();
        } else {
            this.show();
        }
    }

    toggleCollisionBoxes() {
        this.showCollisionBoxes = !this.showCollisionBoxes;

        if (this.showCollisionBoxes) {
            this.showAllCollisionBoxes();
        } else {
            this.hideAllCollisionBoxes();
        }
    }

    showAllCollisionBoxes() {
        // Clear existing wireframes
        this.hideAllCollisionBoxes();

        // Find all physics impostors in the scene
        this.scene.meshes.forEach(mesh => {
            if (mesh.physicsImpostor) {
                this.createCollisionWireframe(mesh);
            }
        });

        console.log(`Showing ${this.collisionWireframes.length} collision boxes`);
    }

    hideAllCollisionBoxes() {
        // Dispose all wireframe meshes
        this.collisionWireframes.forEach(wireframe => {
            wireframe.dispose();
        });
        this.collisionWireframes = [];
    }

    createCollisionWireframe(mesh) {
        const impostor = mesh.physicsImpostor;
        if (!impostor) return;

        let wireframeMesh;

        // Create wireframe that matches the actual mesh size, not physics impostor
        if (mesh.name.includes('glock')) {
            // Glock-specific wireframe
            wireframeMesh = BABYLON.MeshBuilder.CreateBox(
                `wireframe_${mesh.name}`,
                {
                    width: 0.5 * 1.5,   // Match fallback size * scale
                    height: 0.8 * 1.5,
                    depth: 1.2 * 1.5
                },
                this.scene
            );
        } else if (mesh.name.includes('wooden_stick')) {
            // Stick-specific wireframe
            wireframeMesh = BABYLON.MeshBuilder.CreateCylinder(
                `wireframe_${mesh.name}`,
                {
                    height: 1.2,     // Match fallback size
                    diameter: 0.08
                },
                this.scene
            );
        } else if (mesh.name.includes('groundCollider')) {
            // Ground collision box
            wireframeMesh = BABYLON.MeshBuilder.CreateBox(
                `wireframe_${mesh.name}`,
                {
                    width: 120,
                    height: 2.0,
                    depth: 60
                },
                this.scene
            );
        } else {
            // Generic fallback - use actual mesh geometry
            const boundingInfo = mesh.getBoundingInfo();
            const size = boundingInfo.boundingBox.extendSize.scale(2);

            if (impostor.type === BABYLON.PhysicsImpostor.CylinderImpostor) {
                wireframeMesh = BABYLON.MeshBuilder.CreateCylinder(
                    `wireframe_${mesh.name}`,
                    {
                        height: size.y,
                        diameter: Math.max(size.x, size.z)
                    },
                    this.scene
                );
            } else {
                wireframeMesh = BABYLON.MeshBuilder.CreateBox(
                    `wireframe_${mesh.name}`,
                    {
                        width: size.x,
                        height: size.y,
                        depth: size.z
                    },
                    this.scene
                );
            }
        }

        if (wireframeMesh) {
            // Position the wireframe at the same location as the physics mesh
            wireframeMesh.position.copyFrom(mesh.position);
            wireframeMesh.rotation.copyFrom(mesh.rotation);
            wireframeMesh.scaling.copyFrom(mesh.scaling);

            // Create yellow wireframe material
            const wireframeMaterial = new BABYLON.StandardMaterial(`wireframeMat_${mesh.name}`, this.scene);
            wireframeMaterial.diffuseColor = new BABYLON.Color3(1, 1, 0); // Yellow
            wireframeMaterial.emissiveColor = new BABYLON.Color3(0.3, 0.3, 0);
            wireframeMaterial.wireframe = true;
            wireframeMaterial.alpha = 0.8;

            wireframeMesh.material = wireframeMaterial;

            // Make sure it doesn't interfere with physics
            wireframeMesh.isPickable = false;

            // Parent to the original mesh so it moves with it
            wireframeMesh.setParent(mesh);

            this.collisionWireframes.push(wireframeMesh);
        }
    }

    // Update method to refresh collision boxes when needed
    update() {
        if (this.showCollisionBoxes) {
            // Refresh collision boxes periodically to catch new objects
            // This is called from the main game loop
        }
    }
}