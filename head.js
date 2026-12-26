/* Draws the character's head at any angle from pictures taken 3 degrees apart.
   With WebGL, each picture is bent as if it were wrapped on a head-sized egg
   that turns a little, so in-between angles look like real ones. Without it
   (or when index.html is opened straight from a folder) the nearest picture
   is shown as it is. */
window.makeHead = (canvas, { FW, FH, TURN, TILT, COLS, ROWS }) => {
  const GRID = [5, 4], EYES = [0.15217, 0.21035, 0.69565, 0.43822];        // eye patch, as shares of a head picture
  const EX = Math.round(EYES[0] * FW), EY = Math.round(EYES[1] * FH), EW = Math.round(EYES[2] * FW), EH = Math.round(EYES[3] * FH);
  const stepX = 2 * TURN / (COLS - 1), stepY = (TILT[1] - TILT[0]) / (ROWS - 1);
  const rows = [], wink = [];
  let gl, ink, use, last = "";
  canvas.width = FW; canvas.height = FH;

  /* The same numbers as the Blender scene: how the head bends at the neck, and the camera */
  const turn = (yaw, pitch) => {
    const [y, p, r] = [yaw, pitch, yaw * 0.1].map(a => a * Math.PI / 180), c = Math.cos, s = Math.sin;
    const mul = (a, b) => a.map(l => [0, 1, 2].map(j => l[0] * b[0][j] + l[1] * b[1][j] + l[2] * b[2][j]));
    return mul([[c(y), -s(y), 0], [s(y), c(y), 0], [0, 0, 1]], mul([[1, 0, 0], [0, c(p), s(p)], [0, -s(p), c(p)]], [[c(r), 0, s(r)], [0, 1, 0], [-s(r), 0, c(r)]]));
  };
  const between = (a, b) => [0, 1, 2].flatMap(j => [0, 1, 2].map(i => a[i][0] * b[j][0] + a[i][1] * b[j][1] + a[i][2] * b[j][2]));   // from pose b to pose a, by columns

  const VERTEX = "attribute vec2 p; varying vec2 at; void main(){ at = vec2(p.x + 1., 1. - p.y) / 2.; gl_Position = vec4(p, 0., 1.); }";
  const FRAGMENT = `precision highp float;
    varying vec2 at;
    uniform sampler2D face0, face1, lids0, lids1;
    uniform mat3 toPose[4]; uniform vec3 middle; uniform vec4 share, eyes; uniform vec2 cols, lidGrid, size; uniform float shut;
    const vec3 PIVOT = vec3(0., .2, -.85);
    vec2 bend(mat3 m){
      vec2 s = vec2((at.x * .92 + .04 - .5) * 4.9, 1.5 - at.y * .5705 * 6.1);
      vec2 q = vec2((s.x - middle.x) / 1.287, (s.y - middle.z) / 1.411);
      float low = 1. - smoothstep(middle.z - 1.1, middle.z - .6, s.y);
      float front = middle.y - .984 * sqrt(max(1. - dot(q, q), 0.));
      float y = mix(front, max(front, -.087), low), f = (17. + y) / 17.;
      vec3 p = vec3(s.x * f, y, -.55 + (s.y + .55) * f), d = p - PIVOT;
      p += smoothstep(-2., -.75, p.z) * (m * d - d);
      f = 17. / (17. + p.y);
      return vec2((p.x * f / 4.9 + .46) / .92, (1.5 + .55 - (p.z + .55) * f) / 6.1 / .5705);
    }
    vec4 take(sampler2D face, sampler2D lids, float col, vec2 uv){
      uv = clamp(uv, .5 / size, 1. - .5 / size);
      vec2 e = (uv - eyes.xy) / eyes.zw;
      if (shut > .5 && e.x > 0. && e.y > 0. && e.x < 1. && e.y < 1.) {
        vec2 px = .5 / (eyes.zw * size);
        return texture2D(lids, (vec2(lidGrid.x > 1. ? col : 0., lidGrid.y > 1. ? shut - 1. : 0.) + clamp(e, px, 1. - px)) / lidGrid);
      }
      return texture2D(face, (vec2(mod(col, 5.), floor(col / 5.)) + uv) / vec2(5., 4.));
    }
    void main(){
      vec4 c = vec4(0.);
      if (share.x > 0.) c += share.x * take(face0, lids0, cols.x, bend(toPose[0]));
      if (share.y > 0.) c += share.y * take(face0, lids0, cols.y, bend(toPose[1]));
      if (share.z > 0.) c += share.z * take(face1, lids1, cols.x, bend(toPose[2]));
      if (share.w > 0.) c += share.w * take(face1, lids1, cols.y, bend(toPose[3]));
      gl_FragColor = c;
    }`;

  function setUp() {
    gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false });
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < FW * GRID[0] || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision) return false;
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]].forEach(([type, code]) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    use = name => gl.getUniformLocation(program, name);
    use = Object.fromEntries(["face0", "face1", "lids0", "lids1", "toPose", "middle", "share", "eyes", "cols", "lidGrid", "size", "shut"].map(n => [n, use(n)]));
    ["face0", "face1", "lids0", "lids1"].forEach((n, i) => gl.uniform1i(use[n], i));
    gl.uniform4f(use.eyes, EX / FW, EY / FH, EW / FW, EH / FH);
    gl.uniform2f(use.size, FW, FH);
    return true;
  }
  /* Plain drawing: a canvas can't change its mind, so it is swapped for a fresh one */
  function plain() {
    gl = null; last = "";
    const fresh = canvas.cloneNode();
    canvas.replaceWith(fresh); canvas = fresh;
    ink = canvas.getContext("2d");
  }
  function upload(img) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    return t;
  }
  const keep = img => {
    const k = { img };
    if (gl) try { k.tex = upload(img); } catch { plain(); }                 // browsers refuse this for pages opened from a folder
    return k;
  };
  if (!setUp()) plain();
  canvas.addEventListener("webglcontextlost", plain);
  canvas.style.background = "url(assets/me/hello.webp) 0 0/100% 100%";      // shown until the first pose is drawn

  function paint(yaw, tilt, shut, winking) {
    const x = Math.min(COLS - 1, Math.max(0, (yaw + TURN) / stepX)), y = Math.min(ROWS - 1, Math.max(0, (tilt - TILT[0]) / stepY));
    const key = [x.toFixed(3), y.toFixed(3), shut, winking].join();
    if (key === last) return;
    let c0 = Math.min(COLS - 2, Math.floor(x)), r0 = Math.min(ROWS - 2, Math.floor(y)), fx = x - c0, fy = y - r0;
    if (!rows[r0]) fy = 1;
    if (!rows[r0 + 1]) fy = 0;
    const a = rows[r0] || rows[r0 + 1], b = rows[r0 + 1] || a;
    if (!a) return;
    if (!last) canvas.style.background = "none";
    last = key;
    if (!gl) return paintPlain(Math.round(x), fy > 0.5 ? b : a, shut, winking);

    const here = turn(yaw, tilt), angle = (c, r) => turn(c * stepX - TURN, r * stepY + TILT[0]);
    const lids = winking && wink[shut - 1];
    [a.face, b.face, lids || a.lids, lids || b.lids].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, k.tex); });
    gl.uniformMatrix3fv(use.toPose, false, [[c0, r0], [c0 + 1, r0], [c0, r0 + 1], [c0 + 1, r0 + 1]].flatMap(([c, r]) => between(angle(c, r), here)));
    gl.uniform3f(use.middle, here[0][1] * -0.2 + here[0][2] * 0.85, 0.2 + here[1][1] * -0.2 + here[1][2] * 0.85, -0.85 + here[2][1] * -0.2 + here[2][2] * 0.85);
    gl.uniform4f(use.share, (1 - fx) * (1 - fy), fx * (1 - fy), (1 - fx) * fy, fx * fy);
    gl.uniform2f(use.cols, c0, c0 + 1);
    lids ? gl.uniform2f(use.lidGrid, 1, 1) : gl.uniform2f(use.lidGrid, COLS, 2);
    gl.uniform1f(use.shut, shut);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function paintPlain(col, row, shut, winking) {
    ink.clearRect(0, 0, FW, FH);
    ink.drawImage(row.face.img, col % 5 * FW, Math.floor(col / 5) * FH, FW, FH, 0, 0, FW, FH);
    if (!shut) return;
    ink.clearRect(EX, EY, EW, EH);
    winking ? ink.drawImage(wink[shut - 1].img, EX, EY) : ink.drawImage(row.lids.img, col * EW, (shut - 1) * EH, EW, EH, EX, EY, EW, EH);
  }
  return {
    paint,
    addRow: (r, face, lids) => { rows[r] = { face: keep(face), lids: keep(lids) }; },
    addWink: (n, img) => { wink[n] = keep(img); },
    /* how far down and up the head can look with the pictures that have arrived */
    range: () => { let a = 4, b = 4; while (rows[a - 1]) a--; while (rows[b + 1]) b++; return [TILT[0] + a * stepY, TILT[0] + b * stepY]; }
  };
};
