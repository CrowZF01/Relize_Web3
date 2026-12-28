// Bumi kecil yang berputar pelan, dilihat dari bulan. Satu lingkaran yang dihitung per titik, jadi jauh lebih ringan dari globe utama.
const GAMBAR = `precision highp float;
uniform float ukuran, t; uniform sampler2D siang, awan, malam;
const vec3 SURYA = vec3(-0.80, 0.30, 0.52);
void main() {
  vec2 p = (gl_FragCoord.xy / ukuran * 2.0 - 1.0) * 1.22; float r = length(p), hl = 2.44 / ukuran;
  float udara = exp(-max(r - 1.0, 0.0) * 17.0) * smoothstep(1.21, 1.02, r) * smoothstep(-0.75, 0.75, dot(normalize(p + 0.0001), normalize(SURYA.xy)));
  vec4 o = vec4(vec3(0.30, 0.58, 1.0) * udara * 0.75, udara * 0.35);
  float bola = 1.0 - smoothstep(1.0 - hl, 1.0 + hl, r);
  if (bola > 0.0) {
    vec3 n = vec3(p, sqrt(max(0.0, 1.0 - r * r)));
    vec3 m = vec3(n.x, n.y * 0.93 - n.z * 0.37, n.y * 0.37 + n.z * 0.93); m.xy = mat2(0.92, 0.39, -0.39, 0.92) * m.xy;
    vec2 u = vec2(0.5 + atan(m.x, m.z) / 6.28318 + t * 0.0045 + 0.30, 0.5 - asin(clamp(m.y, -1.0, 1.0)) / 3.14159);
    float s = dot(n, SURYA), terang = smoothstep(-0.10, 0.30, s);
    vec3 c = pow(texture2D(siang, vec2(fract(u.x), u.y)).rgb, vec3(2.2));
    float a = smoothstep(0.12, 0.90, texture2D(awan, vec2(fract(u.x + t * 0.0012), u.y)).r);
    c = c * vec3(0.92, 1.0, 1.14) * max(s, 0.0) * 2.7; c = mix(c, vec3(max(s, 0.0) * 1.35 + 0.01), a * 0.92);
    c *= mix(vec3(1.0, 0.55, 0.32), vec3(1.0), smoothstep(0.0, 0.42, s)) * terang;
    float kota = texture2D(malam, vec2(fract(u.x), u.y)).r;
    c += vec3(1.0, 0.68, 0.34) * pow(kota, 1.5) * 1.4 * (1.0 - terang) * (1.0 - a * 0.7) + vec3(0.002, 0.004, 0.012);
    c += vec3(0.24, 0.52, 1.0) * pow(1.0 - n.z, 3.0) * smoothstep(-0.2, 0.5, s) * 0.85;
    c = pow((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), vec3(0.4545));
    o = mix(o, vec4(c, 1.0), bola);
  }
  gl_FragColor = o;
}`;

const ambil = async (alamat) => { const f = new Image(); f.src = alamat; await f.decode(); return f; };

export async function buatBumiKecil(canvas, { diam, signal }) {
  const a = window.innerWidth < 760 ? '-s' : '';       // foto yang sama dengan globe di atas, jadi biasanya sudah terunduh
  const foto = await Promise.all([`/bumi/day${a}.webp`, `/bumi/cloud${a}.webp`, `/bumi/night${a}.webp`].map(ambil));
  if (signal.aborted) return null;
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [jenis, isi] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, GAMBAR]]) {
    const s = gl.createShader(jenis);
    gl.shaderSource(s, isi);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const titik = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(titik);
  gl.vertexAttribPointer(titik, 2, gl.FLOAT, false, 0, 0);
  foto.forEach((f, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (gl.getError() === gl.NO_ERROR) gl.generateMipmap(gl.TEXTURE_2D);
    if (gl.getError() !== gl.NO_ERROR) {
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((x) => gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.uniform1i(gl.getUniformLocation(program, ['siang', 'awan', 'malam'][i]), i);
  });
  const sisi = Math.round(Math.min(640, canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)));
  canvas.width = canvas.height = sisi;
  gl.viewport(0, 0, sisi, sisi);
  gl.uniform1f(gl.getUniformLocation(program, 'ukuran'), sisi);
  const waktu = gl.getUniformLocation(program, 't');
  const gambar = (ms) => { gl.uniform1f(waktu, ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  let [nomor, terakhir] = [0, 0];
  const jalan = (ms) => { nomor = requestAnimationFrame(jalan); if (ms - terakhir >= 30) { terakhir = ms; gambar(ms); } };
  const pengamat = new IntersectionObserver(([x]) => { cancelAnimationFrame(nomor); if (x.isIntersecting && !diam) nomor = requestAnimationFrame(jalan); });
  gambar(0);
  pengamat.observe(canvas);
  return () => { cancelAnimationFrame(nomor); pengamat.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); };
}
