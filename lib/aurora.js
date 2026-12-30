// Aurora, kabut, dan cahaya yang bergerak pelan di belakang halaman. Dihitung kartu grafis pada seperempat ukuran layar,
// lalu dibesarkan. Bentuknya memang lembut, jadi tetap halus dan sangat ringan.
import { muatFoto } from './muatFoto';

const GAMBAR = `precision highp float;
uniform vec2 u; uniform float t; uniform vec3 w; uniform sampler2D kabut;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec2 p = gl_FragCoord.xy / u; float a = u.x / u.y; vec2 q = vec2(p.x * a, p.y);
  // Kabut dari gambar yang ditarik-tarik derau bergerak, jadi gumpalannya terus mengalir tanpa kehilangan detailnya
  vec2 luas = vec2(min(1.0, a * 1.25), 0.0); luas.y = luas.x * 0.4808 / a;
  vec2 geser = vec2(n(q * 1.3 + vec2(t * 0.075, 3.0)), n(q * 1.3 + vec2(9.0, -t * 0.065))) - 0.5;
  geser += 0.45 * (vec2(n(q * 3.4 + vec2(-t * 0.11, 17.0)), n(q * 3.4 + vec2(23.0, t * 0.10))) - 0.5);
  vec2 k = vec2(0.5 + (p.x - 0.5) * luas.x * 0.9, 0.5 + 0.30 * sin(t * 0.013) + (0.5 - p.y) * luas.y) + geser * 0.13;
  vec3 c = texture2D(kabut, clamp(k, 0.0, 1.0)).rgb;
  c *= 0.80 + 0.75 * n(q * 1.1 + vec2(t * 0.06, -t * 0.04));
  // Tiga tirai aurora: tepi bawahnya terang, ke atas memudar, dengan sinar tegak yang merambat
  for (int i = 0; i < 3; i++) {
    float j = float(i), x = q.x * (0.85 + j * 0.22) + j * 3.7;
    float y0 = 0.40 + j * 0.17 + 0.11 * sin(x * 1.6 + t * 0.19 + j * 2.1) + 0.05 * sin(x * 4.1 - t * 0.29 + j) + 0.10 * (n(vec2(x * 1.2 - t * 0.08, j * 9.0 + t * 0.05)) - 0.5);
    float d = p.y - y0;
    float tirai = smoothstep(-0.012, 0.035, d) * exp(-max(d, 0.0) * (6.0 + j));
    float sinar = 0.25 + 0.95 * pow(n(vec2(x * 15.0 - t * 0.55 + sin(d * 6.0 + t * 0.3) * 0.5, t * 0.16 + j * 7.0)), 1.5) + 0.35 * n(vec2(x * 4.0 + t * 0.2, j));
    float hidup = smoothstep(0.22, 0.78, n(vec2(x * 0.8 + t * 0.07, j * 4.0 + t * 0.09)));
    c += mix(mix(vec3(0.08, 0.95, 0.62), w, 0.28), vec3(0.42, 0.26, 1.0), smoothstep(0.02, 0.26, d)) * tirai * sinar * hidup * (0.40 - 0.09 * j);
  }
  // Cahaya besar yang mengembara
  for (int i = 0; i < 4; i++) {
    float j = float(i);
    vec2 b = q - vec2(a * (0.5 + 0.48 * sin(t * (0.065 + j * 0.016) + j * 2.4)), 0.5 + 0.44 * cos(t * (0.052 + j * 0.021) + j * 1.7));
    c += (i == 0 ? w : i == 1 ? vec3(0.35, 0.30, 1.0) : i == 2 ? vec3(0.95, 0.42, 0.70) : vec3(0.15, 0.62, 0.95)) * exp(-dot(b, b) * 9.0) * 0.085;
  }
  gl_FragColor = vec4(c + (h(gl_FragCoord.xy + fract(t)) - 0.5) / 160.0, 1.0);
}`;

export async function buatAurora(canvas, warna, { diam, signal }) {
  const { foto } = await muatFoto('/bumi/langit.webp');
  if (signal.aborted) return null;
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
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
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const [ukuran, waktu, kategori] = ['u', 't', 'w'].map((x) => gl.getUniformLocation(program, x));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto);
  for (const [x, nilai] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, x, nilai);
  const angka = Number.parseInt(warna.slice(1), 16);
  gl.uniform3f(kategori, (angka >> 16) / 255, ((angka >> 8) & 255) / 255, (angka & 255) / 255);

  let nomor = 0;
  let terakhir = 0;
  let tampak = true;
  const awal = 40 + Math.random() * 200;               // tiap kunjungan mulai dari langit yang berbeda
  const gambar = (ms) => { gl.uniform1f(waktu, awal + ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const ukur = () => {
    canvas.width = Math.max(2, Math.min(480, Math.round(canvas.clientWidth / 4)));
    canvas.height = Math.max(2, Math.round((canvas.width * canvas.clientHeight) / Math.max(1, canvas.clientWidth)));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(ukuran, canvas.width, canvas.height);
    gambar(terakhir);
  };
  // Langit beranda beristirahat selama tertutup lembar proyek
  const tertutup = () => { const lembar = document.querySelector('.lembar'); return lembar && !lembar.contains(canvas); };
  const jalan = (ms) => {
    nomor = requestAnimationFrame(jalan);
    if (ms - terakhir < 30) return;                      // gerakannya pelan, jadi sekitar 30 gambar per detik sudah cukup
    if (tertutup()) return;
    terakhir = ms;
    gambar(ms);
  };
  const atur = () => { cancelAnimationFrame(nomor); if (tampak && !diam) nomor = requestAnimationFrame(jalan); };
  const pengamat = new IntersectionObserver(([x]) => { tampak = x.isIntersecting; atur(); });
  const ukuranBerubah = new ResizeObserver(ukur);
  ukur();
  pengamat.observe(canvas);
  ukuranBerubah.observe(canvas);
  return () => {
    cancelAnimationFrame(nomor);
    pengamat.disconnect();
    ukuranBerubah.disconnect();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
