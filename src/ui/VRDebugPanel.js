/**
 * VR Debug Panel - Always visible debug interface for VR testing
 */
class VRDebugPanel {
    constructor(scene) {
        this.scene = scene;
        this.panel = null;
        this.advancedTexture = null;
        this.debugData = {
            controllers: 0,
            highlightedWeapon: "none",
            heldWeapon: "none",
            teleportStatus: "unknown",
            lastPickupAttempt: "none",
            weaponStates: {}
        };
        this.toggles = {};
    }

    create() {
        // Create a small plane mesh for VR UI (positioned in VR space)
        this.panel = BABYLON.MeshBuilder.CreatePlane("vrDebugPanel", {
            width: 2,
            height: 2.5
        }, this.scene);

        // Default position in front of camera; if XR available we'll parent to XR camera below
        this.panel.position = new BABYLON.Vector3(0, 1.5, 1.5);
        this.panel.rotationQuaternion = BABYLON.Quaternion.Identity();

        // Create advanced texture for UI
        this.advancedTexture = BABYLON.GUI.AdvancedDynamicTexture.CreateForMesh(this.panel);
        this.advancedTexture.name = "VRDebugPanelTexture";

        // Create main container
        const mainPanel = new BABYLON.GUI.Rectangle("debugContainer");
        mainPanel.widthInPixels = 400;
        mainPanel.heightInPixels = 500;
        mainPanel.cornerRadius = 10;
        mainPanel.color = "white";
        mainPanel.thickness = 2;
        mainPanel.background = "rgba(0, 0, 0, 0.9)";
        this.advancedTexture.addControl(mainPanel);

        // Create title
        const title = new BABYLON.GUI.TextBlock("debugTitle", "VR Debug Panel");
        title.color = "white";
        title.fontSize = 24;
        title.fontWeight = "bold";
        title.top = "-200px";
        mainPanel.addControl(title);

        // Create info display area
        this.createInfoDisplay(mainPanel);

        // Create toggle controls
        this.createToggleControls(mainPanel);

        // Create action buttons
        this.createActionButtons(mainPanel);

        console.log("VR Debug Panel created as flat UI overlay");
        return mainPanel;
    }

    attachToXRCamera(xrHelper) {
        try {
            const xrCamera = xrHelper && xrHelper.baseExperience && xrHelper.baseExperience.camera;
            if (xrCamera && this.panel) {
                this.panel.setParent(xrCamera);
                this.panel.position = new BABYLON.Vector3(0.3, 0.1, 1.2); // Slightly to the right and forward
                this.panel.rotationQuaternion = BABYLON.Quaternion.Identity();
                this.panel.isPickable = true; // Allow interaction
                console.log("VR Debug Panel attached to XR camera");
            }
        } catch (e) {
            console.warn("Failed to attach VRDebugPanel to XR camera:", e.message);
        }
    }

    createInfoDisplay(parent) {
        // Controller info
        this.controllerInfo = new BABYLON.GUI.TextBlock("controllerInfo", "Controllers: 0");
        this.controllerInfo.color = "lime";
        this.controllerInfo.fontSize = 16;
        this.controllerInfo.top = "-120px";
        this.controllerInfo.left = "-250px";
        this.controllerInfo.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
        parent.addControl(this.controllerInfo);

        // Weapon highlight info
        this.highlightInfo = new BABYLON.GUI.TextBlock("highlightInfo", "Highlighted: none");
        this.highlightInfo.color = "yellow";
        this.highlightInfo.fontSize = 16;
        this.highlightInfo.top = "-90px";
        this.highlightInfo.left = "-250px";
        this.highlightInfo.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
        parent.addControl(this.highlightInfo);

        // Held weapon info
        this.heldInfo = new BABYLON.GUI.TextBlock("heldInfo", "Held: none");
        this.heldInfo.color = "cyan";
        this.heldInfo.fontSize = 16;
        this.heldInfo.top = "-60px";
        this.heldInfo.left = "-250px";
        this.heldInfo.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
        parent.addControl(this.heldInfo);

        // Last action info
        this.actionInfo = new BABYLON.GUI.TextBlock("actionInfo", "Last Action: none");
        this.actionInfo.color = "orange";
        this.actionInfo.fontSize = 16;
        this.actionInfo.top = "-30px";
        this.actionInfo.left = "-250px";
        this.actionInfo.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
        parent.addControl(this.actionInfo);

        // Teleport status
        this.teleportInfo = new BABYLON.GUI.TextBlock("teleportInfo", "Teleport: unknown");
        this.teleportInfo.color = "pink";
        this.teleportInfo.fontSize = 16;
        this.teleportInfo.top = "0px";
        this.teleportInfo.left = "-250px";
        this.teleportInfo.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
        parent.addControl(this.teleportInfo);
    }

    createToggleControls(parent) {
        // Collision boxes toggle
        const collisionToggle = BABYLON.GUI.Button.CreateSimpleButton("collisionToggle", "Collision Boxes: OFF");
        collisionToggle.widthInPixels = 200;
        collisionToggle.heightInPixels = 40;
        collisionToggle.color = "white";
        collisionToggle.cornerRadius = 5;
        collisionToggle.background = "rgba(50, 50, 100, 0.8)";
        collisionToggle.top = "50px";
        collisionToggle.left = "-200px";

        collisionToggle.onPointerUpObservable.add(() => {
            if (window.game && window.game.debugMenu) {
                window.game.debugMenu.toggleCollisionBoxes();
                const isOn = window.game.debugMenu.showCollisionBoxes;
                collisionToggle.textBlock.text = `Collision Boxes: ${isOn ? 'ON' : 'OFF'}`;
                this.logAction(`Collision boxes ${isOn ? 'enabled' : 'disabled'}`);
            }
        });

        parent.addControl(collisionToggle);
        this.toggles.collision = collisionToggle;

        // Weapon highlighting toggle
        const highlightToggle = BABYLON.GUI.Button.CreateSimpleButton("highlightToggle", "Weapon Highlight: ON");
        highlightToggle.widthInPixels = 200;
        highlightToggle.heightInPixels = 40;
        highlightToggle.color = "white";
        highlightToggle.cornerRadius = 5;
        highlightToggle.background = "rgba(50, 100, 50, 0.8)";
        highlightToggle.top = "100px";
        highlightToggle.left = "-200px";

        this.highlightEnabled = true;
        highlightToggle.onPointerUpObservable.add(() => {
            this.highlightEnabled = !this.highlightEnabled;
            highlightToggle.textBlock.text = `Weapon Highlight: ${this.highlightEnabled ? 'ON' : 'OFF'}`;
            this.logAction(`Weapon highlighting ${this.highlightEnabled ? 'enabled' : 'disabled'}`);

            // If disabled, remove any current highlight
            if (!this.highlightEnabled && window.game && window.game.highlightedWeapon) {
                window.game.removeHighlight(window.game.highlightedWeapon);
                window.game.highlightedWeapon = null;
            }
        });

        parent.addControl(highlightToggle);
        this.toggles.highlight = highlightToggle;

        // Collision marker toggle
        const collisionMarkerToggle = BABYLON.GUI.Button.CreateSimpleButton("collisionMarkerToggle", "Collision Markers: ON");
        collisionMarkerToggle.widthInPixels = 200;
        collisionMarkerToggle.heightInPixels = 40;
        collisionMarkerToggle.color = "white";
        collisionMarkerToggle.cornerRadius = 5;
        collisionMarkerToggle.background = "rgba(100, 50, 100, 0.8)";
        collisionMarkerToggle.top = "150px";
        collisionMarkerToggle.left = "-200px";

        this.collisionMarkersEnabled = true;
        collisionMarkerToggle.onPointerUpObservable.add(() => {
            this.collisionMarkersEnabled = !this.collisionMarkersEnabled;
            collisionMarkerToggle.textBlock.text = `Collision Markers: ${this.collisionMarkersEnabled ? 'ON' : 'OFF'}`;
            this.logAction(`Collision markers ${this.collisionMarkersEnabled ? 'enabled' : 'disabled'}`);

            // Toggle collision markers visibility
            if (window.game) {
                this.toggleCollisionMarkers();
            }
        });

        parent.addControl(collisionMarkerToggle);
        this.toggles.collisionMarkers = collisionMarkerToggle;
    }

    createActionButtons(parent) {
        // Drop weapon button
        const dropButton = BABYLON.GUI.Button.CreateSimpleButton("dropButton", "Drop Weapon");
        dropButton.widthInPixels = 150;
        dropButton.heightInPixels = 40;
        dropButton.color = "white";
        dropButton.cornerRadius = 5;
        dropButton.background = "rgba(100, 50, 50, 0.8)";
        dropButton.top = "50px";
        dropButton.left = "100px";

        dropButton.onPointerUpObservable.add(() => {
            if (window.game) {
                window.game.dropWeapon();
                this.logAction("Weapon dropped via button");
            }
        });

        parent.addControl(dropButton);

        // Restart game button
        const restartButton = BABYLON.GUI.Button.CreateSimpleButton("restartButton", "Restart Game");
        restartButton.widthInPixels = 150;
        restartButton.heightInPixels = 40;
        restartButton.color = "white";
        restartButton.cornerRadius = 5;
        restartButton.background = "rgba(100, 100, 50, 0.8)";
        restartButton.top = "100px";
        restartButton.left = "100px";

        restartButton.onPointerUpObservable.add(() => {
            if (window.game && window.game.gameManager) {
                window.game.gameManager.restartGame();
                this.logAction("Game restarted via button");
            }
        });

        parent.addControl(restartButton);

        // Test pickup button
        const testPickupButton = BABYLON.GUI.Button.CreateSimpleButton("testPickupButton", "Test Force Pickup");
        testPickupButton.widthInPixels = 150;
        testPickupButton.heightInPixels = 40;
        testPickupButton.color = "white";
        testPickupButton.cornerRadius = 5;
        testPickupButton.background = "rgba(50, 100, 100, 0.8)";
        testPickupButton.top = "150px";
        testPickupButton.left = "100px";

        testPickupButton.onPointerUpObservable.add(() => {
            if (window.game && window.game.controllers) {
                // Try force pickup with first available controller
                const firstController = Array.from(window.game.controllers.values())[0];
                if (firstController) {
                    window.game.tryForcePickup(firstController);
                    this.logAction("Force pickup attempted via button");
                } else {
                    this.logAction("No controllers available for pickup");
                }
            }
        });

        parent.addControl(testPickupButton);
    }

    update(gameRef) {
        if (!this.controllerInfo) return;

        // Update controller count
        const controllerCount = gameRef.controllers ? gameRef.controllers.size : 0;
        this.controllerInfo.text = `Controllers: ${controllerCount}`;

        // Update highlighted weapon
        const highlighted = gameRef.highlightedWeapon ? gameRef.highlightedWeapon.type : "none";
        this.highlightInfo.text = `Highlighted: ${highlighted}`;

        // Update held weapon
        const held = gameRef.heldWeapon ? gameRef.heldWeapon.type : "none";
        this.heldInfo.text = `Held: ${held}`;

        // Update teleport status
        const teleportStatus = gameRef.xrHelper && gameRef.xrHelper.teleportation ? "available" : "unavailable";
        this.teleportInfo.text = `Teleport: ${teleportStatus}`;

        // Update weapon states
        if (gameRef.woodenStick || gameRef.glock) {
            const stickState = gameRef.woodenStick ? `Stick(${gameRef.woodenStick.isHeld ? 'held' : 'free'})` : "none";
            const glockState = gameRef.glock ? `Glock(${gameRef.glock.isHeld ? 'held' : 'free'})` : "none";

            // Add weapon states to title area
            if (!this.weaponStateInfo) {
                this.weaponStateInfo = new BABYLON.GUI.TextBlock("weaponStateInfo", "");
                this.weaponStateInfo.color = "lightblue";
                this.weaponStateInfo.fontSize = 14;
                this.weaponStateInfo.top = "30px";
                this.weaponStateInfo.left = "-250px";
                this.weaponStateInfo.textHorizontalAlignment = BABYLON.GUI.Control.HORIZONTAL_ALIGNMENT_LEFT;
                this.advancedTexture.addControl(this.weaponStateInfo);
            }
            this.weaponStateInfo.text = `Weapons: ${stickState}, ${glockState}`;
        }
    }

    logAction(action) {
        this.actionInfo.text = `Last Action: ${action}`;
        console.log(`VR Debug: ${action}`);
    }

    toggleCollisionMarkers() {
        console.log(`Toggling collision markers to: ${this.collisionMarkersEnabled}`);

        // Get all weapons
        const weapons = [window.game.woodenStick, window.game.glock].filter(w => w && w.mesh);

        weapons.forEach(weapon => {
            if (weapon.collisionMarker) {
                weapon.collisionMarker.setEnabled(this.collisionMarkersEnabled);
                console.log(`Collision marker for ${weapon.type} ${this.collisionMarkersEnabled ? 'shown' : 'hidden'}`);
            }
        });
    }

    isHighlightEnabled() {
        return this.highlightEnabled;
    }

    show() {
        if (this.panel) {
            this.panel.setEnabled(true);
        }
    }

    hide() {
        if (this.panel) {
            this.panel.setEnabled(false);
        }
    }

    dispose() {
        if (this.panel) {
            this.panel.dispose();
        }
        if (this.advancedTexture) {
            this.advancedTexture.dispose();
        }
    }
}