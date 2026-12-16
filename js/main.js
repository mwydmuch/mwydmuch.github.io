'use strict';

// TODO: Refactor/wrap this code into animation/background controller class/module

// Require
// ---------------------------------------------------------------------------------------------------------------------

const Utils = require("./utils");
const createGpuDrawTimer = require("./gpu-draw-timer");

const ThreeNPlusOne = require("./animations/3n+1"),
      BriansBrainAutomata = require("./animations/brians-brain-automata"),
      Cardioids = require("./animations/cardioids"),
      CircularWaves = require("./animations/circular-waves"),
      //Coding = require("./animations/coding"),
      DayAndNightAutomata = require("./animations/day-and-night-automata"),
      FiguresSpiral = require("./animations/figures-spiral"),
      GameOfLife = require("./animations/game-of-life"),
      GameOfLifeIsometric = require("./animations/game-of-life-isometric"),
      GlitchAutomata = require("./animations/glitch-automata"),
      GradientDescent = require("./animations/gradient-descent"),
      Matrix = require("./animations/matrix"),
      MLinPL = require("./animations/mlinpl"),
      Network = require("./animations/network"),
      //NeuralNetwork = require("./animations/neural-network"),
      NoisyLines = require("./animations/noisy-lines"),
      ParticlesAndAttractors = require("./animations/particles-and-attractors"),
      ParticlesVortex = require("./animations/particles-vortex"),
      ParticlesWaves = require("./animations/particles-waves"),
      PerlinNoiseGrid = require("./animations/perlin-noise-grid"),
      PerlinNoiseParticles = require("./animations/perlin-noise-particles"),
      Pong = require("./animations/pong"),
      RockPaperScissorsAutomata = require("./animations/rock-paper-scissors-automata"),
      SandAutomata = require("./animations/sand-automata"),
      Quadtree = require("./animations/quadtree"),
      RecursiveSquares = require("./animations/recursive-squares"),
      ShortestPathGrid = require("./animations/shortest-path-grid"),
      ShortestPathMap = require("./animations/shortest-path-map"),
      SineWaves = require("./animations/sine-waves"),
      Sorting = require("./animations/sorting"),
      SpinningShapes = require("./animations/spinning-shapes"),
      Spirograph = require("./animations/spirograph"),
      Vectors = require("./animations/vectors"),
      //TreeVisualization = require("./animations/tree-visualization"),

      // Shader animations
      TestShader = require("./shader-animations/test"),
      Fractals = require("./shader-animations/fractals"),
      FractionalBrownianMotion = require("./shader-animations/fbm"),
      LiquidContours = require("./shader-animations/liquid-contours"),
      LavaSlime = require("./shader-animations/lava-slime"),
      PerlinNoise = require("./shader-animations/perlin-noise"),
      PerlinNoiseGridShader = require("./shader-animations/perlin-noise-grid"),

      // Three.js animations
      //Cubes = require("./threejs-animations/cubes"),
      //EvaporatingCubes = require("./threejs-animations/evaporating-cubes"),
      //ModelsShadersGallery = require("./threejs-animations/model-shaders-gallery"),
      //SpringyCubes = require("./threejs-animations/springy-cubes"),
      TestThreejs = require("./threejs-animations/test"),
      GradientDescent3D = require("./threejs-animations/gradient-descent");
      



// Globals
// ---------------------------------------------------------------------------------------------------------------------

let fps = 30,
    framesIntervalMs = 1000 / fps,
    then = 0,
    paused = false,
    width = 0,
    height = 0,
    lastWidth = 0,
    lastHeight = 0,
    resolution = "fit",
    fixedWidth = 0,
    fixedHeight = 0,
    resizeEndDelayMs = 100,
    resizeTimeout = null,
    resizePending = false;

// For stats
let sampleSize = 30,
    frames = 0,
    avgDrawTimeMs = null,
    avgElapsedTimeMs = null,
    trueThen = 0,
    gpuDrawTimer = null;

const bgColors = {
    "black": "#000000",
    "white": "#FFFFFF"
};
let bgColor = "#FFFFFF";

let colors = [ // Green palette
    "#349BA9",
    "#41B8AD",
    "#73D4AD",
    "#AEEABF",
    "#73D4AD",
    "#41B8AD",
];

// const colorsAlt = [ // Alt palette
//     "#4E2463",
//     "#B53C6B",
//     "#E36D5D",
//     "#ECAA7D",
//     "#1D5C86",
//     "#2B3875",
//     "#362f73"
// ];

let colorsAlt = [ // Alt palette
    "#602180",
    "#B6245C",
    "#E14F3B",
    "#EC8C4D",
    "#FFF202",
    "#99F32B",
    "#106AA6",
    "#283B93",
];


// Get elements for different animation controls
// ---------------------------------------------------------------------------------------------------------------------

let canvas = document.getElementById("background");
const container = document.getElementById("background-container"),
      content = document.getElementById("me"),
      elemBgShow = document.getElementById("background-show"),
      elemBgName = document.getElementById("background-name"),
      elemBgDesc = document.getElementById("background-description"),
      elemBgPrev = document.getElementById("background-previous"),
      elemBgNext = document.getElementById("background-next"),
      elemBgCode = document.getElementById("background-code"),
      elemBgReset = document.getElementById("background-reset"),
      elemBgRestart = document.getElementById("background-restart"),
      elemBgPlayPause = document.getElementById("background-play-pause"),
      elemBgSettings = document.getElementById("background-settings"),
      elemBgSettingsControls = document.getElementById("background-settings-controls"),
      elemBgSettingsControlsTitlebar = document.getElementById("background-settings-controls-titlebar"),
      elemBgSettingsControlsGlobalList = document.getElementById("background-settings-controls-global-list"),
      elemBgSettingsControlsContent = document.getElementById("background-settings-controls-content"),
      elemBgSettingsClose = document.getElementById("background-settings-close"),
      elemBgStats = document.getElementById("background-stats"),
      elemBgAnimationSelect = document.getElementById("background-settings-animation-select"),
      elemBgAnimationFps = document.getElementById("background-settings-animation-fps"),
      elemBgAnimationResolution = document.getElementById("background-settings-animation-resolution"),
      elemBgColor = document.getElementById("background-settings-bg-color"),
      elemBgGetSettingsURL = document.getElementById("background-copy-settings-url");

      
if(canvas){
    
    // Create the initial animation and initiate the animation loop
    // ---------------------------------------------------------------------------------------------------------------------

    let allAnimations = [
        // Class, name, hidden, startAnimation
        {class: ThreeNPlusOne, name: "3n+1"},
        {class: BriansBrainAutomata, name: "brian's brain automata"},
        {class: Cardioids, name: "cardioids"},
        {class: CircularWaves, name: "circular waves"},
        //{class: Coding, name: "coding"},  // Disabled till finished
        //{class: Cubes, name: "cubes"},  // Disabled till finished
        {class: DayAndNightAutomata, name: "day and night automata"},
        //{class: EvaporatingCubes, name: "evaporating cubes"},  // Disabled till finished
        {class: FiguresSpiral, name: "figures spiral", hidden: true},  // Hidden cause it's not that interesting
        {class: Fractals, name: "fractals (shader)", hidden: false},
        {class: FractionalBrownianMotion, name: "fractional brownian motion (shader)"},
        {class: GameOfLife, name: "game of life"},
        {class: GameOfLifeIsometric, name: "isometric game of life"},
        {class: GlitchAutomata, name: "glitch automata", startAnimation: false},  // Disable as a start animation, as it may not be visually pleasing for everyone
        {class: GradientDescent, name: "gradient descent"},
        {class: GradientDescent3D, name: "gradient descent (3D)"},
        {class: LavaSlime, name: "lava slime (shader)"},
        {class: LiquidContours, name: "liquid contours (shader)"},
        {class: Matrix, name: "matrix rain"},
        {class: MLinPL, name: "ml in pl"},
        //{class: ModelsShadersGallery, name: "models and shaders gallery (3D)", startAnimation: false},
        {class: Network, name: "network"},
        //{class: NeuralNetwork, name: "neural network"},
        {class: NoisyLines, name: "noisy lines"},
        {class: ParticlesAndAttractors, name: "particles and attractors"},
        {class: ParticlesVortex, name: "particles vortex"},
        {class: ParticlesWaves, name: "particles waves"},
        {class: PerlinNoise, name: "perlin noise (shader)", hidden: true},
        {class: PerlinNoiseGrid, name: "perlin noise grid"},
        {class: PerlinNoiseGridShader, name: "perlin noise grid (shader)"},
        {class: PerlinNoiseParticles, name: "perlin noise particles"},
        {class: Pong, name: "pong"},
        {class: RockPaperScissorsAutomata, name: "rock-paper-scissors automata"},
        {class: SandAutomata, name: "sand automata"},
        {class: Quadtree, name: "quadtree", startAnimation: false}, // Disabled as a start animation since it resources heavy
        {class: RecursiveSquares, name: "recursive squares"},
        {class: SineWaves, name: "sine waves"},
        {class: ShortestPathGrid, name: "shortest path on grid"},
        {class: ShortestPathMap, name: "shortest path on real maps"},
        {class: Sorting, name: "sorting"},
        {class: SpinningShapes, name: "spinning shapes"},
        {class: Spirograph, name: "spirograph"},
        //{class: SpringyCubes, name: "springy cubes"},
        {class: Vectors, name: "vectors", hidden: true},  // Hidden cause it's not that interesting
        {class: TestShader, name: "test shader", hidden: true},
        {class: TestThreejs, name: "test Three.js", hidden: true},
        //{class: TreeVisualization, name: "tree visualization", hidden: true},  // Hidden cause it's not that interesting
    ];

    // Define functions related to the animation loop and control
    // ---------------------------------------------------------------------------------------------------------------------

    function resetStats() {
        frames = 0;
        avgDrawTimeMs = null;
        avgElapsedTimeMs = null;
        if (elemBgStats) elemBgStats.innerHTML = "";
    }

    function updateAnimation(newAnimationId, newAnimationSettings = null) {
        cancelScheduledResize();

        if (gpuDrawTimer) gpuDrawTimer.clear();
        resetStats();
        animationId = newAnimationId;

        // Create a new canvas
        let newCanvas = canvas.cloneNode(false);
        newCanvas.style.touchAction = "";
        newCanvas.style.cursor = "";
        canvas.parentNode.replaceChild(newCanvas, canvas);
        canvas = newCanvas;
        if(registerMouseEvents) registerMouseEvents(canvas);

        // Create a new animation
        animation = new animations[animationId].class(canvas, colors, colorsAlt, bgColor);
        if(newAnimationSettings) animation.setSettings(newAnimationSettings);
        if (elemBgStats) {
            const gl = animation.renderer ? animation.renderer.getContext() : animation.ctx;
            gpuDrawTimer = createGpuDrawTimer(gl);
            if (gl && gl.getExtension) {
                canvas.addEventListener("webglcontextrestored", function (event) {
                    if (event.currentTarget !== canvas) return;
                    gpuDrawTimer = createGpuDrawTimer(gl);
                    resetStats();
                });
            }
        }
        then = performance.now();
        trueThen = then;
        animation.resize();
        if(updateUI) updateUI();
    }

    function cancelScheduledResize() {
        if(resizeTimeout !== null) {
            clearTimeout(resizeTimeout);
            resizeTimeout = null;
        }
        resizePending = false;
    }

    function scheduleAnimationResize() {
        cancelScheduledResize();
        resizePending = true;
        resizeTimeout = setTimeout(function () {
            resizeTimeout = null;
            animation.resize();
            resizePending = false;
            then = performance.now();
            trueThen = then;
        }, resizeEndDelayMs);
    }

    function getAvailableCanvasSize() {
        return {
            width: Math.max(1, container.parentElement.offsetWidth - canvas.offsetLeft),
            height: Math.max(1, container.parentElement.offsetHeight - canvas.offsetTop)
        };
    }

    function updateCanvasDisplaySize(newWidth, newHeight) {
        canvas.style.width = newWidth + "px";
        canvas.style.height = newHeight + "px";
    }

    function updateFixedCanvasDisplaySize(availableWidth, availableHeight) {
        const scale = Math.min(1, availableWidth / fixedWidth, availableHeight / fixedHeight),
              displayWidth = Math.max(1, Math.round(fixedWidth * scale)),
              displayHeight = Math.max(1, Math.round(fixedHeight * scale));
        updateCanvasDisplaySize(displayWidth, displayHeight);
    }

    function updateCanvasSize(newWidth, newHeight) {
        if(canvas.width === newWidth && canvas.height === newHeight) return false;

        canvas.width = newWidth;
        canvas.height = newHeight;
        if(animation) animation.clear();
        scheduleAnimationResize();
        return true;
    }

    function updateAnimationResolution(sizeStr) {
        resolution = sizeStr;
        if(sizeStr !== "fit") {
            fixedWidth = parseInt(resolution.split("x")[0]);
            fixedHeight = parseInt(resolution.split("x")[1]);
            canvas.classList.add("fixed-size");
        }
        else canvas.classList.remove("fixed-size");
    }

    function updateAnimationFps(fpsStr) {
        fps = parseInt(fpsStr);
        framesIntervalMs = 1000 / fps;
    }

    function checkResize() {
        let resized = false;
        const availableSize = getAvailableCanvasSize();

        // Detect the change of container's size for smooth resizing
        if(resolution === "fit"){
            width = availableSize.width;
            height = availableSize.height;
            updateCanvasDisplaySize(width, height);
            resized = updateCanvasSize(width, height);
        } else {
            updateFixedCanvasDisplaySize(availableSize.width, availableSize.height);
            resized = updateCanvasSize(fixedWidth, fixedHeight);
        }

        lastWidth = canvas.width;
        lastHeight = canvas.height;
        return resized;
    }

    function updateStats(timeElapsedMs, drawTimeMs) {
        ++frames;
        avgElapsedTimeMs = avgElapsedTimeMs === null ? timeElapsedMs :
            avgElapsedTimeMs + (timeElapsedMs - avgElapsedTimeMs) / sampleSize;
        if (drawTimeMs !== null) {
            avgDrawTimeMs = avgDrawTimeMs === null ? drawTimeMs :
                avgDrawTimeMs + (drawTimeMs - avgDrawTimeMs) / sampleSize;
        }

        if (frames % fps === 0) {
            const drawTimeType = gpuDrawTimer ? "GPU" : "CPU";
            const drawTime = avgDrawTimeMs === null ? "measuring…" : `${avgDrawTimeMs.toFixed(2)} ms`;
            elemBgStats.innerHTML = `<i class="fa-solid fa-display"></i> canvas resolution: ${canvas.width} x ${canvas.height}</br>
                                     <i class="fa-solid fa-crosshairs"></i><i class="fa-solid fa-hourglass-half"></i> target frames interval: ${Math.round(framesIntervalMs)} ms</br>
                                     <i class="fa-solid fa-crosshairs"></i><i class="fa-solid fa-film"></i> target fps: ${fps}</br>
                                     <i class="fa-solid fa-hourglass-half"></i> avg. frames interval: ${Math.round(avgElapsedTimeMs)} ms</br>
                                     <i class="fa-solid fa-film"></i> avg. fps: ${Math.round(1000 / avgElapsedTimeMs)}</br>
                                     <i class="fa-solid fa-stopwatch"></i> avg. ${drawTimeType} draw time: ${drawTime}`;
        }
    }

    function render() {
        if(paused) return;

        const now = performance.now();
        let timeElapsedMs = now - then; // Get the time since the last frame in ms
        
        // Stop animation when tab is not visible to save resources
        if(document.hidden){
            trueThen = now;
            then = now;
            timeElapsedMs = 0;
        }

        // Limit framerate
        if (timeElapsedMs >= framesIntervalMs) {
            // Get ready for the next frame by setting then=now,
            // also, adjust for the screen refresh rate
            then = now - (timeElapsedMs % framesIntervalMs);
            
            // Check if resize is needed
            const resized = checkResize();

            // Update the current animation and redraw the frame
            if(!resized && !resizePending) {
                animation.update(timeElapsedMs);

                if (!elemBgStats) animation.draw();
                else {
                    let drawTimeMs;
                    if (gpuDrawTimer) drawTimeMs = gpuDrawTimer.measure(() => animation.draw());
                    else {
                        const drawStart = performance.now();
                        animation.draw();
                        drawTimeMs = performance.now() - drawStart;
                    }
                    updateStats(now - trueThen, drawTimeMs);
                }
                trueThen = now;
            }
        }

        requestAnimationFrame(render);
    }


    // Initialize the animation
    let animations = allAnimations,
        visibleAnimationIds = animations
            .map((animation, id) => animation.hidden ? null : id)
            .filter((id) => id !== null);
    let animationId = Utils.randomChoice(visibleAnimationIds);
    while(animations[animationId].startAnimation === false) animationId = Utils.randomChoice(visibleAnimationIds);

    // Get the animation from url search params
    const urlParams = new URLSearchParams(window.location.search);
    if(urlParams.has("animation")){
        const animationParam = urlParams.get("animation").replaceAll("-", " ").replaceAll("_", " ");
        for(let i = 0; i < animations.length; ++i) {
            if(animationParam === animations[i].name) {
                animationId = i;
                break;
            }
        }
    }
    if(urlParams.has("resolution")) updateAnimationResolution(urlParams.get("resolution"));
    if(urlParams.has("fps")) updateAnimationFps(urlParams.get("fps"));
    if(urlParams.has("bgColor")) bgColor = urlParams.get("bgColor");

    let animation = null,
        order = visibleAnimationIds.slice();

    Utils.randomShuffle(order);
    for(let i = 0; i < order.length; ++i){
        animations[order[i]].prev = order[(i + order.length - 1) % order.length];
        animations[order[i]].next = order[(i + 1) % order.length];
    }
    for(let i = 0; i < animations.length; ++i){
        if(animations[i].hidden) {
            animations[i].prev = order[order.length - 1];
            animations[i].next = order[0];
        }
    }

    updateAnimation(animationId, urlParams);
    render();


    // Support for mouse click
    // ---------------------------------------------------------------------------------------------------------------------

    function getRelativeCursorPosition(elem, e) {
        if(e.touches) e = e.touches[0] || e.changedTouches[0];
        const rect = elem.getBoundingClientRect(),
              x = (e.clientX - rect.left) / (rect.right - rect.left) * elem.width,
              y = (e.clientY - rect.top) / (rect.bottom - rect.top) * elem.height;
        return {x: x, y: y};
    }

    function registerMouseEvents(canvas){
        const eventMapping = {
            "click": "click",
            "mousedown": "down",
            "touchstart": "down",
            "mousemove": "move",
            "touchmove": "move",
            "mouseup": "up",
            "touchend": "up",
        };

        Object.keys(eventMapping).forEach(function(eventName){
            canvas.addEventListener(eventName, function (e) {
                animation.mouseAction(getRelativeCursorPosition(canvas, e), eventMapping[eventName]);
            })
        });
    }

    // Control functions
    // ---------------------------------------------------------------------------------------------------------------------

    function play(){
        elemBgPlayPause.innerHTML = "<i class=\"fas fa-pause\"></i> pause";
        paused = false;
        then = performance.now();
        trueThen = then;
        render();
    }

    function pause(){
        elemBgPlayPause.innerHTML = "<i class=\"fas fa-play\"></i> play";
        paused = true;
    }

    if(elemBgShow) {
        function hideBackground(){
            content.classList.remove("fade-out");
            content.classList.add("fade-in");
            canvas.classList.remove("show-from-25");
            canvas.classList.add("fade-to-25");
            elemBgShow.innerHTML = "<i class=\"fas fa-eye\"></i> show";
        }

        function showBackground(){
            content.classList.remove("fade-in");
            content.classList.add("fade-out");
            canvas.classList.remove("faded-25");
            canvas.classList.remove("fade-to-25");
            canvas.classList.add("show-from-25");
            elemBgShow.innerHTML = "<i class=\"fas fa-eye-slash\"></i> hidden";
        }

        elemBgShow.addEventListener("click", function () {
            if (content.classList.contains("fade-out")) hideBackground();
            else showBackground();
        });
    }

    if(elemBgPrev) {
        elemBgPrev.addEventListener("click", function () {
            updateAnimation(animations[animationId].prev);
            play();
        });
    }

    if(elemBgNext) {
        elemBgNext.addEventListener("click", function () {
            updateAnimation(animations[animationId].next);
            play();
        });
    }

    if(elemBgReset) {
        elemBgReset.addEventListener("click", function () {
            updateAnimation(animationId);
            play();
        });
    }

    if(elemBgRestart) {
        elemBgRestart.addEventListener("click", function () {
            animation.restart();
            play();
        });
    }

    if(elemBgPlayPause) {
        elemBgPlayPause.addEventListener("click", function () {
            if (paused === false) pause()
            else play();
        });
    }

    // Animation selection option
    if(elemBgAnimationSelect) {
        elemBgAnimationSelect.addEventListener("input", function (e) {
            updateAnimation(parseInt(e.target.value));
        });
    }

    if(elemBgGetSettingsURL) {
        elemBgGetSettingsURL.addEventListener("click", function (){
            // Create URL with animation params
            let url = window.location.href.split("?")[0];
            url += `?animation=${animations[animationId].name.replaceAll(" ", "-")}`
            if(resolution !== "fit") url += `&resolution=${resolution}`;
            if(fps !== 30) url += `&fps=${fps}`;
            if(bgColor !== "#FFFFFF") url += `&bgColor=${bgColor}`;
            url += `&${animation.getURLParams()}`;

            // Copy to clipboard
            navigator.clipboard.writeText(url);
            
            // Alert about the copied URL
            alert("URL copied to clipboard!");
        });
    }

    function buildOptionList(options, selected){
        let optionsList = "",
            selectedFound = false;
        for(let opt of options) {
            optionsList += "<option ";
            if (opt === selected) {
                optionsList += "selected ";
                selectedFound = true;
            }
            optionsList += `value="${opt}">${opt}</option>`;
        }
        if(!selectedFound) optionsList += `<option selected value="${selected}">custom (${selected})</option>`;
        return optionsList;
    }

    // Animation canvas size options
    if(elemBgAnimationResolution) {
        const animationSizes = ["fit", "512x512", "800x600", "1024x768", "1024x1024", "1280x720","1600x1200", "1920x1080", "2048x2048"];
        elemBgAnimationResolution.innerHTML = buildOptionList(animationSizes, resolution);
        elemBgAnimationResolution.addEventListener("input", function (e) {
            updateAnimationResolution(e.target.value)
        });
    }

    // Animation FPS option
    if(elemBgAnimationFps) {
        const fpsOptions = [5, 15, 30, 60];
        elemBgAnimationFps.innerHTML = buildOptionList(fpsOptions, fps);
        elemBgAnimationFps.addEventListener("input", function (e) {
            updateAnimationFps(e.target.value);
        });
    }

    // Background color
    if(elemBgColor) {
        elemBgColor.innerHTML = '<option value="#FFFFFF" selected>white</option><option value="#000000">black</option>';
        elemBgColor.addEventListener("input", function (e) {
            bgColor = e.target.value;
            animation.updateColors(colors, colorsAlt, bgColor);
        });
    }

    if(elemBgSettings && elemBgSettingsControls && elemBgSettingsClose) {
        function closeSettings(){
            elemBgSettingsControls.classList.remove("fade-in");
            elemBgSettingsControls.classList.add("fade-out");
        }

        function showSettings(){
            elemBgSettingsControls.classList.remove("fade-out");
            elemBgSettingsControls.classList.add("fade-in");
            elemBgSettingsControls.style.display = "inline-flex";
            setMaxHeight();
        }

        function setMaxHeight(){
            const top = parseInt(elemBgSettingsControls.style.top) || 0,
                  maxHeight = Math.max(0, elemBgSettingsControls.parentNode.offsetHeight - top),
                  fixedControlsHeight = (elemBgSettingsControlsTitlebar ? elemBgSettingsControlsTitlebar.offsetHeight : 0) +
                      (elemBgSettingsControlsGlobalList ? elemBgSettingsControlsGlobalList.offsetHeight : 0);

            elemBgSettingsControls.style.maxHeight = maxHeight + 'px';
            if(elemBgSettingsControlsContent)
                elemBgSettingsControlsContent.style.maxHeight = Math.max(0, maxHeight - fixedControlsHeight) + 'px';
        }

        function checkIfFits(){
            if(elemBgSettingsControls.parentNode.offsetWidth < 376)
                elemBgSettingsControls.style.left = '0px';
        }

        checkIfFits();
        setMaxHeight();
        addEventListener("resize", function () {
            checkIfFits();
            setMaxHeight();
        });
        
        // Show/hidden the background settings panel
        elemBgSettings.addEventListener("click", function () {
            if (elemBgSettingsControls.classList.contains("fade-out") || 
                elemBgSettingsControls.style.display === "none") showSettings();
            else closeSettings();
        });

        elemBgSettingsClose.addEventListener("click", function () {
            closeSettings();
        });

        // Events for dragging the background settings panel
        ["mousedown", "touchstart"].forEach(function(eventName){
            elemBgSettingsControls.addEventListener(eventName, function (e) {
                if(elemBgSettingsClose.contains(e.target)) return;
                if(e.target !== e.currentTarget &&
                    (!elemBgSettingsControlsTitlebar || !elemBgSettingsControlsTitlebar.contains(e.target))) return;

                if(e.cancelable) e.preventDefault();
                const pointer = e.touches ? e.touches[0] : e,
                      left = parseInt(elemBgSettingsControls.style.left) || 0,
                      top = parseInt(elemBgSettingsControls.style.top) || 0;

                elemBgSettingsControls.classList.add('moving');
                elemBgSettingsControls.clickAnchorX = pointer.clientX - left;
                elemBgSettingsControls.clickAnchorY = pointer.clientY - top;
            })
        });

        ["mousemove", "touchmove"].forEach(function(eventName){
            addEventListener(eventName, function (e) {
                if(elemBgSettingsControls.classList.contains('moving')){
                    if(e.touches) e = e.touches[0] || e.changedTouches[0];
                    let leftPos = e.clientX - elemBgSettingsControls.clickAnchorX,
                        topPos = e.clientY - elemBgSettingsControls.clickAnchorY;

                    if(leftPos < 0) leftPos = 0;
                    if(topPos < 0) topPos = 0;

                    elemBgSettingsControls.style.left = leftPos + 'px';
                    elemBgSettingsControls.style.top = topPos + 'px';
                    setMaxHeight();
                }
            })
        });

        ["mouseup", "touchend"].forEach(function(eventName){
            addEventListener(eventName, function (e) {
                elemBgSettingsControls.classList.remove('moving');
            })
        });
    }

    function processDescription(description){
        // Replace string format
        const urlReplaceStrFormat = (prevContent, hrefContent, linkContent, followingContent) => 
            `${prevContent}<span class="nowrap">[<a href="${hrefContent}" target="_blank">${linkContent}</a>]</span>${followingContent}`;
        
        // Wrap urls into <a> tags
        const regexpToReplace = [
            // Wikipedia urls in the Markdown format ( [text](url) )
            {
                replaceStr: urlReplaceStrFormat('\$1', '\$3', '<i class="fa fa-wikipedia-w"></i> \$2', '\$4'), 
                regexp: /(.*)\[(.*)\]\((https?:\/\/(?:www\.)?en\.wikipedia\.org\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*))\)(.*)/g
            },
            // YouTube urls
            {
                replaceStr: urlReplaceStrFormat('\$1', '\$3', '<i class="fa fa-youtube"></i> \$2', '\$4'),
                regexp: /(.*)\[(.*)\]\((https?:\/\/(?:www\.)?youtube\.com\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*))\)(.*)/g
            },
            // GitHub urls
            {
                replaceStr: urlReplaceStrFormat('\$1', '\$3', '<i class="fa fa-github"></i> \$2', '\$4'), 
                regexp: /(.*)\[(.*)\]\((https?:\/\/(?:www\.)?github\.com\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*))\)(.*)/g
            },
            // Internal urls
            {
                replaceStr: urlReplaceStrFormat('\$1', '\$3', '\$2', '\$4'), 
                regexp: /(.*)\[(.*)\]\((https?:\/\/(?:www\.)?mwydmuch\.pl\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*))\)(.*)/g
            },
            // Other Markdown urls
            {
                replaceStr: urlReplaceStrFormat('\$1', '\$3', '<i class="fas fa-link"></i> \$2', '\$4'),
                regexp: /(.*)\[(.*)\]\((https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*))\)(.*)/g
            },
            // Lose urls
            {
                replaceStr: urlReplaceStrFormat('\$1', '\$2', '<i class="fas fa-link"></i> \$2', '\$3'),
                regexp: /(.*)[^"](https?:\/\/(?:www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b(?:[-a-zA-Z0-9()@:%_\+.~#?&\/=]*))[^"](.*)/g
            },
        ]

        for(let r of regexpToReplace){
            description = description.replaceAll(r.regexp, r.replaceStr);
        }

        // Replace ^- with </br>-
        description = description.replaceAll("\n- ", "</br>- ");

        // Replace new lines \n with </br>
        description = description.trim().replaceAll("\n\n", "</p><p>");
        description = '<p>' + description + '</p>';

        return description;
    }

    function getPropId(propName){
        return propName.split(/(?=[A-Z])/).join(' ').toLowerCase().replaceAll(/\.|\]|s\[/g, '-');
    }

    function updateUI(){
        // Update basic controls
        if(elemBgName) elemBgName.innerHTML = animation.getName();
        if(elemBgCode) elemBgCode.href = animation.getCodeUrl();
        if(elemBgDesc) elemBgDesc.innerHTML = processDescription(animation.getDescription());

        // Update list of animations
        let animationSelectOptions = "";
        for(let id of visibleAnimationIds){
            const name = animations[id].name;
            if(animationId === id)
                animationSelectOptions += `<option selected value="${id}">${name}</option>`
            else animationSelectOptions += `<option value="${id}">${name}</option>`
        }
        if(animations[animationId].hidden) {
            animationSelectOptions += `<option selected value="${animationId}">${animations[animationId].name}</option>`
        }
        elemBgAnimationSelect.innerHTML = animationSelectOptions;

        // Update list of animations options
        const settings = animation.getSettings();
        let elemBgSettingsList = document.getElementById("background-settings-controls-list");
        if(elemBgSettingsControls && elemBgSettingsList) {
            elemBgSettingsList.innerHTML = "";

            if(settings.length === 0)
                elemBgSettingsList.innerHTML = "There are no settings (yet) for this animation";

            // Create settings controls
            settings.forEach(function(setting, index) {
                if (setting.type === "separator"){
                    elemBgSettingsList.innerHTML += '<div class="setting-separator"></div>';
                    return;
                }

                //const value = animation[setting.prop], 
                // This is hack to make accessing arraies easier.
                const value = eval(`animation.${setting.prop}`),
                      elemId = getPropId(setting.prop) + "-controls";
                
                let name = ""; 
                if (setting.icon) name += setting.icon + " ";
                if (setting.name) name += setting.name;
                else name += getPropId(setting.prop).replaceAll('-', ' ');

                let optionControls = `<div><span class="setting-name">${name}</span><span class="nowrap setting-value-control">`;

                if(["int", "float", "bool"].includes(setting.type)) {
                    // Set proper input parameters
                    let inputParams = `name="${setting.prop}" id="${elemId}" value="${value}"`;
                    if(["int", "float"].includes(setting.type)) {
                        if(setting.step) inputParams += ` step="${setting.step}"`;
                        else if(setting.type === "float") inputParams += ' step="0.01"';
                        else inputParams += ' step="1"';
                        inputParams += ` min="${setting["min"]}" max="${setting["max"]}"`;
                    }
                    if(setting.type === "bool" && value) inputParams += ' checked';
                    
                    // Add proper elements
                    if(setting.type === "bool") optionControls += `<label class="form-checkbox setting-input"><input type="checkbox" ${inputParams}><i class="form-icon"></i></label>`
                    else optionControls += `<input type="range" class="setting-input slider" ${inputParams}">`;
                    optionControls += `[<output class="setting-value">${value}</output>]`;
                }
                else if(setting.type === "select") {
                    optionControls += `<select class="form-select setting-select" name="${setting.prop}" id="${elemId}">`;
                    for(let v of setting['values']) {
                        if(v === value) optionControls += `<option selected value="${v}">${v}</option>`;
                        else optionControls += `<option value="${v}">${v}</option>`;
                    }
                    optionControls += "</select>";
                }
                else if(setting.type === "text") optionControls += `<span class="setting-text">${setting.value.replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</span>`;
                optionControls += "</span></div>";
                elemBgSettingsList.innerHTML += optionControls;
            });

            // Add events
            settings.forEach(function(setting, index) {
                if (["text", "separator"].includes(setting.type)) return;

                const elemId = getPropId(setting.prop) + "-controls";
                let elem = document.getElementById(elemId);
                if(elem) {
                    elem.addEventListener("input", function (e) {
                        if (e.target.type === "checkbox") {
                            if (e.target.parentNode.nextElementSibling !== null && 
                                e.target.parentNode.nextElementSibling.type === "output")
                                e.target.parentNode.nextElementSibling.value = e.target.checked;
                            //animation[setting.prop] = e.target.checked;
                            eval(`animation.${setting.prop} = e.target.checked;`);
                        } else {
                            if(e.target.nextElementSibling !== null && e.target.nextElementSibling.type === "output") e.target.nextElementSibling.value = e.target.value;
                            let value = e.target.value;
                            if (setting.type === "int") value = parseInt(value);
                            else if (setting.type === "float") value = parseFloat(value);
                            //animation[setting.prop] = value;
                            eval(`animation.${setting.prop} = value;`);
                        }
                        if (setting.toCall) animation[setting.toCall]();
                        elemBgName.innerHTML = animation.getName();
                        play();
                    });
                }
            });
        }
    }
} // if(canvas)
