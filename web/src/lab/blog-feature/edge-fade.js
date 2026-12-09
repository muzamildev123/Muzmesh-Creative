const vertexSource = `
  attribute vec2 position;
  varying vec2 uv;

  void main() {
    uv = position * 0.5 + 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;

// Bright edges measured on the shared fluted-estimate.webp texture.
const glassRibs = [
  0.0392, 0.0865, 0.1266, 0.1658, 0.2050, 0.2424, 0.2799, 0.3191, 0.3583,
  0.3975, 0.4358, 0.4742, 0.5125, 0.5508, 0.5704, 0.5891, 0.6078, 0.6239,
  0.6417, 0.6684, 0.6872, 0.7068, 0.7460, 0.7843, 0.8217, 0.8601, 0.8980,
  0.9358, 0.9742,
];

function ribPair(x) {
  const last = glassRibs.length - 1;
  const next = glassRibs.findIndex((rib) => rib > x);
  const index = next < 0 ? last : Math.max(1, next);
  const left = glassRibs[index - 1];
  const right = glassRibs[index];
  const transfer = Math.max(0, Math.min(1, (x - left) / (right - left)));
  return [left, right, transfer];
}

const fragmentSource = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform sampler2D cover;
  uniform sampler2D glass;
  uniform vec2 crop;
  uniform vec2 glassCrop;
  uniform float showPhoto;
  uniform bool glassCatch;
  uniform sampler2D highlights;
  uniform float pointerY;
  uniform float hover;
  uniform vec3 ribs;
  varying vec2 uv;

  float luminance(vec3 rgb) {
    return dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  }

  float reflection(vec3 rgb) {
    return max(min(rgb.r - rgb.b, 1.6 * (rgb.r - rgb.g)) - 0.007, 0.0);
  }

  float copperRibs(float x) {
    return smoothstep(0.645, 0.664, x) * (1.0 - smoothstep(0.714, 0.735, x));
  }

  float lightOnRib(vec2 glassUV, float center, float yOffset) {
    float distance = glassUV.x - center;
    float width = 1.0 - smoothstep(0.004, 0.010, abs(distance));
    float y = glassUV.y + yOffset;
    float ends = smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.94, 1.0, y));
    // Reuse one streak from the original artwork, pinned to the selected groove.
    return reflection(texture2D(glass, vec2(0.6684 + distance, y)).rgb) * width * ends;
  }

  void main() {
    vec2 glassUV = (uv - 0.5) * glassCrop + 0.5;
    vec3 material = texture2D(glass, glassUV).rgb;
    // Isolate the existing copper ribs so moving the light leaves a neutral plate.
    float base = max(0.0, luminance(material) - 0.35 * reflection(material));
    if (showPhoto > 0.0) {
      float phase = glassUV.x * 157.0;
      vec2 refraction = vec2(sin(phase) * 0.008, cos(phase) * 0.035);
      float photo = luminance(texture2D(cover, (uv + refraction - 0.5) * crop + 0.5).rgb);
      if (glassCatch) {
        // One horizontal slice supplies the bevels without imprinting the
        // estimate artwork onto other posts. The photograph supplies the scene.
        float bevel = luminance(texture2D(glass, vec2(glassUV.x, 0.92)).rgb);
        base = bevel * 0.48 + photo * (0.21 + 0.16 * bevel);
      } else {
        base = base * 0.72 + photo * (0.07 + 0.18 * base);
      }
    }

    float idleEnds = smoothstep(0.0, 0.06, glassUV.y) * (1.0 - smoothstep(0.94, 1.0, glassUV.y));
    float idle = reflection(material) * copperRibs(glassUV.x) * idleEnds;
    float yOffset = (0.47 - pointerY) * glassCrop.y;
    float transfer = smoothstep(0.14, 0.86, ribs.z);
    float lit = mix(lightOnRib(glassUV, ribs.x, yOffset), lightOnRib(glassUV, ribs.y, yOffset), transfer);
    if (glassCatch) {
      lit = texture2D(highlights, vec2(glassUV.x, 0.5)).r
        * (0.55 + 0.45 * sin(glassUV.y * 3.14159));
    }
    vec3 signal = vec3(0.949, 0.345, 0.059);
    gl_FragColor = vec4(vec3(base) + signal * mix(idle, lit, hover), 1.0);
  }
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

function createTexture(gl, unit) {
  const texture = gl.createTexture();
  if (!texture) return null;
  gl.activeTexture(unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  return texture;
}

function cropFor(image, ratio) {
  const scale = ratio / (image.naturalWidth / image.naturalHeight);
  return [Math.min(scale, 1), Math.min(1 / scale, 1)];
}

function createRenderer(surface) {
  const gl = surface.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
  if (program && vertex && fragment) {
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
  }
  if (vertex) gl.deleteShader(vertex);
  if (fragment) gl.deleteShader(fragment);
  if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (program) gl.deleteProgram(program);
    return null;
  }

  const quad = gl.createBuffer();
  const coverTexture = createTexture(gl, gl.TEXTURE0);
  const glassTexture = createTexture(gl, gl.TEXTURE1);
  if (!quad || !coverTexture || !glassTexture) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.uniform1i(gl.getUniformLocation(program, 'cover'), 0);
  gl.uniform1i(gl.getUniformLocation(program, 'glass'), 1);
  const crop = gl.getUniformLocation(program, 'crop');
  const glassCrop = gl.getUniformLocation(program, 'glassCrop');
  const showPhoto = gl.getUniformLocation(program, 'showPhoto');
  const glassCatch = gl.getUniformLocation(program, 'glassCatch');
  const pointerY = gl.getUniformLocation(program, 'pointerY');
  const hover = gl.getUniformLocation(program, 'hover');
  const ribs = gl.getUniformLocation(program, 'ribs');
  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const sources = new Map();

  function upload(image, unit) {
    if (sources.get(unit) === image.currentSrc) return true;
    if (image.naturalWidth > maxTextureSize || image.naturalHeight > maxTextureSize) return false;
    gl.activeTexture(unit);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    if (gl.getError() !== gl.NO_ERROR) {
      sources.delete(unit);
      return false;
    }
    sources.set(unit, image.currentSrc);
    return true;
  }

  // Store a horizontal light profile. Each fixed bevel keeps its own exposure
  // while a pointer move changes the target exposure of its two nearest ribs.
  const strip = new Uint8Array(2048);
  const profiles = glassRibs.map(center => {
    const start = Math.ceil((center - 0.008) * strip.length);
    const end = Math.floor((center + 0.008) * strip.length);
    const values = Array.from({ length: end - start + 1 }, (_, i) => {
      const dx = (start + i + 0.5) / strip.length - center;
      return 255 * (0.68 * Math.exp(-Math.abs(dx) * 1260)
        + 0.22 * Math.exp(-Math.abs(dx - 0.0012) * 560));
    });
    return { center, start, values, exposure: 0 };
  });
  const lightTexture = createTexture(gl, gl.TEXTURE2);
  if (!lightTexture) return null;
  gl.uniform1i(gl.getUniformLocation(program, 'highlights'), 2);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, strip.length, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, strip);

  return (image, glass, canvas, cssWidth, cssHeight, position, catchMode, elapsed) => {
    const reference = !catchMode && canvas.hasAttribute('data-edge-reference');
    const scale = Math.min(window.devicePixelRatio || 1, 2, 1440 / Math.max(cssWidth, cssHeight));
    const width = Math.max(1, Math.round(cssWidth * scale));
    const height = Math.max(1, Math.round(cssHeight * scale));
    if (gl.isContextLost()) return false;

    if (!upload(glass, gl.TEXTURE1) || !upload(reference ? glass : image, gl.TEXTURE0)) return false;

    if (surface.width !== width) surface.width = width;
    if (surface.height !== height) surface.height = height;
    const glassFit = cropFor(glass, width / height);
    gl.viewport(0, 0, width, height);
    gl.uniform2fv(crop, cropFor(image, width / height));
    gl.uniform2fv(glassCrop, glassFit);
    gl.uniform1f(showPhoto, reference ? 0 : 1);
    gl.uniform1i(glassCatch, catchMode ? 1 : 0);
    gl.uniform1f(pointerY, position.y);
    gl.uniform1f(hover, position.intensity);
    const pair = ribPair((position.x - 0.5) * glassFit[0] + 0.5);
    gl.uniform3fv(ribs, pair);
    if (catchMode) {
      const [left, right, share] = pair;
      const blend = 1 - Math.exp(-elapsed / 165);
      position.fading = false;
      for (const rib of profiles) {
        const goal = rib.center === left ? 1 - share : rib.center === right ? share : 0;
        rib.exposure += (goal - rib.exposure) * blend;
        if (!position.intensity || Math.abs(goal - rib.exposure) < 0.001) rib.exposure = goal;
        else position.fading = true;
        rib.values.forEach((value, i) => { strip[rib.start + i] = Math.round(value * rib.exposure); });
      }
      gl.activeTexture(gl.TEXTURE2);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, strip.length, 1, gl.LUMINANCE, gl.UNSIGNED_BYTE, strip);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    return true;
  };
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

for (const canvas of document.querySelectorAll('canvas[data-edge-fade]')) {
  const frame = canvas.closest('[data-lab="blog-feature"]');
  const cover = canvas.parentElement;
  const image = cover?.querySelector('img:not([data-edge-glass])');
  const glass = cover?.querySelector('img[data-edge-glass]');
  const hitArea = canvas.closest('[data-feature]');
  if (!frame || !cover || !image || !glass || !hitArea) continue;

  let render;
  const position = { x: 0.5, y: 0.5, intensity: 0 };
  const target = { ...position };
  let animation = 0;
  let previousFrame = 0;

  const motionAllowed = () => !reducedMotion.matches && frame.getAttribute('data-s-motion') !== 'off';

  function stopMotion() {
    cancelAnimationFrame(animation);
    animation = 0;
    previousFrame = 0;
    position.intensity = target.intensity = 0;
  }

  function update(elapsed = 0) {
    const { clientWidth: width, clientHeight: height } = cover;
    const mode = frame.getAttribute('data-s-image');
    if ((mode !== 'edge-fade' && mode !== 'glass-catch') || !width || !height ||
        !image.complete || !image.naturalWidth || !glass.complete || !glass.naturalWidth) {
      canvas.hidden = true;
      stopMotion();
      return;
    }

    if (!motionAllowed()) stopMotion();
    try {
      if (render === undefined) render = createRenderer(canvas);
      canvas.hidden = !render?.(image, glass, canvas, width, height, position, mode === 'glass-catch', Number.isFinite(elapsed) ? elapsed : 0);
    } catch {
      canvas.hidden = true;
    }
    if (canvas.hidden) stopMotion();
  }

  function animate(time) {
    animation = 0;
    const elapsed = previousFrame ? Math.min(time - previousFrame, 48) : 16;
    previousFrame = time;
    const blend = 1 - Math.exp(-elapsed / 80);

    for (const key of ['x', 'y', 'intensity']) {
      position[key] += (target[key] - position[key]) * blend;
    }

    if (frame.dataset.sImage === 'glass-catch') position.x = target.x;
    const settled = Math.max(
      Math.abs(target.x - position.x),
      Math.abs(target.y - position.y),
      Math.abs(target.intensity - position.intensity),
    ) < (frame.dataset.sImage === 'glass-catch' ? 0.00008 : 0.003);

    if (settled) {
      Object.assign(position, target);
    }
    update(elapsed);
    if ((!settled || (frame.dataset.sImage === 'glass-catch' && position.fading)) && !canvas.hidden && motionAllowed()) requestFrame();
    else previousFrame = 0;
  }

  function requestFrame() {
    if (!animation) animation = requestAnimationFrame(animate);
  }

  function follow(event) {
    if (!event.isPrimary || canvas.hidden || !motionAllowed()) return;
    const rect = cover.getBoundingClientRect();
    target.x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    target.y = 1 - Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    target.intensity = 1;
    if (!position.intensity) {
      position.x = target.x;
      position.y = target.y;
    }
    requestFrame();
  }

  function release() {
    if (!target.intensity) return;
    target.intensity = 0;
    requestFrame();
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    render = null;
    update();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    render = undefined;
    update();
  });
  const dial = new MutationObserver(update);
  dial.observe(frame, { attributes: true, attributeFilter: ['data-s-image', 'data-s-motion'] });
  const resize = new ResizeObserver(update);
  resize.observe(cover);
  reducedMotion.addEventListener('change', update);
  hitArea.addEventListener('pointerenter', follow);
  hitArea.addEventListener('pointermove', follow);
  hitArea.addEventListener('pointerleave', release);
  hitArea.addEventListener('pointercancel', release);
  hitArea.addEventListener('pointerup', (event) => {
    if (event.pointerType !== 'mouse') release();
  });
  image.addEventListener('load', update);
  image.addEventListener('error', update);
  glass.addEventListener('load', update);
  glass.addEventListener('error', update);
  update();
}
