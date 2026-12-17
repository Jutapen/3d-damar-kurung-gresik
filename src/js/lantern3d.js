function normalizeAngleDiff(target, current) {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
}

function drawTumpalFrame(ctx, width, height, accentColor) {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, width - 14, height - 14);

    ctx.fillStyle = accentColor;
    const step = 28;
    for (let x = 14; x < width - 14; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 12);
        ctx.lineTo(x + step / 2, 30);
        ctx.lineTo(x + step, 12);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(x, height - 12);
        ctx.lineTo(x + step / 2, height - 30);
        ctx.lineTo(x + step, height - 12);
        ctx.closePath();
        ctx.fill();
    }
}

function drawImageCover(ctx, img, width, height) {
    const imgRatio = img.width / img.height;
    const targetRatio = width / height;
    let drawW = width;
    let drawH = height;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > targetRatio) {
        drawW = height * imgRatio;
        offsetX = (width - drawW) / 2;
    } else {
        drawH = width / imgRatio;
        offsetY = (height - drawH) / 2;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

function createFallbackTexture(THREE, labelText, accentColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFF7E8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawTumpalFrame(ctx, canvas.width, canvas.height, accentColor);

    ctx.fillStyle = '#152033';
    ctx.font = '700 42px "Fredoka", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, canvas.width / 2, canvas.height / 2);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
}

function createArtworkTexture(THREE, img, labelText, accentColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFF7E8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawImageCover(ctx, img, canvas.width, canvas.height - 96);
    drawTumpalFrame(ctx, canvas.width, canvas.height, accentColor);

    ctx.fillStyle = 'rgba(14, 22, 36, 0.9)';
    ctx.fillRect(42, canvas.height - 116, canvas.width - 84, 72);
    ctx.strokeStyle = '#E89B3C';
    ctx.lineWidth = 3;
    ctx.strokeRect(42, canvas.height - 116, canvas.width - 84, 72);

    ctx.fillStyle = '#FFF7E8';
    ctx.font = '700 32px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, canvas.width / 2, canvas.height - 80);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
}

export class DamarKurungScene {
    constructor(container, sides, callbacks = {}) {
        this.container = container;
        this.sides = sides;
        this.callbacks = callbacks;

        this.isLightOn = true;
        this.isAutoRotating = false;
        this.isMotionPaused = false;
        this.isTransitioning = false;
        this.targetRotationY = 0;
        this.currentActiveSide = 0;
        this.bounceFrames = 0;
        this.theme = 'night';

        this.panelMeshes = [];
        this.panelMaterials = [];
        this.pointerDownPos = null;
        this.rafId = null;

        this._initThree();
        this._buildLantern();
        this._buildEnvironment();
        this._bindEvents();
        this._loadTextures();
        this._animate();
    }

    _initThree() {
        const THREE = window.THREE;
        if (!THREE) {
            throw new Error('Pustaka Three.js belum termuat.');
        }

        this.THREE = THREE;
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x0e1624, 0.032);

        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;

        this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
        this.camera.position.set(0, 0.45, 7.6);

        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(width, height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.08;
        this.container.appendChild(this.renderer.domElement);

        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.06;
        this.controls.enablePan = false;
        this.controls.minDistance = 4.2;
        this.controls.maxDistance = 12.5;
        this.controls.maxPolarAngle = Math.PI / 2 + 0.16;
        this.controls.minPolarAngle = 0.35;

        this.controls.addEventListener('start', () => {
            if (this.isAutoRotating) {
                this.isAutoRotating = false;
                if (this.callbacks.onAutoRotateChange) {
                    this.callbacks.onAutoRotateChange(false);
                }
            }
            this.isTransitioning = false;
        });

        this.ambientLight = new THREE.AmbientLight(0xffffff, 0.58);
        this.scene.add(this.ambientLight);

        this.lanternLight = new THREE.PointLight(0xffa73b, 4.2, 15, 1.25);
        this.lanternLight.position.set(0, 0.1, 0);
        this.scene.add(this.lanternLight);

        this.dirLight = new THREE.DirectionalLight(0xfff0d6, 0.65);
        this.dirLight.position.set(4.5, 8.5, 6.5);
        this.scene.add(this.dirLight);

        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.clock = new THREE.Clock();
    }

    _buildLantern() {
        const THREE = this.THREE;
        this.damarGroup = new THREE.Group();
        this.damarGroup.position.y = 0.18;
        this.scene.add(this.damarGroup);

        // Inner candle & warm glow halo
        const candleBody = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.13, 0.45, 14),
            new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.6 })
        );
        candleBody.position.set(0, -0.58, 0);
        this.damarGroup.add(candleBody);

        this.candleMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.14, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0xffe9a8 })
        );
        this.candleMesh.position.set(0, -0.26, 0);

        this.haloMesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.32, 16, 16),
            new THREE.MeshBasicMaterial({ color: 0xff9d2e, transparent: true, opacity: 0.34 })
        );
        this.candleMesh.add(this.haloMesh);
        this.damarGroup.add(this.candleMesh);

        // Authentic 3:4 Portrait Damar Kurung Panels
        const panelW = 2.16;
        const panelH = 2.88;
        const halfW = panelW / 2;
        const halfH = panelH / 2;
        const panelGeo = new THREE.PlaneGeometry(panelW, panelH);

        const configs = [
            { pos: [0, 0, halfW], rotY: 0 },
            { pos: [halfW, 0, 0], rotY: Math.PI / 2 },
            { pos: [0, 0, -halfW], rotY: Math.PI },
            { pos: [-halfW, 0, 0], rotY: -Math.PI / 2 }
        ];

        this.sides.forEach((side, index) => {
            const mat = new THREE.MeshStandardMaterial({
                map: createFallbackTexture(THREE, side.panelLabel, side.frameColor),
                side: THREE.DoubleSide,
                roughness: 0.52,
                metalness: 0.0,
                emissive: 0xff9a2e,
                emissiveIntensity: 0.32
            });

            const mesh = new THREE.Mesh(panelGeo, mat);
            const cfg = configs[index];
            mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
            mesh.rotation.y = cfg.rotY;
            mesh.userData = { id: side.id };

            this.panelMaterials.push(mat);
            this.panelMeshes.push(mesh);
            this.damarGroup.add(mesh);
        });

        // Teakwood Frame
        const frameMat = new THREE.MeshStandardMaterial({ color: 0x4d2814, roughness: 0.72 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0xd98f32, roughness: 0.45, metalness: 0.25 });
        const thick = 0.09;

        const colGeo = new THREE.BoxGeometry(thick, panelH + 0.14, thick);
        [
            [-halfW, halfW],
            [halfW, halfW],
            [halfW, -halfW],
            [-halfW, -halfW]
        ].forEach(([x, z]) => {
            const col = new THREE.Mesh(colGeo, frameMat);
            col.position.set(x, 0, z);
            this.damarGroup.add(col);
        });

        const beamGeo = new THREE.BoxGeometry(panelW + thick, thick, thick);
        [-halfH, halfH].forEach((y) => {
            [-halfW, halfW].forEach((z) => {
                const beamX = new THREE.Mesh(beamGeo, frameMat);
                beamX.position.set(0, y, z);
                this.damarGroup.add(beamX);
            });
            [-halfW, halfW].forEach((x) => {
                const beamZ = new THREE.Mesh(beamGeo, frameMat);
                beamZ.rotation.y = Math.PI / 2;
                beamZ.position.set(x, y, 0);
                this.damarGroup.add(beamZ);
            });
        });

        // Wooden Base Plate
        const basePlate = new THREE.Mesh(
            new THREE.BoxGeometry(panelW + 0.16, 0.09, panelW + 0.16),
            frameMat
        );
        basePlate.position.y = -halfH - 0.04;
        this.damarGroup.add(basePlate);

        // Two-tier Traditional Limas Roof (Terracotta Crimson + Amber Finial)
        const roofMat = new THREE.MeshStandardMaterial({ color: 0xb83227, roughness: 0.55 });
        const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(panelW * 0.84, 0.72, 4), roofMat);
        lowerRoof.position.y = halfH + 0.38;
        lowerRoof.rotation.y = Math.PI / 4;
        this.damarGroup.add(lowerRoof);

        const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(panelW * 0.42, 0.52, 4), roofMat);
        upperRoof.position.y = halfH + 0.88;
        upperRoof.rotation.y = Math.PI / 4;
        this.damarGroup.add(upperRoof);

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), trimMat);
        finial.position.y = halfH + 1.15;
        this.damarGroup.add(finial);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 10, 24), trimMat);
        ring.position.y = halfH + 1.36;
        this.damarGroup.add(ring);

        // 4 Corner Hanging Tassels
        const tasselMat = new THREE.MeshStandardMaterial({ color: 0xe89b3c, roughness: 0.6 });
        const beadGeo = new THREE.SphereGeometry(0.06, 10, 10);
        const tasselGeo = new THREE.CylinderGeometry(0.035, 0.075, 0.42, 8);

        [
            [-halfW, -halfW],
            [halfW, -halfW],
            [halfW, halfW],
            [-halfW, halfW]
        ].forEach(([x, z]) => {
            const bead = new THREE.Mesh(beadGeo, roofMat);
            bead.position.set(x, -halfH - 0.12, z);
            this.damarGroup.add(bead);

            const tassel = new THREE.Mesh(tasselGeo, tasselMat);
            tassel.position.set(x, -halfH - 0.34, z);
            this.damarGroup.add(tassel);
        });
    }

    _buildEnvironment() {
        const THREE = this.THREE;
        // Ambient Night Fireflies
        const count = 64;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 13;
            positions[i + 1] = (Math.random() - 0.5) * 6.5 + 0.6;
            positions[i + 2] = (Math.random() - 0.5) * 13;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        this.particleMat = new THREE.PointsMaterial({
            color: 0xf7c96e,
            size: 0.075,
            transparent: true,
            opacity: 0.72
        });
        this.particles = new THREE.Points(geo, this.particleMat);
        this.scene.add(this.particles);

        // Subtle Floor Surface
        this.floorMat = new THREE.MeshStandardMaterial({
            color: 0x0a111d,
            roughness: 0.85,
            metalness: 0.05
        });
        const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 48), this.floorMat);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = -2.35;
        this.scene.add(floor);
    }

    _loadTextures() {
        let loadedCount = 0;
        const total = this.sides.length;

        this.sides.forEach((side, index) => {
            const img = new Image();
            img.onload = () => {
                this.panelMaterials[index].map = createArtworkTexture(
                    this.THREE,
                    img,
                    side.panelLabel,
                    side.frameColor
                );
                this.panelMaterials[index].needsUpdate = true;
                loadedCount += 1;
                if (this.callbacks.onLoadProgress) {
                    this.callbacks.onLoadProgress(loadedCount, total);
                }
            };
            img.onerror = () => {
                loadedCount += 1;
                if (this.callbacks.onLoadProgress) {
                    this.callbacks.onLoadProgress(loadedCount, total);
                }
            };
            img.src = side.image;
        });
    }

    _bindEvents() {
        const dom = this.renderer.domElement;

        dom.addEventListener('pointerdown', (e) => {
            this.pointerDownPos = { x: e.clientX, y: e.clientY };
        });

        dom.addEventListener('pointerup', (e) => {
            if (!this.pointerDownPos) return;
            const dx = e.clientX - this.pointerDownPos.x;
            const dy = e.clientY - this.pointerDownPos.y;
            this.pointerDownPos = null;

            // Ignore drags so orbiting never triggers accidental clicks
            if (Math.hypot(dx, dy) > 8) return;

            const rect = dom.getBoundingClientRect();
            this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
            this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

            this.raycaster.setFromCamera(this.pointer, this.camera);
            const hits = this.raycaster.intersectObjects(this.panelMeshes);
            if (hits.length > 0 && this.callbacks.onSideClick) {
                this.callbacks.onSideClick(hits[0].object.userData.id);
            }
        });

        window.addEventListener('resize', () => this.resize());
    }

    resize() {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }

    rotateToSide(sideIndex) {
        this.isAutoRotating = false;
        this.currentActiveSide = sideIndex;
        const target = -this.sides[sideIndex].angle;
        const delta = normalizeAngleDiff(target, this.damarGroup.rotation.y);
        this.targetRotationY = this.damarGroup.rotation.y + delta;
        this.isTransitioning = true;
    }

    setLightOn(on) {
        this.isLightOn = Boolean(on);
        this.lanternLight.intensity = this.isLightOn ? 4.2 : 0;
        this.candleMesh.visible = this.isLightOn;
        const emissive = this.isLightOn ? 0.32 : 0.04;
        this.panelMaterials.forEach((mat) => {
            mat.emissiveIntensity = emissive;
            mat.needsUpdate = true;
        });
    }

    setAutoRotate(on) {
        this.isAutoRotating = Boolean(on);
        if (this.isAutoRotating) {
            this.isTransitioning = false;
        }
    }

    setMotionPaused(paused) {
        this.isMotionPaused = Boolean(paused);
        if (this.isMotionPaused) {
            this.isAutoRotating = false;
        }
    }

    setTheme(theme) {
        this.theme = theme;
        if (theme === 'dusk') {
            this.scene.fog.color.setHex(0x6e5f70);
            this.ambientLight.intensity = 0.85;
            this.dirLight.intensity = 0.95;
            this.floorMat.color.setHex(0x2a232e);
            this.particleMat.opacity = 0.25;
        } else {
            this.scene.fog.color.setHex(0x0e1624);
            this.ambientLight.intensity = 0.58;
            this.dirLight.intensity = 0.65;
            this.floorMat.color.setHex(0x0a111d);
            this.particleMat.opacity = 0.72;
        }
    }

    triggerCelebrationBounce() {
        if (!this.isMotionPaused) {
            this.bounceFrames = 26;
        }
    }

    _animate() {
        this.rafId = requestAnimationFrame(() => this._animate());
        const time = this.clock.getElapsedTime();

        let bounceOffset = 0;
        if (this.bounceFrames > 0) {
            bounceOffset = Math.sin(this.bounceFrames * 0.42) * 0.14;
            this.bounceFrames -= 1;
        }

        const floatOffset = this.isMotionPaused ? 0 : Math.sin(time * 1.4) * 0.06;
        this.damarGroup.position.y = 0.18 + floatOffset + bounceOffset;

        if (this.isLightOn) {
            const flicker = this.isMotionPaused
                ? 0
                : Math.sin(time * 9.5) * 0.22 + Math.cos(time * 14.2) * 0.14;
            this.lanternLight.intensity = 4.0 + flicker;
            this.haloMesh.scale.setScalar(1 + flicker * 0.16);
        }

        if (!this.isMotionPaused) {
            this.particles.rotation.y = time * 0.025;
        }

        if (this.isAutoRotating && !this.isMotionPaused) {
            this.damarGroup.rotation.y += 0.0045;
            const norm = ((-this.damarGroup.rotation.y % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            const closest = Math.round(norm / (Math.PI / 2)) % 4;
            if (closest !== this.currentActiveSide) {
                this.currentActiveSide = closest;
                if (this.callbacks.onVisibleSideChange) {
                    this.callbacks.onVisibleSideChange(closest);
                }
            }
        } else if (this.isTransitioning) {
            const diff = this.targetRotationY - this.damarGroup.rotation.y;
            if (this.isMotionPaused || Math.abs(diff) < 0.003) {
                this.damarGroup.rotation.y = this.targetRotationY;
                this.isTransitioning = false;
            } else {
                this.damarGroup.rotation.y += diff * 0.085;
            }
        }

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }
}
