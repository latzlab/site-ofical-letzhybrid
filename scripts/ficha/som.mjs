// Som do congelamento: a música freia como fita, a ficha entra com batidas curtas e a música volta do ponto em que parou.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const HZ = 48000;

/** Lê o áudio do vídeo inteiro, em estéreo. */
export const lerSom = (video) => {
  const b = execFileSync("ffmpeg", ["-v", "error", "-i", video, "-map", "0:a:0", "-af", "aresample=async=1:first_pts=0", "-ac", "2", "-ar", String(HZ), "-f", "f32le", "-"], { maxBuffer: 1 << 30 });
  return new Float32Array(b.buffer, b.byteOffset, b.length >> 2);
};

/** Efeitos de 3 s, em mono. `linhas` é a quantidade de linhas da ficha. */
function efeitos(duracao, linhas) {
  const n = Math.round(duracao * HZ), s = new Float32Array(n);
  let semente = 11; const ruido = () => ((semente = (semente * 16807) % 2147483647) / 1073741823.5) - 1;
  const soma = (t0, dur, f) => { const a = Math.round(t0 * HZ), m = Math.min(n - a, Math.round(dur * HZ)); for (let i = Math.max(0, -a); i < m; i++) s[a + i] += f(i / HZ, i / (dur * HZ)); };
  const batida = (t0, g, f0 = 120, f1 = 42, dur = 0.7) => { let fase = 0; soma(t0, dur, (t) => { fase += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t * 26))) / HZ; return g * Math.sin(fase) * Math.exp(-t * 6.5) * Math.min(1, t * 900); }); };
  const clique = (t0, g, dur = 0.018) => { let ant = 0; soma(t0, dur, (t, k) => { const r = ruido(), alto = r - ant; ant = r; return g * alto * (1 - k) ** 3; }); };
  // Sopro: ruído num filtro ressonante que varre de uma frequência a outra.
  const sopro = (t0, dur, de, ate, g, forma) => { let b = 0, l = 0; soma(t0, dur, (t, k) => { const f = 2 * Math.sin((Math.PI * de * (ate / de) ** k) / HZ); l += f * b; const h = ruido() - l - 0.55 * b; b += f * h; return g * b * forma(k); }); };

  batida(0, 0.85); clique(0, 0.5, 0.03); clique(0.052, 0.34, 0.022); // obturador
  sopro(0.02, 0.36, 5200, 500, 0.32, (k) => (1 - k) ** 1.6);
  batida(0.16, 0.3, 190, 80, 0.2); batida(0.22, 0.3, 190, 80, 0.2); // nome
  for (let i = 0; i < linhas; i++) { clique(0.36 + i * 0.09, 0.26, 0.014); batida(0.36 + i * 0.09, 0.16, 420, 260, 0.05); }
  for (let i = 1; i < 16; i++) clique(0.3 + (i / 16) * (duracao - 0.63), 0.1, 0.007); // splits
  soma(0.1, duracao - 0.3, (t, k) => 0.07 * Math.sin(2 * Math.PI * 49 * t) * (0.7 + 0.3 * Math.sin(2 * Math.PI * 2 * t)) * Math.min(1, k * 6) * Math.min(1, (1 - k) * 8)); // chão grave
  sopro(duracao - 0.62, 0.62, 300, 6800, 0.42, (k) => k ** 2.4);
  return s;
}

/** Monta a trilha: som até `para`, 3 s de ficha, som a partir de `volta`. Grava um WAV. */
export function trilha({ som, para, volta, duracao, linhas, saida }) {
  const a = Math.round(para * HZ), v = Math.round(volta * HZ), n = Math.round(duracao * HZ), total = som.length >> 1;
  const fim = Math.max(0, total - v), out = new Float32Array((a + n + fim) * 2);
  out.set(som.subarray(0, a * 2));
  out.set(som.subarray(v * 2, (v + fim) * 2), (a + n) * 2);

  // Os efeitos acompanham o volume da música em volta do corte.
  let e = 0; const j0 = Math.max(0, a - HZ), j1 = Math.min(total, a + HZ);
  for (let i = j0 * 2; i < j1 * 2; i++) e += som[i] * som[i];
  const forca = Math.min(1, Math.max(0.35, Math.sqrt(e / Math.max(1, (j1 - j0) * 2)) * 4.2));

  // Freio de fita: a leitura desacelera até parar em 0,55 s.
  const freio = Math.round(0.55 * HZ);
  for (let i = 0, p = a; i < freio; i++) {
    const k = i / freio, q = Math.floor(p), r = p - q, g = (1 - k) ** 0.8;
    for (let c = 0; c < 2; c++) out[(a + i) * 2 + c] = g * ((som[q * 2 + c] ?? 0) * (1 - r) + (som[q * 2 + 2 + c] ?? 0) * r);
    p += (1 - k) ** 1.5;
  }
  const fx = efeitos(duracao, linhas);
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) out[(a + i) * 2 + c] += fx[i] * forca;
  // Volta: 6 ms de entrada para não estalar, com uma batida por baixo.
  const m = Math.round(0.006 * HZ);
  for (let i = 0; i < Math.min(m, fim); i++) for (let c = 0; c < 2; c++) out[(a + n + i) * 2 + c] *= i / m;
  let fase = 0;
  for (let i = 0; i < Math.min(fim, 0.4 * HZ); i++) { const t = i / HZ; fase += (2 * Math.PI * (45 + 80 * Math.exp(-t * 30))) / HZ; const b = 0.5 * forca * Math.sin(fase) * Math.exp(-t * 9); out[(a + n + i) * 2] += b; out[(a + n + i) * 2 + 1] += b; }
  // Só o trecho mexido passa pelo limitador; o resto da música fica intacto.
  for (let i = a * 2, z = Math.min(out.length, (a + n + Math.round(0.4 * HZ)) * 2); i < z; i++) { const x = out[i], y = Math.abs(x); if (y > 0.8) out[i] = Math.sign(x) * (0.8 + 0.2 * Math.tanh((y - 0.8) / 0.2)); }

  const cab = Buffer.alloc(44), dados = Buffer.from(out.buffer);
  cab.write("RIFF", 0); cab.writeUInt32LE(36 + dados.length, 4); cab.write("WAVEfmt ", 8); cab.writeUInt32LE(16, 16); cab.writeUInt16LE(3, 20); cab.writeUInt16LE(2, 22);
  cab.writeUInt32LE(HZ, 24); cab.writeUInt32LE(HZ * 8, 28); cab.writeUInt16LE(8, 32); cab.writeUInt16LE(32, 34); cab.write("data", 36); cab.writeUInt32LE(dados.length, 40);
  writeFileSync(saida, Buffer.concat([cab, dados]));
}
