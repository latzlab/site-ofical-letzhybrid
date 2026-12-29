// Versão leve, para o site, dos vídeos com a ficha congelada (saída de `npm run fichas`). Uso: npm run videos [-- --so=cadu]
import { execFile } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";

const ff = (...a) => promisify(execFile)("ffmpeg", ["-v", "error", "-y", ...a]);
const site = path.join(import.meta.dirname, ".."), saida = path.join(site, "public/video/atletas");
const so = process.argv.find((a) => a.startsWith("--so="))?.slice(5).split(",");
const fichas = JSON.parse(readFileSync(path.join(import.meta.dirname, "ficha/fichas.json"), "utf8"));
mkdirSync(saida, { recursive: true });

await Promise.all(fichas.filter((f) => !so || so.includes(f.chave)).map(async (f) => {
  const origem = path.join(site, "../Conteudo-Atletas", f.video.replace(/\.mp4$/, "-com-ficha.mp4"));
  const mp4 = path.join(saida, `${f.chave}.mp4`), png = path.join(saida, `${f.chave}.png`);
  await ff("-i", origem, "-vf", "scale=720:1280:flags=lanczos,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "27", "-maxrate", "1700k", "-bufsize", "3400k", "-g", "60",
    "-c:a", "aac", "-b:a", "96k", "-ac", "2", "-movflags", "+faststart", mp4);
  await ff("-i", mp4, "-frames:v", "1", png);
  await sharp(png).webp({ quality: 76 }).toFile(path.join(saida, `${f.chave}.webp`));
  rmSync(png);
  console.log(f.chave, (statSync(mp4).size / 1e6).toFixed(1), "MB");
}));
