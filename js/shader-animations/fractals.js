'use strict';

const NAME = "Fractals explorer",
      FILE = "fractals.js",
      DESC = `
Fragment shader showcasing several classic fractals with interactive zoom and pan controls.

I learned about fractals in 6th grade and was quite fascinated by them for a while. 
That's why I decided to implement this shader when learning about shaders.

Originally coded by me (Marek Wydmuch) in 2024, 
aliasing and fixes added in 2026 with Codex and GPT Sol 6.1.
`;

const MAX_ITER = 2048;
const FRAGMENT_SHADER = `
    precision highp float;

    uniform float time;
    uniform float scale;
    uniform float zoom;
    uniform vec2 center;
    uniform vec2 juliaC;
    uniform int fractalType;
    uniform vec2 resolution;
    uniform vec3 mainColor;
    uniform vec3 bgColor;

    uniform highp sampler2D orbit;
    uniform int orbitLength;
    uniform float iterations;
    uniform int sampleCount;
    const int MAX_ITER = ${MAX_ITER};

    vec3 palette(float t) {
        vec3 black = vec3(0.0);
        vec3 accent = mainColor;
        vec3 white = vec3(1.0);

        float mid = smoothstep(0.0, 0.65, t);
        float high = smoothstep(0.45, 1.0, pow(t, 0.85));

        float accentWeight = 0.25 + 0.75 * mid;

        vec3 color = mix(black, accent, accentWeight);
        color = mix(color, white, high * 0.85);
        return color;
    }

    vec2 mul(vec2 a, vec2 b) {
        return vec2(a.x*b.x - a.y*b.y, a.x*b.y + a.y*b.x);
    }

    vec2 stepOrbit(vec2 z, vec2 c) {
        if (fractalType == 5) return mul(c, mul(z, vec2(1., 0.) - z));
        vec2 square = mul(z, z);
        if (fractalType == 4) square = mul(square, z);
        return square + c;
    }

    // F(r + d, c + dc) - F(r, c), expanded to keep even tiny offsets.
    vec2 stepDelta(vec2 r, vec2 d, vec2 dc) {
        if (fractalType == 5) {
            vec2 one = vec2(1., 0.);
            return mul(center + dc, mul(d, one - 2.*r - d)) + mul(dc, mul(r, one - r));
        }
        if (fractalType == 4)
            return mul(d, 3.*mul(r, r + d) + mul(d, d)) + dc;
        return mul(d, 2.*r + d) + dc;
    }

    vec2 reference(int i) {
        return texture2D(orbit, vec2((float(i) - 0.5) / float(MAX_ITER), 0.5)).xy;
    }

    vec3 fractalColor(vec2 offset) {
        bool julia = fractalType == 1 || fractalType == 3;
        vec2 initial = vec2(fractalType == 5 ? 0.5 : 0., 0.);
        vec2 c = julia ? juliaC : center + offset;
        vec2 z = julia ? center + offset : initial;
        vec2 dc = julia ? vec2(0.) : offset;
        vec2 d = julia ? offset : vec2(0.);
        vec2 r = julia ? center : initial;
        int j = 0;
        for (int i = 0; i < MAX_ITER; ++i) {
            if (float(i) >= iterations) break;
            if (j < orbitLength) {
                d = stepDelta(r, d, dc);
                j++;
                r = reference(j);
                z = r + d;
                vec2 relative = z - initial;
                if (!julia && (j == orbitLength || dot(relative, relative) < dot(d, d))) {
                    j = 0;
                    r = initial;
                    d = relative;
                }
            } else {
                z = stepOrbit(z, c);
            }
            float mag2 = dot(z, z);
            if (mag2 > 64.) {
                float degree = fractalType == 4 ? 3. : 2.;
                float n = float(i) + 1. - log(0.5 * log(mag2)) / log(degree);
                float frequency = fractalType == 1 ? 0.42 : 0.085;
                float visibility = smoothstep(0., 12., iterations - float(i));
                return visibility * palette(0.5 - 0.5 * cos(frequency * n));
            }
        }
        return vec3(0.);
    }

    // Keep the pattern fixed across frames. Rotate the four-sample grid so
    // each sample covers a different row and column within the pixel.
    vec2 sampleOffset(int i) {
        if (sampleCount == 4) {
            vec2 p = i < 2 ? vec2(-0.375, 0.125) : vec2(0.125, 0.375);
            return i == 0 || i == 2 ? p : -p;
        }
        return vec2(0.);
    }

    void main() {
        float pixelSize = zoom / (resolution.y * max(scale, 0.02));
        vec2 pixel = gl_FragCoord.xy - 0.5 * resolution;
        vec3 sum = vec3(0.);
        for (int i = 0; i < 9; ++i) {
            if (i >= sampleCount) break;
            sum += fractalColor((pixel + sampleOffset(i)) * pixelSize);
        }
        gl_FragColor = vec4(sum / float(sampleCount), 1.);
    }
`;

const ShaderAnimation = require("../threejs-shader-animation");

class FractalsShaderAnimation extends ShaderAnimation {
    constructor(canvas, colors, colorsAlt, bgColor) {
        super(canvas, colors, colorsAlt, bgColor, FRAGMENT_SHADER, NAME, FILE, DESC);

        this.baseJulia = new THREE.Vector2(-0.70176, -0.3842);

        const fractalConfigs = [
            {
                name: "Mandelbrot",
                type: 0,
                baseCenterX: -0.743643887037151,
                baseCenterY: 0.13182590420533,
                startZoom: 0.55,
                zoomRate: 0.16,
            },
            {
                name: "Douady Rabbit",
                type: 1,
                // A repelling fixed point keeps the boundary in view during zoom.
                baseCenterX: -0.27633762359311753,
                baseCenterY: 0.4797279843093949,
                startZoom: 3.6,
                zoomRate: 0.15,
                juliaBaseX: -0.122561166876654,
                juliaBaseY: 0.744861766619744
            },
            {
                name: "Julia",
                type: 3,
                // Keep c fixed so this repelling fixed point stays on the boundary.
                baseCenterX: -0.49452008674849657,
                baseCenterY: -0.19315849177873873,
                startZoom: 1.0,
                zoomRate: 0.12
            },
            {
                name: "Multibrot (p=3)",
                type: 4,
                // The critical orbit lands on a repelling fixed point.
                baseCenterX: 0.36803268046781307,
                baseCenterY: 0.7405498795800146,
                startZoom: 0.72,
                zoomRate: 0.13,
            },
            {
                name: "Mandelbrot Lambda",
                type: 5,
                // Map a Mandelbrot branch point via lambda = 1 + sqrt(1 - 4c).
                baseCenterX: 2.655172357398713,
                baseCenterY: -1.1555129065978993,
                startZoom: 2.6,
                zoomRate: 0.13,
                maxZoom: 5.0
            }
        ];

        this.fractals = [];
        for (let i = 0; i < fractalConfigs.length; ++i) {
            this.fractals.push(this.createFractal(fractalConfigs[i]));
        }

        this.fractalOptions = [];
        for (let i = 0; i < this.fractals.length; ++i) {
            this.fractalOptions.push(this.fractals[i].name);
        }

        this.selectedFractalName = this.fractals.length > 0 ? this.fractals[0].name : "";
        this.zoomSpeed = 0.1;
        this.antiAliasing = "4x";
        this.viewCenter = this.fractals.length > 0 ? this.fractals[0].baseCenter.clone() : new THREE.Vector2();
        this.dragAnchor = new THREE.Vector2();
        this.dragPointerId = null;

        this.shaderMaterial.uniforms.zoom = { value: 1.0 };
        this.shaderMaterial.uniforms.center = { value: this.viewCenter.clone() };
        this.shaderMaterial.uniforms.juliaC = { value: this.baseJulia.clone() };
        const initialType = this.fractals.length > 0 ? this.fractals[0].type : 0;
        this.shaderMaterial.uniforms.fractalType = { value: initialType };

        const data = new Float32Array(4 * MAX_ITER);
        const orbit = new THREE.DataTexture(data, MAX_ITER, 1, THREE.RGBAFormat, THREE.FloatType);
        orbit.needsUpdate = true;
        this.shaderMaterial.uniforms.orbit = { value: orbit };
        this.shaderMaterial.uniforms.orbitLength = { value: 0 };
        this.shaderMaterial.uniforms.iterations = { value: 220 };
        this.shaderMaterial.uniforms.sampleCount = { value: 4 };

        this.zoomValue = this.fractals.length > 0 ? this.fractals[0].startZoom : 1.0;
        this.currentFractalIndex = -1;
        this.registerInteractionEvents();

        if (this.fractals.length > 0) this.switchFractal(0);
    }

    createFractal(config) {
        const fractal = {
            name: config.name,
            type: config.type,
            baseCenter: new THREE.Vector2(config.baseCenterX, config.baseCenterY),
            startZoom: config.startZoom || 0.75,
            zoomRate: config.zoomRate || 0.14,
            juliaBase: config.juliaBaseX !== undefined
                ? new THREE.Vector2(config.juliaBaseX, config.juliaBaseY)
                : this.baseJulia.clone(),
            maxZoom: config.maxZoom || (config.startZoom || 0.75) * 10.0
        };
        return fractal;
    }

    findFractalIndex(name) {
        for (let i = 0; i < this.fractals.length; ++i) {
            if (this.fractals[i].name === name) return i;
        }
        return -1;
    }

    switchFractal(index) {
        if (index < 0 || index >= this.fractals.length) return;

        const fractal = this.fractals[index];
        this.currentFractalIndex = index;
        this.zoomValue = fractal.startZoom;
        this.viewCenter.copy(fractal.baseCenter);

        this.shaderMaterial.uniforms.fractalType.value = fractal.type;
        this.shaderMaterial.uniforms.zoom.value = this.zoomValue;
        this.shaderMaterial.uniforms.center.value.copy(this.viewCenter);
        this.shaderMaterial.uniforms.juliaC.value.copy(fractal.juliaBase);
        this.updateOrbit();
    }

    // Leave several double-precision steps per pixel for navigation and orbit arithmetic.
    minZoom() {
        const magnitude = Math.max(1, Math.abs(this.viewCenter.x), Math.abs(this.viewCenter.y));
        return 32 * Number.EPSILON * magnitude * this.canvas.height * Math.max(this.scale, 0.02);
    }

    updateOrbit() {
        const u = this.shaderMaterial.uniforms;
        const type = u.fractalType.value;
        const julia = type === 1 || type === 3;
        const span = this.zoomValue / Math.max(this.scale, 0.02);
        const depth = Math.max(0, -Math.log2(span));
        const limit = Math.min(MAX_ITER, 220 + 2 * depth * depth);
        u.iterations.value = limit;
        const { x: cx, y: cy } = julia ? u.juliaC.value : this.viewCenter;
        // Use the inexpensive direct shader until float rounding approaches a pixel.
        const magnitude = Math.max(1, Math.abs(this.viewCenter.x), Math.abs(this.viewCenter.y));
        const floatSpacing = magnitude * Math.pow(2, -23);
        if (span > 0.02 && span / this.canvas.height > 8 * floatSpacing) {
            u.orbitLength.value = 0;
            return;
        }
        const key = [type, this.viewCenter.x, this.viewCenter.y, cx, cy].join(',');
        if (key === this.orbitKey) {
            u.orbitLength.value = this.orbitLength;
            return;
        }

        // Compute one trajectory in JS doubles. The GPU only needs its rounded
        // values as coefficients, never to subtract two nearly equal positions.
        const texture = u.orbit.value;
        const data = texture.image.data;
        let x = julia ? this.viewCenter.x : (type === 5 ? 0.5 : 0);
        let y = julia ? this.viewCenter.y : 0;
        let i = 0;
        while (i < MAX_ITER) {
            const xx = x*x, yy = y*y, xy = x*y;
            if (type === 5) {
                const a = x - xx + yy, b = y - 2*xy;
                x = cx*a - cy*b;
                y = cx*b + cy*a;
            } else if (type === 4) {
                x = x*(xx - 3*yy) + cx;
                y = y*(3*xx - yy) + cy;
            } else {
                x = xx - yy + cx;
                y = 2*xy + cy;
            }
            data[4*i] = x;
            data[4*i + 1] = y;
            ++i;
            if (x*x + y*y > 64) break;
        }
        texture.needsUpdate = true;
        this.orbitKey = key;
        this.orbitLength = u.orbitLength.value = i;
    }

    registerInteractionEvents() {
        this.canvas.style.touchAction = "none";
        this.canvas.style.cursor = "grab";
        this.canvas.addEventListener("contextmenu", event => event.preventDefault());
        this.canvas.addEventListener("pointerdown", event => {
            if (this.dragPointerId !== null || (event.button !== 0 && event.button !== 2)) return;
            this.dragPointerId = event.pointerId;
            this.dragAnchor.copy(this.getPointerUv(event)).multiplyScalar(this.zoomValue).add(this.viewCenter);
            this.canvas.setPointerCapture(event.pointerId);
            this.canvas.style.cursor = "grabbing";
        });

        this.canvas.addEventListener("pointermove", event => {
            if (event.pointerId !== this.dragPointerId) return;
            this.viewCenter.copy(this.dragAnchor).addScaledVector(this.getPointerUv(event), -this.zoomValue);
        });

        const endDrag = event => {
            if (event.pointerId !== this.dragPointerId) return;
            this.dragPointerId = null;
            this.canvas.style.cursor = "grab";
        };
        this.canvas.addEventListener("pointerup", endDrag);
        this.canvas.addEventListener("pointercancel", endDrag);
        this.canvas.addEventListener("lostpointercapture", endDrag);

        this.canvas.addEventListener("wheel", (event) => {
            event.preventDefault();
            this.zoomAtTarget(event.deltaY);
        }, { passive: false });
    }

    getPointerUv(event) {
        const rect = this.canvas.getBoundingClientRect(),
              width = Math.max(rect.right - rect.left, 1),
              height = Math.max(rect.bottom - rect.top, 1),
              aspect = this.canvas.width / Math.max(this.canvas.height, 1),
              scale = Math.max(this.scale, 0.02),
              x = (event.clientX - rect.left) / width,
              y = (event.clientY - rect.top) / height;

        return new THREE.Vector2(
            (x - 0.5) * aspect / scale,
            (0.5 - y) / scale
        );
    }

    zoomAtTarget(deltaY) {
        const current = this.fractals[this.currentFractalIndex];
        if (!current) return;
        const factor = Math.exp(Math.sign(deltaY) * 0.22);
        this.zoomValue = Math.min(current.maxZoom, Math.max(this.minZoom(), this.zoomValue * factor));
    }

    restart() {
        super.restart();
        const index = this.findFractalIndex(this.selectedFractalName);
        this.switchFractal(index >= 0 ? index : 0);
    }

    update(elapsed) {
        super.update(elapsed);

        if (this.currentFractalIndex < 0 ||
            this.fractals[this.currentFractalIndex].name !== this.selectedFractalName) {
            const target = this.findFractalIndex(this.selectedFractalName);
            if (target >= 0) this.switchFractal(target);
        }

        const current = this.fractals[this.currentFractalIndex];
        if (this.dragPointerId === null && this.zoomSpeed !== 0.0) {
            const rate = current.zoomRate * elapsed * 0.01 * this.zoomSpeed;
            const factor = Math.exp(-rate);
            this.zoomValue = Math.min(current.maxZoom, this.zoomValue * factor);
        }
        this.zoomValue = Math.max(this.minZoom(), this.zoomValue);
        this.shaderMaterial.uniforms.zoom.value = this.zoomValue;

        this.shaderMaterial.uniforms.center.value.copy(this.viewCenter);
        this.shaderMaterial.uniforms.sampleCount.value = this.antiAliasing === "4x" ? 4 : 1;

        this.updateOrbit();
    }

    getSettings() {
        return [
            {prop: "changeZoomTarget", type: "text", value: '<drag to pan>'},
            {prop: "selectedFractalName", name: "Fractal", type: "select", values: this.fractalOptions },
            {prop: "zoomSpeed", name: "Zoom speed", type: "float", step: 0.01, min: -1, max: 1 },
            {prop: "antiAliasing", name: "Anti-aliasing", type: "select", values: ["off", "4x"] },
            this.getSeedSettings()
        ];
    }
}

module.exports = FractalsShaderAnimation;
