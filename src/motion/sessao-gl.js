// WebGL puro: um triângulo de tela cheia e um fragment shader.
const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform sampler2D tF, tC, tD, tH, tS;
uniform vec2 uRes, uImg, uFocus;
uniform float uRot, uZoom, uReveal, uStencil, uT, uWipe, uRed, uLamp, uTime, uFade;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
float order(vec4 d) { return (d.r * 65280.0 + d.g * 255.0) / 65535.0; }
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 img = uRot > 0.5 ? uImg.yx : uImg;
  float s = max(uRes.x / img.x, uRes.y / img.y) * uZoom;
  vec2 D = img * s;
  vec2 q = (px - (uRes - D) * uFocus) / D;
  vec2 uv = uRot > 0.5 ? vec2(q.y, 1.0 - q.x) : q;
  vec3 bg = vec3(0.039, 0.035, 0.035);
  vec3 F = texture2D(tF, uv).rgb, C = texture2D(tC, uv).rgb;
  vec4 d = texture2D(tD, uv), h = texture2D(tH, uv);
  float st = texture2D(tS, uv).r;
  float o = order(d), m = d.b;
  float drawn = clamp((uT - o) / 0.006, 0.0, 1.0);
  vec3 col = mix(mix(F, C, m), F, drawn);
  float hd = clamp((uT - order(h)) / 0.03, 0.0, 1.0);
  col = mix(col, col * vec3(1.1, 0.83, 0.8), h.b * hd * uRed * 0.55);
  float along = (uv.x + 1.0 - uv.y) * 0.5;
  float sw = smoothstep(along - 0.06, along, uStencil * 1.1 - 0.05);
  col = mix(col, col * vec3(0.5, 0.42, 0.86), st * sw * (1.0 - drawn * m) * (1.0 - uWipe) * 0.62);
  col += vec3(1.0, 0.55, 0.45) * m * clamp(1.0 - (uT - o) / 0.004, 0.0, 1.0) * drawn * 0.35;
  col *= mix(vec3(1.0), vec3(1.05, 0.9, 0.87), uLamp);
  float edge = smoothstep(0.0, 0.2, q.x) * smoothstep(0.0, 0.08, 1.0 - q.x) * smoothstep(0.0, 0.1, q.y) * smoothstep(0.0, 0.1, 1.0 - q.y);
  col = mix(bg, col, edge);
  vec2 sc = px / uRes;
  col *= 1.0 - uFade * (smoothstep(0.55, 0.0, sc.x) * smoothstep(0.62, 0.1, sc.y) * 0.55 + smoothstep(0.72, 1.0, sc.y) * 0.45);
  float n = fbm(q * 3.2 + 7.0) * 0.75 + (1.0 - along) * 0.25;
  float r = uReveal * 1.2;
  float a = smoothstep(n, n + 0.035, r);
  float fr = smoothstep(n - 0.09, n - 0.01, r) * (1.0 - a);
  col = mix(bg, col, a) + vec3(0.88, 0.15, 0.11) * fr * 0.9;
  col += (hash(px + fract(uTime) * 91.0) - 0.5) * 0.06;
  gl_FragColor = vec4(col, 1.0);
}
`;

// BASE_URL: o site também roda em subpasta (GitHub Pages)
const B = import.meta.env.BASE_URL;
const MAPS = [
  ['tF', B + 'sessao/final.jpg', 'LINEAR'],
  ['tC', B + 'sessao/limpa.jpg', 'LINEAR'],
  ['tD', B + 'sessao/tinta.png', 'NEAREST'],
  ['tH', B + 'sessao/halo.png', 'NEAREST'],
  ['tS', B + 'sessao/risco.png', 'LINEAR'],
];

function compile(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  return sh;
}

export async function createSessaoGL(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('sem WebGL');

  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  ['uRes', 'uImg', 'uFocus', 'uRot', 'uZoom', 'uReveal', 'uStencil', 'uT', 'uWipe', 'uRed', 'uLamp', 'uTime', 'uFade']
    .forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));

  // Texturas de dados: sem conversão de cor, sem pré-multiplicação.
  const bitmaps = await Promise.all(
    MAPS.map(([, url]) =>
      fetch(url)
        .then((r) => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.blob(); })
        .then((b) => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })),
    ),
  );
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  MAPS.forEach(([name, , filter], i) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmaps[i]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl[filter]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl[filter]);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(prog, name), i);
  });
  const imgW = bitmaps[0].width;
  const imgH = bitmaps[0].height;
  gl.uniform2f(U.uImg, imgW, imgH);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    const retrato = h > w * 1.05;
    const iw = retrato ? imgH : imgW;
    const ih = retrato ? imgW : imgH;
    const cover = Math.max(w / iw, h / ih);
    const escala = retrato ? w / iw : (h * 1.04) / ih;
    gl.uniform1f(U.uZoom, escala / cover);
    gl.uniform1f(U.uRot, retrato ? 1 : 0);
    if (retrato) gl.uniform2f(U.uFocus, 0.5, 0.5);
    else gl.uniform2f(U.uFocus, 1.0, 0.42);
    gl.uniform1f(U.uFade, retrato ? 0 : 1);
  }

  function render(s, time) {
    gl.uniform1f(U.uReveal, s.reveal);
    gl.uniform1f(U.uStencil, s.stencil);
    gl.uniform1f(U.uT, s.t);
    gl.uniform1f(U.uWipe, s.wipe);
    gl.uniform1f(U.uRed, s.red);
    gl.uniform1f(U.uLamp, s.lamp);
    gl.uniform1f(U.uTime, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  resize();
  return { resize, render };
}
