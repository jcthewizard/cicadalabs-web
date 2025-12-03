"use client";

import { Camera, Mesh, Plane, Program, Renderer, Texture, Transform, OGLRenderingContext, Raycast, Vec2 } from 'ogl';
import { useEffect, useRef } from 'react';

// Utility functions
function debounce(func: Function, wait: number) {
    let timeout: NodeJS.Timeout;
    return function (this: any, ...args: any[]) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function lerp(p1: number, p2: number, t: number) {
    return p1 + (p2 - p1) * t;
}

function autoBind(instance: any) {
    const proto = Object.getPrototypeOf(instance);
    Object.getOwnPropertyNames(proto).forEach(key => {
        if (key !== 'constructor' && typeof instance[key] === 'function') {
            instance[key] = instance[key].bind(instance);
        }
    });
}

function createTextTexture(gl: OGLRenderingContext, text: string, font = 'bold 30px monospace', color = 'black') {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return { texture: new Texture(gl), width: 0, height: 0 };

    context.font = font;
    const metrics = context.measureText(text);
    const textWidth = Math.ceil(metrics.width);
    const textHeight = Math.ceil(parseInt(font, 10) * 1.2);
    canvas.width = textWidth + 20;
    canvas.height = textHeight + 20;
    context.font = font;
    context.fillStyle = color;
    context.textBaseline = 'middle';
    context.textAlign = 'center';
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillText(text, canvas.width / 2, canvas.height / 2);
    const texture = new Texture(gl, { generateMipmaps: false });
    texture.image = canvas;
    return { texture, width: canvas.width, height: canvas.height };
}

function createBackTexture(gl: OGLRenderingContext, data: any, width = 1024, height = 768) { // Increased resolution
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new Texture(gl);

    // Background
    ctx.fillStyle = '#27272a';
    ctx.fillRect(0, 0, width, height);

    // Text Config
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';

    // Safety check for data
    const safeData = data || {};
    const description = safeData.longDescription || 'No description available.';
    const downloads = safeData.downloads;
    const rating = safeData.rating;

    const hasStats = downloads && rating;

    if (!hasStats) {
        // Center the description vertically and horizontally
        ctx.font = '300 48px Figtree, sans-serif';
        const words = description.split(' ');
        let line = '';
        const maxWidth = width - 200;
        const lineHeight = 64;

        // Calculate lines first
        const lines = [];
        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                lines.push(line);
                line = words[n] + ' ';
            } else {
                line = testLine;
            }
        }
        lines.push(line);

        const totalTextHeight = lines.length * lineHeight;
        let y = (height - totalTextHeight) / 2 + (lineHeight / 3); // Approximate vertical centering

        for (const l of lines) {
            ctx.fillText(l, width / 2, y);
            y += lineHeight;
        }
    } else {
        // Layout with stats
        // 1. Description (Top)
        ctx.font = '300 36px Figtree, sans-serif';
        const words = description.split(' ');
        let line = '';
        let y = 120;
        const maxWidth = width - 160;
        const lineHeight = 50;

        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                ctx.fillText(line, width / 2, y);
                line = words[n] + ' ';
                y += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, width / 2, y);

        // 2. Downloads (Middle)
        y += 120;
        ctx.fillStyle = '#3b82f6';
        ctx.font = 'bold 64px Figtree, sans-serif';
        ctx.fillText(downloads, width / 2, y);

        y += 50;
        ctx.fillStyle = '#888888';
        ctx.font = '400 24px Figtree, sans-serif';
        ctx.fillText('DOWNLOADS', width / 2, y);

        // 3. Rating (Bottom)
        y += 100;
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 64px Figtree, sans-serif';
        ctx.fillText(rating.toString(), width / 2, y);

        y += 50;
        const stars = '★★★★★';
        ctx.fillStyle = '#fbbf24';
        ctx.font = '40px sans-serif';
        ctx.fillText(stars, width / 2, y);
    }

    const texture = new Texture(gl, { generateMipmaps: true });
    texture.image = canvas;
    return texture;
}

class Title {
    gl: OGLRenderingContext;
    plane: Mesh;
    renderer: Renderer;
    text: string;
    textColor: string;
    font: string;
    mesh!: Mesh;

    constructor({ gl, plane, renderer, text, textColor = '#545050', font = '30px sans-serif' }: any) {
        autoBind(this);
        this.gl = gl;
        this.plane = plane;
        this.renderer = renderer;
        this.text = text;
        this.textColor = textColor;
        this.font = font;
        this.createMesh();
    }
    createMesh() {
        const { texture, width, height } = createTextTexture(this.gl, this.text, this.font, this.textColor);
        const geometry = new Plane(this.gl);
        const program = new Program(this.gl, {
            vertex: `
        attribute vec3 position;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
            fragment: `
        precision highp float;
        uniform sampler2D tMap;
        varying vec2 vUv;
        void main() {
          vec4 color = texture2D(tMap, vUv);
          if (color.a < 0.1) discard;
          gl_FragColor = color;
        }
      `,
            uniforms: { tMap: { value: texture } },
            transparent: true
        });
        this.mesh = new Mesh(this.gl, { geometry, program });
        const aspect = width / height;
        const textHeight = this.plane.scale.y * 0.15;
        const textWidth = textHeight * aspect;
        this.mesh.scale.set(textWidth, textHeight, 1);
        this.mesh.position.y = -this.plane.scale.y * 0.5 - textHeight * 0.5 - 0.05;
        this.mesh.setParent(this.plane);
    }
}

class Media {
    extra = 0;
    geometry: Plane;
    gl: OGLRenderingContext;
    image: string;
    index: number;
    length: number;
    renderer: Renderer;
    scene: Transform;
    screen: any;
    text: string;
    viewport: any;
    bend: number;
    textColor: string;
    borderRadius: number;
    font: string;
    program!: Program;
    plane!: Mesh;
    title!: Title;
    speed = 0;
    isBefore = false;
    isAfter = false;
    scale = 1;
    padding = 2;
    width = 0;
    widthTotal = 0;
    x = 0;

    // New properties
    data: any;
    isHovered = false;
    isFlipped = false;
    flipValue = 0; // 0 to 1
    hoverValue = 0; // 0 to 1
    backTexture!: Texture;

    constructor({
        geometry,
        gl,
        image,
        index,
        length,
        renderer,
        scene,
        screen,
        text,
        viewport,
        bend,
        textColor,
        borderRadius = 0,
        font,
        data
    }: any) {
        this.geometry = geometry;
        this.gl = gl;
        this.image = image;
        this.index = index;
        this.length = length;
        this.renderer = renderer;
        this.scene = scene;
        this.screen = screen;
        this.text = text;
        this.viewport = viewport;
        this.bend = bend;
        this.textColor = textColor;
        this.borderRadius = borderRadius;
        this.font = font;
        this.data = data;
        this.createShader();
        this.createMesh();
        this.createTitle();
        this.onResize();
    }
    createShader() {
        const texture = new Texture(this.gl, {
            generateMipmaps: true
        });

        // Create back texture
        this.backTexture = createBackTexture(this.gl, this.data);

        this.program = new Program(this.gl, {
            depthTest: false,
            depthWrite: false,
            cullFace: false, // Important for seeing back face if we rotate
            vertex: `
        precision highp float;
        attribute vec3 position;
        attribute vec2 uv;
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform float uTime;
        uniform float uSpeed;
        uniform float uFlip;
        uniform float uHover;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          
          // Hover scale effect
          float scale = 1.0 + uHover * 0.05;
          p *= scale;

          // Flip rotation (around Y axis)
          float c = cos(uFlip * 3.14159);
          float s = sin(uFlip * 3.14159);
          mat3 rotateY = mat3(
            c, 0.0, s,
            0.0, 1.0, 0.0,
            -s, 0.0, c
          );
          p = rotateY * p;

          // Bend effect
          p.z += (sin(p.x * 4.0 + uTime) * 1.5 + cos(p.y * 2.0 + uTime) * 1.5) * (0.1 + uSpeed * 0.5);
          
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
            fragment: `
        precision highp float;
        uniform vec2 uImageSizes;
        uniform vec2 uPlaneSizes;
        uniform sampler2D tMap;
        uniform sampler2D tMapBack;
        uniform float uBorderRadius;
        uniform float uFlip;
        varying vec2 vUv;
        
        float roundedBoxSDF(vec2 p, vec2 b, float r) {
          vec2 d = abs(p) - b;
          return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0) - r;
        }
        
        void main() {
          vec2 ratio = vec2(
            min((uPlaneSizes.x / uPlaneSizes.y) / (uImageSizes.x / uImageSizes.y), 1.0),
            min((uPlaneSizes.y / uPlaneSizes.x) / (uImageSizes.y / uImageSizes.x), 1.0)
          );
          vec2 uv = vec2(
            vUv.x * ratio.x + (1.0 - ratio.x) * 0.5,
            vUv.y * ratio.y + (1.0 - ratio.y) * 0.5
          );
          
          // Determine which face to show based on flip
          // Simple check: if uFlip > 0.5, show back. 
          // Better: check front facing in vertex, but here we can just mix based on flip value
          // Actually, since we rotate geometry, we can check gl_FrontFacing? 
          // But cullFace is false.
          
          vec4 frontColor = texture2D(tMap, uv);
          vec4 backColor = texture2D(tMapBack, vec2(1.0 - vUv.x, vUv.y)); // Mirror UV for back
          
          // If we are rotated more than 90 degrees (uFlip > 0.5), we see the back
          // But since we rotate the vertex, the fragment shader just sees the texture.
          // We need to switch texture based on orientation.
          // A simple way is to use the flip value.
          
          vec4 color = frontColor;
          if (uFlip > 0.5) {
             color = backColor;
          }

          float d = roundedBoxSDF(vUv - 0.5, vec2(0.5 - uBorderRadius), uBorderRadius);
          float edgeSmooth = 0.002;
          float alpha = 1.0 - smoothstep(-edgeSmooth, edgeSmooth, d);
          
          gl_FragColor = vec4(color.rgb, alpha);
        }
      `,
            uniforms: {
                tMap: { value: texture },
                tMapBack: { value: this.backTexture },
                uPlaneSizes: { value: [0, 0] },
                uImageSizes: { value: [0, 0] },
                uSpeed: { value: 0 },
                uTime: { value: 100 * Math.random() },
                uBorderRadius: { value: this.borderRadius },
                uFlip: { value: 0 },
                uHover: { value: 0 }
            },
            transparent: true
        });
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.src = this.image;
        img.onload = () => {
            texture.image = img;
            this.program.uniforms.uImageSizes.value = [img.naturalWidth, img.naturalHeight];
        };
    }
    createMesh() {
        this.plane = new Mesh(this.gl, {
            geometry: this.geometry,
            program: this.program
        });
        this.plane.setParent(this.scene);
    }
    createTitle() {
        this.title = new Title({
            gl: this.gl,
            plane: this.plane,
            renderer: this.renderer,
            text: this.text,
            textColor: this.textColor,
            font: this.font
        });
    }
    update(scroll: any, direction: string) {
        this.plane.position.x = this.x - scroll.current - this.extra;

        // ... (bend logic same as before)
        const x = this.plane.position.x;
        const H = this.viewport.width / 2;

        if (this.bend === 0) {
            this.plane.position.y = 0;
            this.plane.rotation.z = 0;
        } else {
            const B_abs = Math.abs(this.bend);
            const R = (H * H + B_abs * B_abs) / (2 * B_abs);
            const effectiveX = Math.min(Math.abs(x), H);

            const arc = R - Math.sqrt(R * R - effectiveX * effectiveX);
            if (this.bend > 0) {
                this.plane.position.y = -arc;
                this.plane.rotation.z = -Math.sign(x) * Math.asin(effectiveX / R);
            } else {
                this.plane.position.y = arc;
                this.plane.rotation.z = Math.sign(x) * Math.asin(effectiveX / R);
            }
        }

        this.speed = scroll.current - scroll.last;
        this.program.uniforms.uTime.value += 0.02;
        this.program.uniforms.uSpeed.value = this.speed;

        // Animate Flip and Hover
        const targetFlip = this.isFlipped ? 1 : 0;
        this.flipValue = lerp(this.flipValue, targetFlip, 0.1);
        this.program.uniforms.uFlip.value = this.flipValue;

        const targetHover = this.isHovered ? 1 : 0;
        this.hoverValue = lerp(this.hoverValue, targetHover, 0.1);
        this.program.uniforms.uHover.value = this.hoverValue;

        const planeOffset = this.plane.scale.x / 2;
        const viewportOffset = this.viewport.width / 2;
        this.isBefore = this.plane.position.x + planeOffset < -viewportOffset;
        this.isAfter = this.plane.position.x - planeOffset > viewportOffset;
        if (direction === 'right' && this.isBefore) {
            this.extra -= this.widthTotal;
            this.isBefore = this.isAfter = false;
        }
        if (direction === 'left' && this.isAfter) {
            this.extra += this.widthTotal;
            this.isBefore = this.isAfter = false;
        }
    }
    onResize({ screen, viewport }: any = {}) {
        if (screen) this.screen = screen;
        if (viewport) {
            this.viewport = viewport;
            if (this.plane.program.uniforms.uViewportSizes) {
                this.plane.program.uniforms.uViewportSizes.value = [this.viewport.width, this.viewport.height];
            }
        }
        this.scale = this.screen.height / 1500;
        // Slightly smaller cards (was 900/700)
        this.plane.scale.y = (this.viewport.height * (850 * this.scale)) / this.screen.height;
        this.plane.scale.x = (this.viewport.width * (650 * this.scale)) / this.screen.width;
        this.plane.program.uniforms.uPlaneSizes.value = [this.plane.scale.x, this.plane.scale.y];
        this.padding = 2;
        this.width = this.plane.scale.x + this.padding;
        this.widthTotal = this.width * this.length;
        this.x = this.width * this.index;
    }
}

class App {
    container: HTMLElement;
    scrollSpeed: number;
    scroll: any;
    onCheckDebounce: Function;
    renderer!: Renderer;
    gl!: OGLRenderingContext;
    camera!: Camera;
    scene!: Transform;
    planeGeometry!: Plane;
    mediasImages: any[] = [];
    medias: Media[] = [];
    screen: any;
    viewport: any;
    raf: number = 0;
    isDown = false;
    start = 0;
    boundOnResize!: any;
    boundOnWheel!: any;
    boundOnTouchDown!: any;
    boundOnTouchMove!: any;
    boundOnTouchUp!: any;
    onIndexChange?: (index: number) => void;
    lastReportedIndex: number = -1;
    active: boolean = true;
    activationTime: number = 0;

    // Raycast props
    raycast!: Raycast;
    mouse = new Vec2();
    boundOnMouseMove!: any;
    boundOnClick!: any;
    boundOnKeyDown!: any;

    constructor(
        container: HTMLElement,
        {
            items,
            bend,
            textColor = '#ffffff',
            borderRadius = 0,
            font = 'bold 30px Figtree',
            scrollSpeed = 2,
            scrollEase = 0.05,
            onIndexChange,
            active = true
        }: any = {}
    ) {
        document.documentElement.classList.remove('no-js');
        this.container = container;
        this.scrollSpeed = scrollSpeed;
        this.scroll = { ease: scrollEase, current: 0, target: 0, last: 0 };
        this.onIndexChange = onIndexChange;
        this.active = active;
        this.activationTime = Date.now(); // Track when app was initialized/activated
        this.onCheckDebounce = debounce(this.onCheck, 200);
        this.createRenderer();
        this.createCamera();
        this.createScene();
        this.createRaycast();
        this.onResize();
        this.createGeometry();
        this.createMedias(items, bend, textColor, borderRadius, font);
        this.update();
        this.addEventListeners();
    }
    createRenderer() {
        this.renderer = new Renderer({
            alpha: true,
            antialias: true,
            dpr: Math.min(window.devicePixelRatio || 1, 2)
        });
        this.gl = this.renderer.gl;
        this.gl.clearColor(0, 0, 0, 0);
        this.container.appendChild(this.gl.canvas);
    }
    createCamera() {
        this.camera = new Camera(this.gl);
        this.camera.fov = 45;
        this.camera.position.z = 20;
    }
    createScene() {
        this.scene = new Transform();
    }
    createRaycast() {
        this.raycast = new Raycast(); // Fixed: No arguments
    }
    createGeometry() {
        this.planeGeometry = new Plane(this.gl, {
            heightSegments: 50,
            widthSegments: 100
        });
    }
    createMedias(items: any[], bend = 1, textColor: string, borderRadius: number, font: string) {
        const defaultItems = [
            { image: `https://picsum.photos/seed/1/800/600?grayscale`, text: 'Bridge', longDescription: 'A beautiful bridge spanning a river.', downloads: '1M', rating: 5 },
            { image: `https://picsum.photos/seed/2/800/600?grayscale`, text: 'Desk Setup', longDescription: 'A clean and organized desk setup.', downloads: '500K', rating: 4 },
            { image: `https://picsum.photos/seed/3/800/600?grayscale`, text: 'Waterfall', longDescription: 'A majestic waterfall in a lush forest.', downloads: '2M', rating: 5 },
            { image: `https://picsum.photos/seed/4/800/600?grayscale`, text: 'Strawberries', longDescription: 'Freshly picked ripe strawberries.', downloads: '750K', rating: 4 },
            { image: `https://picsum.photos/seed/5/800/600?grayscale`, text: 'Deep Diving', longDescription: 'Exploring the mysterious depths of the ocean.', downloads: '1.2M', rating: 5 },
            { image: `https://picsum.photos/seed/16/800/600?grayscale`, text: 'Train Track', longDescription: 'An old train track disappearing into the horizon.', downloads: '300K', rating: 3 },
            { image: `https://picsum.photos/seed/17/800/600?grayscale`, text: 'Santorini', longDescription: 'The iconic white and blue buildings of Santorini.', downloads: '1.8M', rating: 5 },
            { image: `https://picsum.photos/seed/8/800/600?grayscale`, text: 'Blurry Lights', longDescription: 'Abstract bokeh lights in the city at night.', downloads: '600K', rating: 4 },
            { image: `https://picsum.photos/seed/9/800/600?grayscale`, text: 'New York', longDescription: 'The bustling streets of New York City.', downloads: '2.5M', rating: 5 },
            { image: `https://picsum.photos/seed/10/800/600?grayscale`, text: 'Good Boy', longDescription: 'A loyal and happy dog.', downloads: '900K', rating: 5 },
            { image: `https://picsum.photos/seed/21/800/600?grayscale`, text: 'Coastline', longDescription: 'A rugged coastline with crashing waves.', downloads: '1.1M', rating: 4 },
            { image: `https://picsum.photos/seed/12/800/600?grayscale`, text: 'Palm Trees', longDescription: 'Palm trees swaying in a tropical breeze.', downloads: '800K', rating: 4 }
        ];
        const galleryItems = items && items.length ? items : defaultItems;
        this.mediasImages = galleryItems.concat(galleryItems);
        this.medias = this.mediasImages.map((data, index) => {
            return new Media({
                geometry: this.planeGeometry,
                gl: this.gl,
                image: data.image,
                index,
                length: this.mediasImages.length,
                renderer: this.renderer,
                scene: this.scene,
                screen: this.screen,
                text: data.text,
                viewport: this.viewport,
                bend,
                textColor,
                borderRadius,
                font
            });
        });
    }
    onTouchDown(e: any) {
        this.isDown = true;
        this.scroll.position = this.scroll.current;
        this.start = e.touches ? e.touches[0].clientX : e.clientX;
    }
    onTouchMove(e: any) {
        if (!this.isDown) return;
        const x = e.touches ? e.touches[0].clientX : e.clientX;
        const distance = (this.start - x) * (this.scrollSpeed * 0.025);
        this.scroll.target = this.scroll.position + distance;
    }
    onTouchUp() {
        this.isDown = false;
        this.onCheck();
    }
    onWheel(e: any) {
        // Ignore wheel events for the first 1000ms after activation to prevent residual momentum
        if (Date.now() - this.activationTime < 1000) return;

        const delta = e.deltaY || e.wheelDelta || e.detail;
        this.scroll.target += (delta > 0 ? this.scrollSpeed : -this.scrollSpeed) * 0.2;
        this.onCheckDebounce();
    }
    onCheck() {
        if (!this.medias || !this.medias[0]) return;
        const width = this.medias[0].width;
        const itemIndex = Math.round(Math.abs(this.scroll.target) / width);
        const item = width * itemIndex;
        this.scroll.target = this.scroll.target < 0 ? -item : item;
    }
    onResize() {
        this.screen = {
            width: this.container.clientWidth,
            height: this.container.clientHeight
        };
        this.renderer.setSize(this.screen.width, this.screen.height);
        this.camera.perspective({
            aspect: this.screen.width / this.screen.height
        });
        const fov = (this.camera.fov * Math.PI) / 180;
        const height = 2 * Math.tan(fov / 2) * this.camera.position.z;
        const width = height * this.camera.aspect;
        this.viewport = { width, height };
        if (this.medias) {
            this.medias.forEach(media => media.onResize({ screen: this.screen, viewport: this.viewport }));
        }
    }
    onMouseMove(e: any) {
        this.mouse.x = (e.touches ? e.touches[0].clientX : e.clientX) / this.screen.width * 2 - 1;
        this.mouse.y = -(e.touches ? e.touches[0].clientY : e.clientY) / this.screen.height * 2 + 1;
    }

    onClick(e: any) {
        if (!this.active) return;
        this.onMouseMove(e);
        this.raycast.castMouse(this.camera, this.mouse);
        const hits = this.raycast.intersectBounds(this.medias.map(m => m.plane));

        if (hits.length) {
            const hitMesh = hits[0];
            const media = this.medias.find(m => m.plane === hitMesh);
            if (media) {
                // Calculate distance to center to determine if we should flip or scroll
                // The center is at x=0 (relative to scroll). 
                // Media position is calculated in update: this.plane.position.x
                // If the card is close to 0, it's centered.

                // However, we need to know the "index" relative to scroll.
                // Let's use the visual position.
                const x = media.plane.position.x;
                const threshold = 0.5; // Stricter tolerance for "centered" (world units, card width is ~10)

                if (Math.abs(x) < threshold) {
                    // It is centered, flip it
                    media.isFlipped = !media.isFlipped;
                } else {
                    // Not centered, scroll to it
                    // We need to find the target scroll position for this item.
                    // The item's base position is media.x
                    // The current scroll is this.scroll.current
                    // We want media.plane.position.x to be 0
                    // media.plane.position.x = media.x - scroll - extra
                    // So targetScroll = media.x - extra

                    // This is tricky because of the infinite scrolling "extra" offset.
                    // A simpler way: just add the current visual offset to the target.
                    this.scroll.target += x;
                    this.onCheckDebounce();
                }
            }
        }
    }

    onKeyDown(e: KeyboardEvent) {
        if (!this.active) return;
        if (e.key === 'ArrowRight') {
            this.scroll.target += this.medias[0].width;
            this.onCheckDebounce();
        } else if (e.key === 'ArrowLeft') {
            this.scroll.target -= this.medias[0].width;
            this.onCheckDebounce();
        }
    }

    update() {
        this.scroll.current = lerp(this.scroll.current, this.scroll.target, this.scroll.ease);
        const direction = this.scroll.current > this.scroll.last ? 'right' : 'left';

        // Raycast for hover
        if (this.active) {
            this.raycast.castMouse(this.camera, this.mouse);
            const hits = this.raycast.intersectBounds(this.medias.map(m => m.plane));

            this.medias.forEach(media => {
                media.isHovered = false;
            });

            if (hits.length) {
                const hitMesh = hits[0];
                const media = this.medias.find(m => m.plane === hitMesh);
                if (media) {
                    media.isHovered = true;
                }
            }
        }

        if (this.medias) {
            this.medias.forEach(media => media.update(this.scroll, direction));
        }
        this.renderer.render({ scene: this.scene, camera: this.camera });
        this.scroll.last = this.scroll.current;

        // Calculate current index
        if (this.medias && this.medias[0]) {
            const width = this.medias[0].width;
            // Use modulo to map back to original items length
            // The gallery has 2x items (doubled), so we mod by half the length
            const rawIndex = Math.round(Math.abs(this.scroll.current) / width);
            const realIndex = rawIndex % (this.medias.length / 2);

            if (this.onIndexChange && realIndex !== this.lastReportedIndex) {
                this.onIndexChange(realIndex);
                this.lastReportedIndex = realIndex;
            }
        }

        this.raf = window.requestAnimationFrame(this.update.bind(this));
    }
    addEventListeners() {
        this.boundOnResize = this.onResize.bind(this);
        this.boundOnWheel = this.onWheel.bind(this);
        this.boundOnTouchDown = this.onTouchDown.bind(this);
        this.boundOnTouchMove = this.onTouchMove.bind(this);
        this.boundOnTouchUp = this.onTouchUp.bind(this);
        this.boundOnMouseMove = this.onMouseMove.bind(this);
        this.boundOnClick = this.onClick.bind(this);
        this.boundOnKeyDown = this.onKeyDown.bind(this);

        window.addEventListener('resize', this.boundOnResize);
        // Only add interaction listeners if active
        if (this.active) {
            window.addEventListener('mousewheel', this.boundOnWheel);
            window.addEventListener('wheel', this.boundOnWheel);
            window.addEventListener('mousedown', this.boundOnTouchDown);
            window.addEventListener('mousemove', this.boundOnTouchMove);
            window.addEventListener('mouseup', this.boundOnTouchUp);
            window.addEventListener('touchstart', this.boundOnTouchDown);
            window.addEventListener('touchmove', this.boundOnTouchMove);
            window.addEventListener('touchend', this.boundOnTouchUp);

            // Raycast listeners
            window.addEventListener('mousemove', this.boundOnMouseMove);
            window.addEventListener('click', this.boundOnClick);

            // Keyboard listener
            window.addEventListener('keydown', this.boundOnKeyDown);
        }
    }

    removeEventListeners() {
        window.removeEventListener('resize', this.boundOnResize);
        window.removeEventListener('mousewheel', this.boundOnWheel);
        window.removeEventListener('wheel', this.boundOnWheel);
        window.removeEventListener('mousedown', this.boundOnTouchDown);
        window.removeEventListener('mousemove', this.boundOnTouchMove);
        window.removeEventListener('mouseup', this.boundOnTouchUp);
        window.removeEventListener('touchstart', this.boundOnTouchDown);
        window.removeEventListener('touchmove', this.boundOnTouchMove);
        window.removeEventListener('touchend', this.boundOnTouchUp);

        window.removeEventListener('mousemove', this.boundOnMouseMove);
        window.removeEventListener('click', this.boundOnClick);
        window.removeEventListener('keydown', this.boundOnKeyDown);
    }

    destroy() {
        window.cancelAnimationFrame(this.raf);
        this.removeEventListeners();
        if (this.renderer && this.renderer.gl && this.renderer.gl.canvas.parentNode) {
            this.renderer.gl.canvas.parentNode.removeChild(this.renderer.gl.canvas);
        }
    }
}

interface CircularGalleryProps {
    items?: { image: string; text: string }[];
    bend?: number;
    textColor?: string;
    borderRadius?: number;
    font?: string;
    scrollSpeed?: number;
    scrollEase?: number;
    onIndexChange?: (index: number) => void;
    active?: boolean;
}

export default function CircularGallery({
    items,
    bend = 3,
    textColor = '#ffffff',
    borderRadius = 0.05,
    font = 'bold 30px Figtree',
    scrollSpeed = 2,
    scrollEase = 0.05,
    onIndexChange,
    active = true
}: CircularGalleryProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const appRef = useRef<App | null>(null);

    useEffect(() => {
        if (!containerRef.current) return;
        // Initialize app
        appRef.current = new App(containerRef.current, { items, bend, textColor, borderRadius, font, scrollSpeed, scrollEase, onIndexChange, active });
        return () => {
            appRef.current?.destroy();
        };
    }, [items, bend, textColor, borderRadius, font, scrollSpeed, scrollEase, onIndexChange]); // Removed 'active' from dependencies

    // Update active state dynamically
    useEffect(() => {
        if (appRef.current) {
            appRef.current.active = active;
            // Re-bind or unbind listeners if needed, but our App class checks 'active' in handlers
            // For better performance/correctness, we should add/remove listeners
            if (active) {
                appRef.current.addEventListeners();
            } else {
                appRef.current.removeEventListeners();
            }
        }
    }, [active]);

    return <div className="circular-gallery w-full h-full overflow-hidden cursor-grab active:cursor-grabbing" ref={containerRef} />;
}
