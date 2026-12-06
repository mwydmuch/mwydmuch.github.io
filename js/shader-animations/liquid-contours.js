'use strict';

const NAME = "Liquid contours shader",
      FILE = "liquid-contours.js",
      DESC = `
Moving contour lines on a rippling surface.

A fragment shader bends a slope into hills and valleys, then draws stripes at
regular height intervals. The lines crowd together on steep slopes and spread
apart where the surface flattens.

Coded by me (Marek Wydmuch) + Codex and GPT Astra 6.2 in 2026.
`;

const ShaderAnimation = require("../threejs-shader-animation");

const FRAGMENT_SHADER = `
    uniform float time, scale;
    uniform vec2 resolution;
    uniform vec3 mainColor, secColor, bgColor;
    uniform vec3 accents[4];

    float hill(vec2 p, vec2 radius) {
        p /= radius;
        return exp(-dot(p, p));
    }

    void main() {
        float t = time * 0.055;
        vec2 p = (gl_FragCoord.xy - 0.5 * resolution)
               / (min(resolution.x * 0.5, resolution.y * 0.36) * scale);

        // Bend a slope into folds and closed contour rings.
        p.x += 0.10 * sin(3.0 * p.y + t) + 0.04 * sin(6.0 * p.y - t);
        p.y += 0.13 * sin(4.0 * p.x + t);
        float x = p.x + 0.7;
        float h = p.x + 0.12 * sin(3.0 * p.x + 2.0 * p.y - t)
                + 0.55 * sin(4.0 * p.y + t) * exp(-5.0 * x * x)
                - 0.85 * hill(p + vec2(0.39, 0.80), vec2(0.42, 0.28))
                + 0.38 * hill(p - vec2(-0.42, 1.78), vec2(0.23, 0.25));

        // Fade to the average stripe color where the folds get finer than a pixel.
        float phase = 220.0 * h;
        float contrast = 1.0 - smoothstep(0.8, 3.8, fwidth(phase));
        float stripe = smoothstep(-0.75, 0.75, contrast * cos(phase));

        vec3 color = mix(accents[0], accents[1], 0.5 + 0.5 * sin(5.0 * h + 3.0 * p.y));
        color = mix(color, mainColor, smoothstep(0.5, 1.8, -p.y));
        color = mix(color, secColor, hill(p + vec2(0.42, 1.18), vec2(0.85, 0.79)));
        color = mix(color, accents[2], hill(p + vec2(0.0, 0.75), vec2(0.24, 0.68)));
        color = mix(color, accents[3], hill(p + vec2(0.06, 0.77), vec2(0.095, 0.37)));
        gl_FragColor = vec4(mix(bgColor, color, stripe), 1.0);
    }
`;

class LiquidContours extends ShaderAnimation {
    constructor(canvas, colors, colorsAlt, bgColor) {
        super(canvas, colors, colorsAlt, bgColor, FRAGMENT_SHADER, NAME, FILE, DESC);
        this.shaderMaterial.extensions.derivatives = true;
        this.updateColors(colors, colorsAlt, bgColor);
    }

    updateColors(colors, colorsAlt, bgColor) {
        super.updateColors(colors, colorsAlt, bgColor);
        this.shaderMaterial.uniforms.accents = {
            value: [6, 0, 1, 3].map(i => new THREE.Color(colorsAlt[i] || colors[i % colors.length]))
        };
    }
}

module.exports = LiquidContours;
