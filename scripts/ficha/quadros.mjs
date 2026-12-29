// Desenha a ficha congelada quadro a quadro no Chrome e devolve um vídeo de 3 segundos por atleta.
import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import { once } from "node:events";

const aqui = import.meta.dirname;
const { chromium } = createRequire(path.join(aqui, "../../package.json"))("@playwright/test");

export const FORMAS = { "em-pe": { l: 1080, a: 1920 }, celular: { l: 1080, a: 2160 }, deitado: { l: 1920, a: 1080 } };

/** Corte do vídeo 9:16 (1080x1920) dentro do formato, com o rosto a 42% da altura. */
export function corte(forma, rosto) {
  const { l, a } = FORMAS[forma], k = Math.max(l / 1080, a / 1920), entre = (min, v) => Math.round(Math.min(0, Math.max(min, v)) / 2) * 2;
  return { nome: forma, l, a, base: { k, x: entre(l - 1080 * k, l / 2 - rosto.x * 1080 * k), y: entre(a - 1920 * k, a * 0.42 - rosto.y * 1920 * k) } };
}

/** tarefas: [{ ficha, rosto, forma, fps, saida }] · instantes: em vez do vídeo, salva só esses quadros. */
export async function desenhar(tarefas, trabalho, { instantes, juntos = 4 } = {}) {
  const servidor = createServer((q, r) => {
    const n = decodeURIComponent(q.url.split("?")[0]);
    const arq = n === "/" ? path.join(aqui, "ficha.html") : n === "/gsap.js" ? path.join(aqui, "../../node_modules/gsap/dist/gsap.min.js") : path.join(trabalho, path.basename(n));
    r.setHeader("content-type", { ".html": "text/html", ".js": "text/javascript", ".png": "image/png" }[path.extname(arq)] ?? "application/octet-stream");
    createReadStream(arq).on("error", () => { r.statusCode = 404; r.end(); }).pipe(r);
  }).listen(0, "127.0.0.1");
  await once(servidor, "listening");
  const nav = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const fila = [...tarefas];
  await Promise.all(Array.from({ length: Math.min(juntos, fila.length) }, async () => {
    for (let t; (t = fila.shift()); ) {
      const p = await nav.newPage({ viewport: { width: FORMAS[t.forma].l, height: FORMAS[t.forma].a } });
      p.on("pageerror", (e) => console.error(t.ficha.chave, e.message));
      await p.goto(`http://127.0.0.1:${servidor.address().port}/`);
      await p.evaluate((d) => window.montar(d), { ...t.ficha, rosto: t.rosto, forma: corte(t.forma, t.rosto) });
      if (instantes) {
        for (const s of instantes) { await p.evaluate((v) => window.quadro(v), s); await p.screenshot({ path: `${t.saida}-${s.toFixed(2)}.jpg`, type: "jpeg", quality: 88 }); }
      } else {
        const ff = spawn("ffmpeg", ["-v", "error", "-y", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", t.fps, "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "10", "-pix_fmt", "yuv420p", "-vf", "scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", t.saida], { stdio: ["pipe", "inherit", "inherit"] });
        const [a, b = 1] = t.fps.split("/").map(Number), total = Math.round(3 * a / b);
        for (let i = 0; i < total; i++) {
          await p.evaluate((v) => window.quadro(v), i * b / a);
          if (!ff.stdin.write(await p.screenshot({ type: "jpeg", quality: 96 }))) await once(ff.stdin, "drain");
        }
        ff.stdin.end();
        await once(ff, "close");
      }
      await p.close();
    }
  }));
  await nav.close();
  servidor.close();
}
