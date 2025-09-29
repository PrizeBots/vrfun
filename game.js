/**
 * Main WebXR Game Class - Clean, modular architecture
 */
class WebXRGame {
    constructor() {
        this.canvas = document.getElementById("renderCanvas");
        this.engine = new BABYLON.Engine(this.canvas, true);
        this.scene = null;
        this.camera = null;
        this.xrHelper = null;

        // Managers
        this.gameManager = null;

        // Game objects
        this.ground = null;
        this.skybox = null;
        this.woodenStick = null;
        this.glock = null;
        this.pickedMesh = null;
        this.heldWeapon = null;

        // Debug menu
        this.debugMenu = null;
        this.vrDebugPanel = null;

        this.init();
    }

    async init() {
        try {
            console.log("Starting game initialization...");

            // Create scene and basic setup
            console.log("Creating scene...");
            this.createScene();
            console.log("Scene created successfully");

            // Initialize physics FIRST
            console.log("Enabling physics...");
            this.scene.enablePhysics(new BABYLON.Vector3(0, -9.81, 0), new BABYLON.CannonJSPlugin());
            console.log("Physics enabled successfully");

            // Now create objects that need physics
            console.log("Creating environment...");
            this.createEnvironment();
            console.log("Environment created successfully");

            console.log("Creating wooden stick...");
            await this.createWoodenStick();
            console.log("Wooden stick created successfully");

            console.log("Creating glock...");
            await this.createGlock();
            console.log("Glock created successfully");

            // Initialize game manager
            console.log("Initializing game manager...");
            this.gameManager = new GameManager(this.scene, this.engine);

            // Store reference in scene for weapons to access
            this.scene.gameManager = this.gameManager;

            await this.gameManager.initialize();

            // IMPORTANT: Update player position immediately after initialization
            // to match the camera position before enemies start targeting
            this.updatePlayerPosition();
            console.log("Game manager initialized successfully");
            console.log("Updated player position to match camera:", this.gameManager.player.position);

            // Setup WebXR
            console.log("Setting up WebXR...");
            await this.setupWebXR();
            console.log("WebXR setup completed");

            // Create debug menu
            console.log("Creating debug menu...");
            this.createDebugMenu();
            console.log("Debug menu created");

            // Start game loop
            console.log("Starting game loop...");
            this.startGameLoop();
            console.log("Game loop started successfully");

            console.log("WebXR Game initialized successfully!");

        } catch (error) {
            console.error("Failed to initialize WebXR Game:", error);
            console.error("Error stack:", error.stack);
        }
    }

    createScene() {
        this.scene = new BABYLON.Scene(this.engine);

        // Create FPS camera for desktop users - spawn in right endzone (positive X)
        this.camera = new BABYLON.FreeCamera("camera", new BABYLON.Vector3(45, 1.6, 0), this.scene);

        // Set camera to look towards the center
        this.camera.setTarget(BABYLON.Vector3.Zero());

        // Create lighting
        const light = new BABYLON.HemisphericLight("light", new BABYLON.Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;
    }

    createEnvironment() {
        // Create rectangular football field ground (120 x 60 units)
        this.ground = BABYLON.MeshBuilder.CreateGround("ground", {width: 120, height: 60}, this.scene);

        const groundMaterial = new BABYLON.StandardMaterial("groundMaterial", this.scene);
        groundMaterial.diffuseColor = new BABYLON.Color3(0.1, 0.6, 0.1); // Darker green for football field
        groundMaterial.specularColor = new BABYLON.Color3(0, 0, 0);
        this.ground.material = groundMaterial;

        // Ground physics collider
        this.groundCollider = BABYLON.MeshBuilder.CreateBox("groundCollider", {
            width: 120, height: 2.0, depth: 60
        }, this.scene);
        this.groundCollider.position.y = -1.0;
        this.groundCollider.visibility = 0;

        this.groundCollider.physicsImpostor = new BABYLON.PhysicsImpostor(
            this.groundCollider,
            BABYLON.PhysicsImpostor.BoxImpostor,
            { mass: 0, restitution: 0.3, friction: 0.8 },
            this.scene
        );

        // Add field markings for visual clarity
        this.createFieldMarkings();

        // Create skybox
        this.createSkybox();
    }

    createFieldMarkings() {
        // Create center line
        const centerLine = BABYLON.MeshBuilder.CreateBox("centerLine", {
            width: 2, height: 0.01, depth: 60
        }, this.scene);
        centerLine.position.set(0, 0.01, 0);

        const lineMaterial = new BABYLON.StandardMaterial("lineMaterial", this.scene);
        lineMaterial.diffuseColor = new BABYLON.Color3(1, 1, 1); // White lines
        lineMaterial.emissiveColor = new BABYLON.Color3(0.2, 0.2, 0.2);
        centerLine.material = lineMaterial;

        // Create endzone lines
        const endzone1 = BABYLON.MeshBuilder.CreateBox("endzone1", {
            width: 2, height: 0.01, depth: 60
        }, this.scene);
        endzone1.position.set(-50, 0.01, 0); // Left endzone (enemy side)
        endzone1.material = lineMaterial;

        const endzone2 = BABYLON.MeshBuilder.CreateBox("endzone2", {
            width: 2, height: 0.01, depth: 60
        }, this.scene);
        endzone2.position.set(50, 0.01, 0); // Right endzone (player side)
        endzone2.material = lineMaterial;

        // Create sidelines
        const sideline1 = BABYLON.MeshBuilder.CreateBox("sideline1", {
            width: 120, height: 0.01, depth: 2
        }, this.scene);
        sideline1.position.set(0, 0.01, -29);
        sideline1.material = lineMaterial;

        const sideline2 = BABYLON.MeshBuilder.CreateBox("sideline2", {
            width: 120, height: 0.01, depth: 2
        }, this.scene);
        sideline2.position.set(0, 0.01, 29);
        sideline2.material = lineMaterial;
    }

    createSkybox() {
        this.skybox = BABYLON.MeshBuilder.CreateSphere("skyBox", {diameter: 200}, this.scene);
        const skyboxMaterial = new BABYLON.StandardMaterial("skyBox", this.scene);
        skyboxMaterial.backFaceCulling = false;
        skyboxMaterial.emissiveColor = new BABYLON.Color3(0.4, 0.7, 1.0);
        skyboxMaterial.diffuseColor = new BABYLON.Color3(0, 0, 0);
        skyboxMaterial.disableLighting = true;
        this.skybox.material = skyboxMaterial;
        this.skybox.infiniteDistance = true;
    }

    async createWoodenStick() {
        console.log("Creating wooden stick...");
        this.woodenStick = new WoodenStick(this.scene, {
            position: new BABYLON.Vector3(42, 3, -3) // Lower spawn, just above ground
        });

        await this.woodenStick.init();
        console.log("Wooden stick initialized:", this.woodenStick);
        console.log("Wooden stick mesh:", this.woodenStick.mesh);

        // Physics is now handled automatically by the weapon class
        if (!this.woodenStick.mesh) {
            console.error("No mesh found for wooden stick!");
        }
    }

    async createGlock() {
        this.glock = new Glock(this.scene, {
            position: new BABYLON.Vector3(47, 50, 2) // Spawn very high above ground to drop
        });

        await this.glock.init();
    }

    createDebugMenu() {
        this.debugMenu = new DebugMenu(this.scene);
        this.debugMenu.create();

        // Create VR debug panel (always visible in VR)
        this.vrDebugPanel = new VRDebugPanel(this.scene);
        this.vrDebugPanel.create();

        // Create a simple debug cube that will DEFINITELY be visible
        this.debugCube = BABYLON.MeshBuilder.CreateBox("debugCube", {size: 1}, this.scene);
        this.debugCube.position = new BABYLON.Vector3(5, 2, 0);
        const debugMaterial = new BABYLON.StandardMaterial("debugMat", this.scene);
        debugMaterial.emissiveColor = new BABYLON.Color3(1, 0, 1); // Bright magenta
        this.debugCube.material = debugMaterial;
        console.log("BRIGHT MAGENTA DEBUG CUBE created at (5, 2, 0)");

        // Create collision markers for weapons after they're created
        this.createWeaponCollisionMarkers();
    }

    async setupWebXR() {
        try {
            // Check if WebXR is supported
            if (!navigator.xr) {
                console.log("WebXR not supported in this browser - using FPS controls");
                this.setupDesktopControls();
                return;
            }

            // Check if VR is actually available
            const isVRSupported = await navigator.xr.isSessionSupported('immersive-vr');
            if (!isVRSupported) {
                console.log("VR not available - using FPS controls");
                this.setupDesktopControls();
                return;
            }

            // Create WebXR experience with proper teleportation
            this.xrHelper = await this.scene.createDefaultXRExperienceAsync({
                floorMeshes: [this.ground]
            });

            console.log("WebXR helper created:", this.xrHelper);
            console.log("Teleportation available:", !!this.xrHelper.teleportation);

            // Explicitly enable teleportation to ensure thumbstick teleports work across versions
            if (this.xrHelper && this.xrHelper.baseExperience && this.xrHelper.baseExperience.featuresManager) {
                const fm = this.xrHelper.baseExperience.featuresManager;
                try {
                    this.teleportFeature = fm.enableFeature(BABYLON.WebXRFeatureName.TELEPORTATION, 'stable', {
                        xrInput: this.xrHelper.input,
                        floorMeshes: [this.ground, this.groundCollider].filter(Boolean),
                        timeToTeleport: 0,
                        useMainComponentOnly: true,
                        defaultTargetMeshOptions: {
                            disableAnimation: false,
                            teleportationFillColor: new BABYLON.Color3(0, 1, 1),
                            teleportationBorderColor: new BABYLON.Color3(0, 0.5, 0.5)
                        }
                    });
                    console.log("Teleportation feature explicitly enabled", this.teleportFeature);
                } catch (e) {
                    console.warn("Failed to explicitly enable teleportation feature:", e.message);
                }
            }

            if (this.xrHelper && (this.xrHelper.teleportation || this.teleportFeature)) {
                // Make sure ground mesh is properly set up for teleportation
                this.ground.checkCollisions = false; // Don't interfere with teleportation
                console.log("Teleportation configured with ground and collider meshes");
            }

            // Setup controller interactions
            if (this.xrHelper && this.xrHelper.input) {
                this.setupControllerInteractions();
            }

            // Attach VR debug panel to XR camera so it behaves like HUD
            if (this.vrDebugPanel && this.xrHelper) {
                this.vrDebugPanel.attachToXRCamera(this.xrHelper);
            }

            // Setup teleportation event handlers
            if (this.xrHelper && this.xrHelper.teleportation) {
                this.xrHelper.teleportation.onAfterTeleportationObservable.add(() => {
                    console.log("Player teleported - updating enemy targets");
                    this.updatePlayerPosition();

                    // Force enemies to re-target the player at new position
                    if (this.gameManager && this.gameManager.enemyManager) {
                        this.gameManager.enemyManager.setTargetForAllEnemies(this.gameManager.player);
                    }
                });
            }

            console.log("WebXR initialized successfully");
        } catch (error) {
            console.log("WebXR not supported or failed to initialize:", error.message);
            console.log("Falling back to FPS controls");
            this.setupDesktopControls();
        }
    }

    setupControllerInteractions() {
        console.log("=== SETTING UP CONTROLLER INTERACTIONS ===");

        // Store controller references
        this.controllers = new Map();
        this.highlightedWeapon = null;

        this.xrHelper.input.onControllerAddedObservable.add((controller) => {
            console.log("=== CONTROLLER ADDED ===");
            console.log("Controller ID:", controller.uniqueId);
            console.log("Hand:", controller.inputSource?.handedness);
            console.log("Input Source:", controller.inputSource);
            console.log("Grip available:", !!controller.grip);
            console.log("Pointer available:", !!controller.pointer);

            this.controllers.set(controller.uniqueId, controller);

            // Change the debug cube color when controllers are detected
            if (this.debugCube) {
                const material = new BABYLON.StandardMaterial("debugMat2", this.scene);
                material.emissiveColor = new BABYLON.Color3(0, 1, 0); // Green = controllers detected
                this.debugCube.material = material;
            }

            controller.onMotionControllerInitObservable.add((motionController) => {
                console.log("=== MOTION CONTROLLER INITIALIZED ===");
                console.log("Hand:", controller.inputSource.handedness);
                console.log("Profile:", motionController.profileId);
                console.log("ALL Components:", motionController.getAllComponentIds());

                // Try ALL possible grip components for Quest 2
                const gripNames = ["squeeze", "grip", "xr-standard-squeeze", "a-button", "x-button"];
                let foundGrip = false;

                for (const gripName of gripNames) {
                    const gripComponent = motionController.getComponent(gripName);
                    if (gripComponent) {
                        console.log(`=== FOUND ${gripName} on ${controller.inputSource.handedness} hand ===`);
                        foundGrip = true;

                        gripComponent.onButtonStateChangedObservable.add((component) => {
                            console.log(`=== ${gripName.toUpperCase()} ${component.pressed ? 'PRESSED' : 'RELEASED'} on ${controller.inputSource.handedness} ===`);

                            // Flash the debug cube when buttons are pressed
                            if (this.debugCube && component.pressed) {
                                const material = new BABYLON.StandardMaterial("flashMat", this.scene);
                                material.emissiveColor = new BABYLON.Color3(1, 1, 0); // Yellow flash
                                this.debugCube.material = material;
                                setTimeout(() => {
                                    const greenMat = new BABYLON.StandardMaterial("greenMat", this.scene);
                                    greenMat.emissiveColor = new BABYLON.Color3(0, 1, 0);
                                    this.debugCube.material = greenMat;
                                }, 200);
                            }

                            if (component.pressed) {
                                this.simplePickup(controller);
                            } else {
                                this.dropWeapon();
                            }
                        });
                    }
                }

                if (!foundGrip) {
                    console.warn(`=== NO GRIP COMPONENTS FOUND on ${controller.inputSource.handedness} hand ===`);
                }

                // Setup trigger
                const triggerComponent = motionController.getComponent("xr-standard-trigger");
                if (triggerComponent) {
                    console.log(`=== TRIGGER found on ${controller.inputSource.handedness} hand ===`);
                    triggerComponent.onButtonStateChangedObservable.add((component) => {
                        if (component.pressed && this.heldWeapon) {
                            console.log("=== TRIGGER PULLED - FIRING WEAPON ===");
                            this.useWeapon();
                        }
                    });
                } else {
                    console.warn(`=== NO TRIGGER found on ${controller.inputSource.handedness} hand ===`);
                }
            });
        });

        // Simple highlighting system
        this.scene.registerBeforeRender(() => {
            this.updateSimpleHighlighting();
        });
    }

    setupDesktopControls() {
        console.log("Setting up FPS controls for desktop");

        // Check if camera exists and has the method
        if (!this.camera) {
            console.error("Camera not found when setting up controls");
            return;
        }

        // Attach FPS camera controls - use try/catch for safety
        let controlsAttached = false;
        try {
            this.camera.attachControls(this.canvas, true);
            console.log("Camera controls attached successfully");
            controlsAttached = true;
        } catch (error) {
            console.log("attachControls failed, using manual controls:", error.message);
        }

        // Set up FPS movement keys
        if (this.camera.keysUp) {
            this.camera.keysUp.push(87);    // W
            this.camera.keysDown.push(83);  // S
            this.camera.keysLeft.push(65);  // A
            this.camera.keysRight.push(68); // D
        }

        // Set movement speed
        this.camera.speed = 5.0;

        // Enable mouse look
        this.camera.angularSensibility = 2000;

        // Always set up manual controls as backup
        this.setupManualControls();

        // Always set up manual mouse look for better compatibility
        this.setupManualMouseLook();

        // Click to lock pointer for better mouse look
        this.canvas.addEventListener('click', () => {
            this.canvas.requestPointerLock();
        });

        this.scene.onPointerObservable.add((pointerInfo) => {
            if (pointerInfo.type === BABYLON.PointerEventTypes.POINTERDOWN) {
                if (pointerInfo.pickInfo.hit) {
                    const pickedMesh = pointerInfo.pickInfo.pickedMesh;

                    // Check if clicking on a weapon
                    if (pickedMesh === this.woodenStick?.mesh || pickedMesh === this.glock?.mesh) {
                        this.pickupWeaponDesktop(pickedMesh);
                    } else if (this.heldWeapon) {
                        // Use weapon if holding one
                        this.useWeapon();
                    }
                }
            }
        });

        // Keyboard controls
        window.addEventListener('keydown', (event) => {
            if (event.key === 'r' || event.key === 'R') {
                this.dropWeapon();
            }
            if (event.key === 'Escape') {
                document.exitPointerLock();
            }
            if (event.key === 'F1') {
                event.preventDefault();
                if (this.debugMenu) {
                    this.debugMenu.toggle();
                }
            }
        });

        console.log("FPS controls enabled: WASD to move, mouse to look, click to lock pointer, ESC to unlock, F1 for debug menu");
    }

    setupManualMouseLook() {
        console.log("Setting up manual mouse look");

        let isPointerLocked = false;

        // Handle pointer lock change
        const onPointerLockChange = () => {
            isPointerLocked = document.pointerLockElement === this.canvas;
            console.log("Pointer lock:", isPointerLocked);
        };

        document.addEventListener('pointerlockchange', onPointerLockChange);

        // Handle mouse movement
        const onMouseMove = (event) => {
            if (!isPointerLocked) return;

            const sensitivity = 0.002;
            this.camera.rotation.y += event.movementX * sensitivity;
            this.camera.rotation.x += event.movementY * sensitivity;

            // Limit vertical rotation
            this.camera.rotation.x = Math.max(-Math.PI/2, Math.min(Math.PI/2, this.camera.rotation.x));
        };

        this.canvas.addEventListener('mousemove', onMouseMove);
    }

    setupManualControls() {
        // Manual keyboard controls as backup
        this.keys = {};
        this.velocity = new BABYLON.Vector3(0, 0, 0);
        this.isGrounded = true;
        this.groundHeight = 1.6; // Player height above ground

        window.addEventListener('keydown', (event) => {
            this.keys[event.code] = true;
        });

        window.addEventListener('keyup', (event) => {
            this.keys[event.code] = false;
        });

        // Handle movement in the render loop
        this.scene.registerBeforeRender(() => {
            const speed = 5.0; // Units per second
            const deltaTime = this.engine.getDeltaTime() / 1000; // Convert to seconds
            const gravity = -9.81; // Gravity acceleration

            // Calculate horizontal movement
            let movement = new BABYLON.Vector3(0, 0, 0);

            if (this.keys['KeyW']) {
                // Get forward direction but only on XZ plane (no vertical movement)
                const forward = this.camera.getDirection(BABYLON.Vector3.Forward());
                forward.y = 0; // Remove vertical component
                forward.normalize();
                movement.addInPlace(forward.scale(speed * deltaTime));
            }
            if (this.keys['KeyS']) {
                const backward = this.camera.getDirection(BABYLON.Vector3.Forward());
                backward.y = 0;
                backward.normalize();
                movement.addInPlace(backward.scale(-speed * deltaTime));
            }
            if (this.keys['KeyA']) {
                const left = this.camera.getDirection(BABYLON.Vector3.Left());
                left.y = 0;
                left.normalize();
                movement.addInPlace(left.scale(speed * deltaTime));
            }
            if (this.keys['KeyD']) {
                const right = this.camera.getDirection(BABYLON.Vector3.Right());
                right.y = 0;
                right.normalize();
                movement.addInPlace(right.scale(speed * deltaTime));
            }

            // Apply horizontal movement
            this.camera.position.x += movement.x;
            this.camera.position.z += movement.z;

            // Apply gravity and ground constraint
            if (this.camera.position.y > this.groundHeight) {
                this.velocity.y += gravity * deltaTime;
                this.camera.position.y += this.velocity.y * deltaTime;
                this.isGrounded = false;
            }

            // Ground collision
            if (this.camera.position.y <= this.groundHeight) {
                this.camera.position.y = this.groundHeight;
                this.velocity.y = 0;
                this.isGrounded = true;
            }
        });
    }

    tryPickupWeapon(controllerMesh) {
        if (this.heldWeapon || !controllerMesh) return;

        const weapons = [this.woodenStick, this.glock].filter(w => w && !w.isHeld);

        for (let weapon of weapons) {
            if (weapon.mesh) {
                const distance = BABYLON.Vector3.Distance(
                    controllerMesh.position,
                    weapon.mesh.position
                );

                if (distance < 0.5) {
                    if (weapon.pickup({ position: controllerMesh.position })) {
                        this.heldWeapon = weapon;
                        weapon.mesh.setParent(controllerMesh);
                        weapon.mesh.position = new BABYLON.Vector3(0, 0, 0.1);

                        // Rotate weapon to proper grip orientation
                        if (weapon instanceof Glock) {
                            weapon.mesh.rotation = new BABYLON.Vector3(-Math.PI/2, 0, 0);
                        }

                        console.log(`Picked up ${weapon.type}`);
                        break;
                    }
                }
            }
        }
    }

    dropWeapon() {
        if (this.heldWeapon) {
            this.heldWeapon.drop();
            this.heldWeapon = null;
        }
    }

    tryForcePickup(controller) {
        if (this.heldWeapon) {
            console.log("Already holding a weapon");
            return;
        }

        const controllerPosition = controller.grip ? controller.grip.position : controller.pointer.position;
        const weapons = [this.woodenStick, this.glock].filter(w => w && !w.isHeld);

        if (weapons.length === 0) {
            console.log("No weapons available for pickup");
            return;
        }

        // Find closest weapon within Force pickup range (much larger than normal pickup)
        let closestWeapon = null;
        let closestDistance = Infinity;
        const maxForceDistance = 15; // Can pickup from 15 units away

        weapons.forEach(weapon => {
            if (weapon.mesh) {
                const distance = BABYLON.Vector3.Distance(controllerPosition, weapon.mesh.position);
                console.log(`Distance to ${weapon.type}: ${distance.toFixed(2)}`);

                if (distance < maxForceDistance && distance < closestDistance) {
                    closestDistance = distance;
                    closestWeapon = weapon;
                }
            }
        });

        if (closestWeapon) {
            console.log(`Force picking up ${closestWeapon.type} from distance ${closestDistance.toFixed(2)}`);

            // Pickup the weapon
            if (closestWeapon.pickup(this)) {
                this.heldWeapon = closestWeapon;

                // Snap weapon to controller grip
                if (closestWeapon.mesh && controller.grip) {
                    closestWeapon.mesh.setParent(controller.grip);
                    closestWeapon.mesh.position = new BABYLON.Vector3(0, 0, 0);
                    closestWeapon.mesh.rotation = new BABYLON.Vector3(0, 0, 0);

                    // Adjust weapon position in hand for better grip
                    if (closestWeapon.type === 'glock') {
                        closestWeapon.mesh.position.y = 0.1;
                        closestWeapon.mesh.rotation.x = Math.PI / 6; // Slight angle
                    } else if (closestWeapon.type === 'wooden_stick') {
                        closestWeapon.mesh.position.y = 0.5;
                        closestWeapon.mesh.rotation.z = Math.PI / 2; // Rotate for better grip
                    }
                }

                console.log(`${closestWeapon.type} equipped!`);
            }
        } else {
            console.log(`No weapons within Force pickup range (${maxForceDistance} units)`);
        }
    }

    updateSimpleHighlighting() {
        if (!this.controllers || this.controllers.size === 0) return;

        // Flash the debug cube based on controller count
        if (this.debugCube) {
            const controllers = Array.from(this.controllers.values());
            if (controllers.length > 0) {
                // Make debug cube blue to show controllers are working
                const material = new BABYLON.StandardMaterial("blueMat", this.scene);
                material.emissiveColor = new BABYLON.Color3(0, 0, 1);
                this.debugCube.material = material;
            }
        }

        // Simple weapon highlighting - check if any controller is near any weapon
        const weapons = [this.woodenStick, this.glock].filter(w => w && !w.isHeld && w.mesh);
        let foundNearbyWeapon = null;

        this.controllers.forEach((controller) => {
            if (!controller.grip || !controller.grip.position) return;

            weapons.forEach(weapon => {
                const distance = BABYLON.Vector3.Distance(controller.grip.position, weapon.mesh.position);
                if (distance < 8) { // 8 unit highlight range
                    foundNearbyWeapon = weapon;
                }
            });
        });

        // Update highlighting
        if (foundNearbyWeapon !== this.highlightedWeapon) {
            // Remove old highlight
            if (this.highlightedWeapon && this.highlightedWeapon.highlightCube) {
                this.highlightedWeapon.highlightCube.dispose();
                this.highlightedWeapon.highlightCube = null;
            }

            // Add new simple highlight
            if (foundNearbyWeapon) {
                const highlightCube = BABYLON.MeshBuilder.CreateBox(`highlight_${foundNearbyWeapon.type}`, {size: 2}, this.scene);
                highlightCube.position.copyFrom(foundNearbyWeapon.mesh.position);
                highlightCube.position.y += 1; // Slightly above weapon

                const highlightMaterial = new BABYLON.StandardMaterial("highlightMat", this.scene);
                highlightMaterial.emissiveColor = new BABYLON.Color3(0, 3, 0); // Very bright green
                highlightMaterial.wireframe = true;
                highlightCube.material = highlightMaterial;
                highlightCube.isPickable = false;

                foundNearbyWeapon.highlightCube = highlightCube;
                console.log(`Highlighting ${foundNearbyWeapon.type}`);
            }

            this.highlightedWeapon = foundNearbyWeapon;
        }
    }

    simplePickup(controller) {
        console.log("=== SIMPLE PICKUP ATTEMPT ===");

        if (this.heldWeapon) {
            console.log("Already holding:", this.heldWeapon.type);
            return;
        }

        if (!controller.grip || !controller.grip.position) {
            console.log("No controller grip position available");
            return;
        }

        // Find closest weapon
        const weapons = [this.woodenStick, this.glock].filter(w => w && !w.isHeld && w.mesh);
        let closest = null;
        let closestDist = Infinity;

        weapons.forEach(weapon => {
            const dist = BABYLON.Vector3.Distance(controller.grip.position, weapon.mesh.position);
            console.log(`Distance to ${weapon.type}: ${dist.toFixed(2)}`);
            if (dist < 8 && dist < closestDist) { // 8 unit pickup range
                closest = weapon;
                closestDist = dist;
            }
        });

        if (closest) {
            console.log(`=== PICKING UP ${closest.type} ===`);

            if (closest.pickup(this)) {
                this.heldWeapon = closest;

                // Remove highlight
                if (closest.highlightCube) {
                    closest.highlightCube.dispose();
                    closest.highlightCube = null;
                }
                this.highlightedWeapon = null;

                // Attach to controller
                closest.mesh.setParent(controller.grip);
                closest.mesh.position = new BABYLON.Vector3(0, 0, 0);
                closest.mesh.rotation = new BABYLON.Vector3(0, 0, 0);

                console.log(`=== ${closest.type} PICKED UP SUCCESSFULLY ===`);
            } else {
                console.log("=== PICKUP FAILED ===");
            }
        } else {
            console.log("=== NO WEAPONS IN RANGE ===");
        }
    }

    createWeaponCollisionMarkers() {
        console.log("=== CREATING WEAPON COLLISION MARKERS ===");
        console.log("Quest 2 User: You should see bright RED wireframe collision markers around each weapon");
        console.log("These markers show EXACTLY where the collision detection happens");

        // Create markers for both weapons
        const weapons = [this.woodenStick, this.glock].filter(w => w && w.mesh);

        weapons.forEach(weapon => {
            if (!weapon.mesh || !weapon.mesh.physicsImpostor) {
                console.log(`Skipping ${weapon.type} - no mesh or physics impostor`);
                return;
            }

            console.log(`Creating collision marker for ${weapon.type}`);

            // Create a bright red wireframe mesh that exactly matches the collision body
            let collisionMarker;

            if (weapon.type === 'glock') {
                // Match the glock fallback mesh size exactly
                collisionMarker = BABYLON.MeshBuilder.CreateBox(`collision_marker_${weapon.type}`, {
                    width: 0.5 * 1.5,   // Match fallback size * scale
                    height: 0.8 * 1.5,
                    depth: 1.2 * 1.5
                }, this.scene);
            } else if (weapon.type === 'wooden_stick') {
                // Match the stick fallback mesh size exactly
                collisionMarker = BABYLON.MeshBuilder.CreateCylinder(`collision_marker_${weapon.type}`, {
                    height: 1.2,
                    diameter: 0.08
                }, this.scene);
            }

            if (collisionMarker) {
                // Create bright red wireframe material for high visibility
                const markerMaterial = new BABYLON.StandardMaterial(`collisionMarkerMat_${weapon.type}`, this.scene);
                markerMaterial.diffuseColor = new BABYLON.Color3(1, 0, 0); // Bright red
                markerMaterial.emissiveColor = new BABYLON.Color3(0.5, 0, 0); // Red glow
                markerMaterial.wireframe = true;
                markerMaterial.alpha = 1.0; // Fully opaque

                collisionMarker.material = markerMaterial;

                // Position exactly where the weapon mesh is
                collisionMarker.position.copyFrom(weapon.mesh.position);
                collisionMarker.rotation.copyFrom(weapon.mesh.rotation);
                collisionMarker.scaling.copyFrom(weapon.mesh.scaling);

                // Make it non-pickable and slightly larger for visibility
                collisionMarker.isPickable = false;
                collisionMarker.scaling.scaleInPlace(1.05); // 5% larger for visibility

                // Parent it to the weapon mesh so it moves with it
                collisionMarker.setParent(weapon.mesh);

                // Store reference for cleanup
                weapon.collisionMarker = collisionMarker;

                console.log(`Collision marker created for ${weapon.type} at position:`, weapon.mesh.position);
            }
        });

        console.log("=== COLLISION MARKERS COMPLETE ===");
    }

    addWeaponHighlight(weapon) {
        if (!weapon.mesh || weapon.highlightMesh) return;

        // Create simple bright green wireframe outline
        let highlightMesh;

        if (weapon.type === 'glock') {
            highlightMesh = BABYLON.MeshBuilder.CreateBox(`${weapon.type}_highlight`, {
                width: 1,    // Slightly larger than weapon
                height: 1.5,
                depth: 2
            }, this.scene);
        } else if (weapon.type === 'wooden_stick') {
            highlightMesh = BABYLON.MeshBuilder.CreateCylinder(`${weapon.type}_highlight`, {
                height: 1.5,
                diameter: 0.2
            }, this.scene);
        }

        if (highlightMesh) {
            const highlightMaterial = new BABYLON.StandardMaterial(`${weapon.type}_highlightMat`, this.scene);
            highlightMaterial.emissiveColor = new BABYLON.Color3(0, 2, 0); // Very bright green
            highlightMaterial.wireframe = true;

            highlightMesh.material = highlightMaterial;
            highlightMesh.position.copyFrom(weapon.mesh.position);
            highlightMesh.isPickable = false;

            weapon.highlightMesh = highlightMesh;
            console.log(`Highlighting ${weapon.type} for pickup`);
        }
    }

    removeWeaponHighlight(weapon) {
        if (weapon.highlightMesh) {
            weapon.highlightMesh.dispose();
            weapon.highlightMesh = null;
        }
    }

    tryPointingPickup(controller) {
        if (this.heldWeapon) {
            console.log("Already holding a weapon:", this.heldWeapon.type);
            return;
        }

        console.log("Attempting pickup - highlighted weapon:", this.highlightedWeapon?.type || "none");
        console.log("Available weapons:", {
            stick: this.woodenStick ? {type: this.woodenStick.type, held: this.woodenStick.isHeld, hasMesh: !!this.woodenStick.mesh} : "null",
            glock: this.glock ? {type: this.glock.type, held: this.glock.isHeld, hasMesh: !!this.glock.mesh} : "null"
        });

        if (this.highlightedWeapon) {
            console.log(`Attempting to pick up highlighted ${this.highlightedWeapon.type}`);
            console.log("Weapon state:", {
                isHeld: this.highlightedWeapon.isHeld,
                canPickup: this.highlightedWeapon.canPickup,
                hasMesh: !!this.highlightedWeapon.mesh,
                meshPosition: this.highlightedWeapon.mesh?.position
            });

            // Pickup the weapon
            const pickupSuccess = this.highlightedWeapon.pickup(this);
            console.log("Pickup result:", pickupSuccess);

            if (pickupSuccess) {
                this.heldWeapon = this.highlightedWeapon;

                // Remove highlight since it's now held
                this.removeWeaponHighlight(this.highlightedWeapon);
                this.highlightedWeapon = null;

                // Snap weapon to controller grip
                if (this.heldWeapon.mesh && controller.grip) {
                    this.heldWeapon.mesh.setParent(controller.grip);
                    this.heldWeapon.mesh.position = new BABYLON.Vector3(0, 0, 0);
                    this.heldWeapon.mesh.rotation = new BABYLON.Vector3(0, 0, 0);

                    // Adjust weapon position in hand for better grip
                    if (this.heldWeapon.type === 'glock') {
                        this.heldWeapon.mesh.position.y = 0.1;
                        this.heldWeapon.mesh.rotation.x = Math.PI / 6; // Slight angle
                    } else if (this.heldWeapon.type === 'wooden_stick') {
                        this.heldWeapon.mesh.position.y = 0.5;
                        this.heldWeapon.mesh.rotation.z = Math.PI / 2; // Rotate for better grip
                    }
                }

                console.log(`${this.heldWeapon.type} equipped via pointing!`);
            } else {
                console.error("Failed to pick up weapon");
            }
        } else {
            console.log("No weapon being pointed at");
        }
    }

    pickupWeaponDesktop(pickedMesh) {
        console.log("Attempting to pick up weapon, clicked mesh:", pickedMesh.name);
        console.log("Available weapons:", this.woodenStick, this.glock);

        if (this.heldWeapon) {
            console.log("Already holding weapon:", this.heldWeapon.type);
            return;
        }

        const weapons = [this.woodenStick, this.glock].filter(w => w && !w.isHeld);
        console.log("Filtered available weapons:", weapons);

        for (let weapon of weapons) {
            console.log(`Checking weapon ${weapon.type}, mesh:`, weapon.mesh);
            if (weapon.mesh === pickedMesh) {
                console.log(`Found matching weapon: ${weapon.type}`);
                if (weapon.pickup({ position: this.camera.position })) {
                    this.heldWeapon = weapon;
                    console.log(`Picked up ${weapon.type} (desktop)`);
                }
                break;
            }
        }
    }

    useWeapon() {
        if (this.heldWeapon) {
            this.heldWeapon.use();
        }
    }

    startGameLoop() {
        this.engine.runRenderLoop(() => {
            const deltaTime = this.engine.getDeltaTime() / 1000;

            // Update game manager
            if (this.gameManager) {
                // Update player position in game manager
                this.updatePlayerPosition();
                this.gameManager.update(deltaTime);
            }

            // Update debug menu
            if (this.debugMenu) {
                this.debugMenu.update();
            }

            // Update VR debug panel
            if (this.vrDebugPanel) {
                this.vrDebugPanel.update(this);
            }

            // Render scene
            this.scene.render();
        });

        // Handle window resize
        window.addEventListener("resize", () => {
            this.engine.resize();
        });
    }

    updatePlayerPosition() {
        if (this.gameManager && this.gameManager.player) {
            // Update player position based on camera or XR
            if (this.xrHelper && this.xrHelper.camera) {
                this.gameManager.player.position.copyFrom(this.xrHelper.camera.position);
            } else if (this.camera) {
                this.gameManager.player.position.copyFrom(this.camera.position);
                // Debug: Log camera and player positions every few seconds
                if (Math.random() < 0.01) { // ~1% chance per frame
                    console.log(`Camera position: (${this.camera.position.x.toFixed(2)}, ${this.camera.position.y.toFixed(2)}, ${this.camera.position.z.toFixed(2)})`);
                    console.log(`Player position: (${this.gameManager.player.position.x.toFixed(2)}, ${this.gameManager.player.position.y.toFixed(2)}, ${this.gameManager.player.position.z.toFixed(2)})`);
                }
            }
        }
    }

    // Debug methods
    getDebugInfo() {
        return {
            gameManager: this.gameManager ? this.gameManager.getDebugInfo() : null,
            hasXR: !!this.xrHelper,
            sceneObjects: this.scene.meshes.length
        };
    }

    // Public API for external control
    restartGame() {
        if (this.gameManager) {
            this.gameManager.restartGame();
        }
    }

    toggleDebugInfo() {
        const debugInfo = this.getDebugInfo();
        console.log("Debug Info:", debugInfo);
    }
}

// Initialize the game when the page loads
window.addEventListener('DOMContentLoaded', () => {
    window.game = new WebXRGame();

    // Expose debug functions globally
    window.debugGame = () => window.game.toggleDebugInfo();
    window.restartGame = () => window.game.restartGame();

    console.log("Game instance available as window.game");
    console.log("Debug commands: debugGame(), restartGame()");
});