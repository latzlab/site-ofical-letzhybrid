// Gera os vídeos com a ficha congelada.
//   npm run fichas                    vídeos de cada atleta e filme da abertura
//   npm run fichas -- --so=cadu,igor  só esses atletas
//   npm run fichas -- --videos        só os vídeos de cada atleta · --hero: só o filme da abertura
//   npm run fichas -- --sem-medidas   sem altura e peso
// Os originais nunca são alterados: o resultado sai ao lado, com "-com-ficha" no nome.
// Precisa de macOS (Apple Vision recorta o atleta), ffmpeg e Swift.
import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { corte, desenhar } from "./quadros.mjs";
import { lerSom, trilha } from "./som.mjs";

const roda = promisify(execFile), aqui = import.meta.dirname;
const op = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? true]));
const site = path.join(aqui, "../.."), videos = path.join(site, "../Conteudo-Atletas"), publico = path.join(site, "public/video");
const obra = mkdtempSync(path.join(tmpdir(), "fichas-"));
const ff = (...a) => roda("ffmpeg", ["-v", "error", "-y", ...a], { maxBuffer: 1 << 26 });
const FPS_HERO = 30, DUR = 3;

const todas = JSON.parse(readFileSync(path.join(aqui, "fichas.json"), "utf8"));
const so = typeof op.so === "string" ? op.so.split(",") : null;
const lista = todas.filter((f) => !so || so.includes(f.chave)).map((f) => ({ ...f, ...(op["sem-medidas"] && { altura: null, peso: null }), arq: path.join(videos, f.video) }));
const querVideos = !op.hero, querHero = !op.videos && !so;

// 1. Quadro parado e recorte do atleta.
const recorte = path.join(obra, "recorte");
execFileSync("swiftc", ["-O", path.join(aqui, "recorte.swift"), "-o", recorte], { stdio: ["ignore", "ignore", "inherit"] });
await Promise.all(lista.map(async (f) => {
  f.taxa = execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", f.arq]).toString().trim().replace(/\/1$/, "");
  const [a, b = 1] = f.taxa.split("/").map(Number);
  f.fps = a / b;
  f.q = Math.round(f.congela * f.fps); // quadro que congela
  // Fim da primeira parte e começo da segunda. `pula` troca um congelamento que já existia no original.
  f.antes = f.pula ? Math.round(f.pula[0] * f.fps) : f.q;
  f.depois = f.pula ? Math.round(f.pula[1] * f.fps) : f.q;
  const png = path.join(obra, `${f.chave}.png`);
  await ff("-i", f.arq, "-vf", `select=eq(n\\,${f.q}),scale=1080:1920:flags=lanczos:in_color_matrix=bt709`, "-frames:v", "1", png);
  f.face = JSON.parse((await roda(recorte, [png, path.join(obra, `${f.chave}-fora.png`), String(f.rosto), ...(f.soma ?? []).map(String)])).stdout);
}));

// 2. Três segundos de ficha por atleta: em pé na cadência de cada vídeo, celular e deitado na do filme.
const pedacos = [];
for (const f of lista) for (const [forma, taxa] of [...(querVideos ? [["em-pe", f.taxa]] : []), ...(querHero ? [["celular", String(FPS_HERO)], ["deitado", String(FPS_HERO)]] : [])])
  pedacos.push({ ficha: f, rosto: f.face, forma, fps: taxa, saida: path.join(obra, `${f.chave}-${forma}.mp4`) });
await desenhar(pedacos, obra, { juntos: 6 });

const CORES = ["-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv", "-movflags", "+faststart"];
const AMPLIA = "scale=1080:1920:flags=lanczos,setsar=1";

// 3. Vídeo de cada atleta, com som.
if (querVideos) await Promise.all(lista.map(async (f) => {
  const wav = path.join(obra, `${f.chave}.wav`), nome = f.arq.replace(/\.mp4$/i, "-com-ficha.mp4"), pronto = path.join(obra, `${f.chave}-final.mp4`);
  const quadros = Math.round(DUR * f.fps);
  trilha({ som: lerSom(f.arq), para: f.antes / f.fps, volta: f.depois / f.fps, duracao: quadros / f.fps, linhas: f.linhas.length + (f.altura || f.peso ? 1 : 0), saida: wav });
  const junta = `[0:v]split[x][y];[x]trim=end_frame=${f.antes},setpts=PTS-STARTPTS,${AMPLIA}[a];[y]trim=start_frame=${f.depois},setpts=PTS-STARTPTS,${AMPLIA}[c];[1:v]setpts=PTS-STARTPTS,setsar=1[b];[a][b][c]concat=n=3:v=1[v]`;
  await ff("-i", f.arq, "-i", path.join(obra, `${f.chave}-em-pe.mp4`), "-i", wav, "-filter_complex", junta, "-map", "[v]", "-map", "2:a", "-r", f.taxa, "-c:v", "libx264", "-preset", "fast", "-crf", "19", ...CORES, "-c:a", "aac", "-b:a", "192k", "-shortest", pronto);
  execFileSync("cp", [pronto, nome]);
  console.log("vídeo", path.relative(videos, nome), (statSync(nome).size / 1e6).toFixed(1), "MB");
}));

// 4. Filme da abertura, montado na batida da trilha (`filme.json`, tempos em segundos da música): congela numa batida forte,
// solta três batidas depois e troca de atleta na meia batida. O som é só o da trilha. Uma versão alta, para celular, e uma deitada.
// Os vídeos em 23,976 quadros tocam a 30: ação 1,25x mais rápida, sem quadro repetido.
const roteiro = JSON.parse(readFileSync(path.join(aqui, "filme.json"), "utf8"));
async function filme(forma, tamanho, crf) {
  const ent = [], filtro = [], ordem = [], quadro = (s) => Math.round((s - roteiro.inicio) * FPS_HERO);
  let corteAntes = 0;
  lista.forEach((f, i) => {
    const cena = roteiro.cenas[f.chave], v = i * 2, { l, a, base } = corte(forma, f.face);
    const congela = quadro(cena.congela), solta = quadro(cena.solta), troca = quadro(cena.troca);
    const ini = f.antes - (congela - corteAntes), fim = f.depois + troca - solta, segura = solta - congela - DUR * FPS_HERO; // a ficha dura 3 s; o quadro final espera a batida
    if (ini < 0 || segura < 0) throw new Error(`${f.chave}: a cena não cabe nos tempos de filme.json`);
    const enquadra = `scale=${Math.round((1080 * base.k) / 2) * 2}:${Math.round((1920 * base.k) / 2) * 2}:flags=lanczos,crop=${l}:${a}:${-base.x}:${-base.y},setsar=1`;
    ent.push("-i", f.arq, "-i", path.join(obra, `${f.chave}-${forma}.mp4`));
    filtro.push(`[${v}:v]split[x${i}][y${i}]`, `[x${i}]trim=start_frame=${ini}:end_frame=${f.antes},setpts=N/${FPS_HERO}/TB,${enquadra}[a${i}]`, `[y${i}]trim=start_frame=${f.depois}:end_frame=${fim},setpts=N/${FPS_HERO}/TB,${enquadra}[c${i}]`, `[${v + 1}:v]setpts=N/${FPS_HERO}/TB,setsar=1,tpad=stop_mode=clone:stop=${segura}[b${i}]`);
    ordem.push(`[a${i}][b${i}][c${i}]`);
    corteAntes = troca;
  });
  const tempo = corteAntes / FPS_HERO, espera = Math.max(0, -roteiro.inicio), poster = quadro(roteiro.cenas[lista[0].chave].congela) / FPS_HERO + 1.6;
  ent.push("-ss", String(Math.max(0, roteiro.inicio)), "-i", path.join(site, roteiro.trilha));
  filtro.push(`[${lista.length * 2}:a]adelay=${Math.round(espera * 1000)}:all=1,atrim=0:${tempo},volume=-1dB,afade=t=out:st=${tempo - 0.2}:d=0.2,aresample=48000[s]`);
  const saida = path.join(publico, `time-${forma}.mp4`), png = path.join(obra, `${forma}.png`);
  await ff(...ent, "-filter_complex", `${filtro.join(";")};${ordem.join("")}concat=n=${lista.length * 3}:v=1,fps=${FPS_HERO},scale=${tamanho}:flags=lanczos[v]`, "-map", "[v]", "-map", "[s]", "-c:v", "libx264", "-preset", "medium", "-crf", String(crf), "-profile:v", "high", "-g", "60", ...CORES, "-c:a", "aac", "-b:a", "160k", saida);
  await ff("-ss", String(poster), "-i", saida, "-frames:v", "1", png);
  const { default: sharp } = await import("sharp");
  await sharp(png).webp({ quality: 78 }).toFile(saida.replace(".mp4", ".webp"));
  console.log("filme", forma, tempo.toFixed(1), "s", (statSync(saida).size / 1e6).toFixed(2), "MB");
}
if (querHero) {
  if (!existsSync(publico)) mkdirSync(publico, { recursive: true });
  await Promise.all([filme("celular", "810:1620", 27), filme("deitado", "1600:900", 26)]);
}
if (op.guarda) console.log(obra); else rmSync(obra, { recursive: true, force: true });
