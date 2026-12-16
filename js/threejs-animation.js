'use strict';

/*
 * Base class for the background animations that use three.js
 */

const Animation = require("./animation");

class ThreejsAnimation extends Animation {
    constructor(canvas, colors, colorsAlt, bgColor,
                name = "",
                file = "",
                description = "",
                seed = "random") {
        super(canvas, colors, colorsAlt, bgColor, name, file, description, seed, null);

        // Let Three.js choose WebGL 2 or fall back to WebGL 1.
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, stencil: false, canvas: canvas });
        this.ctx = this.renderer.getContext();
        this.resetFont();

        // Set the size of the renderer to the size of the window
        this.renderer.setSize(canvas.width, canvas.height, false);
        
        // Create a new scene
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(bgColor);

        // Create a camera, which determines what we'll see when we render the scene
        this.camera = new THREE.PerspectiveCamera(75, canvas.width / canvas.height, 1, 1000);
        // this.camera.position.set(0, 0, 5);

        // this.renderer.setClearColor(0xFFFFFF);
    }

    update(elapsed){
        return super.update(elapsed);
    }

    draw() {
        this.renderer.render(this.scene, this.camera);
    }

    clear(){
        if(!this.renderer) return;
        this.renderer.setClearColor(this.bgColor, 1);
        this.renderer.clear(true, true, true);
    }

    resize(){
        super.resize();
        const width = this.canvas.width,
              height = this.canvas.height;
        this.renderer.setSize(width, height, false);
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    updateColors(colors, colorsAlt, bgColor){
        super.updateColors(colors, colorsAlt, bgColor);
        if(this.scene) this.scene.background = new THREE.Color(bgColor);
        if(this.renderer) this.renderer.setClearColor(bgColor, 1);
    }

    getCodeUrl(){
        return "https://github.com/mwydmuch/mwydmuch.github.io/blob/master/js/threejs-animations/" + this.file;
    }
}

module.exports = ThreejsAnimation;
