// Corta o vídeo da sessão da HTC a partir da abertura do site do HTC Ibirapuera (projeto " HTC/htc-growth-os", só leitura).
// Ficam de fora o fim do vídeo (tela do YouTube e logo em fundo branco) e as cenas com placas da Puma, porque a sessão leva a marca adidas.
import { execFile } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const ff = (...a) => promisify(execFile)("ffmpeg", ["-v", "error", "-y", ...a]);
const site = path.join(import.meta.dirname, ".."), saida = path.join(site, "public/video");
const origem = process.env.HTC_VIDEOS ?? path.join(site, "../../../../ HTC/htc-growth-os/public/videos");
mkdirSync(saida, { recursive: true });

// [vídeo, início, fim, topo do corte deitado em px no original 720x1280]
const CENAS = [
  ["a", 7.6, 8.95, 50], ["b", 15.4, 17.0, 90], ["a", 4.68, 6.0, 330], ["a", 12.72, 14.25, 300],
  ["b", 59.3, 60.5, 330], ["a", 10.6, 11.22, 90], ["b", 19.2, 20.5, 60], ["b", 65.0, 66.0, 300],
];
const COR = "eq=contrast=1.08:saturation=.82:brightness=-.03";
const FIM = ["-an", "-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-g", "48", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart"];

// Sai a 24 quadros: o vídeo "b" é de 30, então toca um pouco mais lento, sem quadro repetido.
const monta = (nome, forma, crf) => ff("-i", path.join(origem, "hero-a.mp4"), "-i", path.join(origem, "hero-b.mp4"), "-filter_complex",
  CENAS.map(([v, a, b, y], i) => `[${v === "a" ? 0 : 1}:v]trim=${a}:${b},setpts=N/24/TB,${forma(y)},${COR},setsar=1[c${i}]`).join(";") + `;${CENAS.map((_, i) => `[c${i}]`).join("")}concat=n=${CENAS.length}:v=1,fps=24[v]`,
  "-map", "[v]", "-crf", String(crf), ...FIM, path.join(saida, nome));

await Promise.all([
  monta("htc-deitado.mp4", (y) => `crop=720:405:0:${y},scale=1280:720:flags=lanczos,unsharp=5:5:.5,noise=alls=5:allf=t`, 28),
  monta("htc-em-pe.mp4", () => "noise=alls=3:allf=t", 28),
]);
const { default: sharp } = await import("sharp");
for (const n of ["htc-deitado", "htc-em-pe"]) {
  const png = path.join(saida, `${n}.png`);
  await ff("-ss", "0.6", "-i", path.join(saida, `${n}.mp4`), "-frames:v", "1", png);
  await sharp(png).webp({ quality: 74 }).toFile(path.join(saida, `${n}.webp`));
  (await import("node:fs")).rmSync(png);
  console.log(n, (statSync(path.join(saida, `${n}.mp4`)).size / 1e6).toFixed(2), "MB");
}
