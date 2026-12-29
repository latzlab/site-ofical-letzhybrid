// Prepara as fotos do site a partir do cadastro do time.
// Uso: npm run fotos (precisa da pasta ../cadastro-atletas com o .env.producao).
// Só lê o cadastro e só gera foto de quem enviou o cadastro e autorizou o uso de imagem.
// A 3x4 de quem ainda não enviou o cadastro sai de um quadro do vídeo dele em ../Conteudo-Atletas (`video` e `tempo`).
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const raiz = path.join(import.meta.dirname, "..");
const cadastro = path.join(raiz, "../cadastro-atletas");
process.loadEnvFile(path.join(cadastro, ".env.producao"));
const { abrirBanco } = await import(pathToFileURL(path.join(cadastro, "lib/conexao.mjs")).href);

const lista = JSON.parse(await readFile(path.join(raiz, "dados/fotos.json"), "utf8"));
const banco = abrirBanco();
banco.on("error", () => {});
const cliente = await banco.connect();
await cliente.query("begin read only");
const { rows } = await cliente.query(
  `select f.id, f.chave from arquivos f join atletas a on a.id = f.atleta_id
   where f.id = any($1::uuid[]) and f.situacao = 'pronto'
     and a.situacao = 'enviado' and a.autoriza_imagem and a.pausado_em is null`,
  [lista.flatMap((f) => f.arquivo ?? [])],
);
await cliente.query("rollback");
cliente.release();
await banco.end();
const liberadas = new Map(rows.map((r) => [r.id, r.chave]));

const originais = path.join(raiz, ".cache/originais");
const destino = path.join(raiz, "public/fotos");
await mkdir(originais, { recursive: true });
await mkdir(destino, { recursive: true });

async function original(id) {
  const local = path.join(originais, id);
  if (!(await stat(local).catch(() => null))) {
    const { SUPABASE_URL, SUPABASE_CHAVE_SECRETA: chave, SUPABASE_BUCKET } = process.env;
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/${SUPABASE_BUCKET}/${liberadas.get(id)}`, {
      headers: { apikey: chave, authorization: `Bearer ${chave}` },
    });
    if (!r.ok) throw new Error(`O cadastro recusou a foto ${id} (${r.status})`);
    await writeFile(local, Buffer.from(await r.arrayBuffer()));
  }
  return local;
}

const quadro = (f) => execFileSync("ffmpeg", ["-v", "error", "-ss", String(f.tempo), "-i", path.join(raiz, "../Conteudo-Atletas", f.video), "-frames:v", "1", "-f", "image2pipe", "-c:v", "png", "-"], { maxBuffer: 1 << 26 });

/** 3x4 de documento: mesmo tamanho de cabeça, mesma altura dos olhos e mesma luz no rosto para todos. `rosto` = centro x, centro y e altura, em fração da imagem. */
async function retrato(imagem, w, h, [cx, cy, fh]) {
  const alto = Math.min((fh * h) / 0.37, h, (w * 4) / 3);
  const largo = alto * 0.75;
  const left = Math.round(Math.min(Math.max(cx * w - largo / 2, 0), w - largo));
  const top = Math.round(Math.min(Math.max(cy * h - alto * 0.48, 0), h - alto));
  const { data, info } = await sharp(imagem).extract({ left, top, width: Math.floor(largo), height: Math.floor(alto) })
    .resize({ width: 480, height: 640, fit: "cover", withoutEnlargement: true }).grayscale().normalise({ lower: 1, upper: 99.5 }).raw().toBuffer({ resolveWithObject: true });
  // Média de luz só no miolo do rosto; a curva leva essa média para o mesmo valor em todos.
  const esc = info.height / alto, fx = (cx * w - left) * esc, fy = (cy * h - top) * esc, r = fh * h * esc * 0.32;
  let soma = 0, n = 0;
  for (let y = Math.round(fy - r); y < fy + r; y++) for (let x = Math.round(fx - r); x < fx + r; x++) { soma += data[(y * info.width + x) * info.channels]; n++; }
  const curva = Math.min(1.35, Math.max(0.55, Math.log(118 / 255) / Math.log(soma / n / 255)));
  for (let i = 0; i < data.length; i++) data[i] = 255 * (data[i] / 255) ** curva;
  return sharp(data, { raw: info });
}

const feitas = new Set();
for (const f of lista) {
  if (f.arquivo && !liberadas.has(f.arquivo)) {
    console.log(`fora  ${f.saida}: o atleta não autorizou, retirou a autorização ou está pausado`);
    continue;
  }
  const base = await sharp(f.arquivo ? await original(f.arquivo) : quadro(f)).rotate().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = base.info;
  const grava = async (imagem, nome, qualidade) => {
    await imagem.webp({ quality: qualidade }).toFile(path.join(destino, nome));
    feitas.add(nome);
  };
  if (f.uso === "retrato") await grava(await retrato(base.data, w, h, f.rosto), `${f.saida}.webp`, 86);
  else {
    const [x, y, cw, ch] = f.corte ?? [0, 0, 1, 1];
    const cortada = await sharp(base.data)
      .extract({ left: Math.round(x * w), top: Math.round(y * h), width: Math.round(cw * w), height: Math.round(ch * h) })
      .grayscale()
      .toBuffer();
    if (f.uso === "album") await grava(sharp(cortada).resize({ width: 1200, height: 1200, fit: "inside", withoutEnlargement: true }), `${f.saida}.webp`, 74);
    else for (const largura of [1600, 900]) await grava(sharp(cortada).resize({ width: largura, withoutEnlargement: true }), `${f.saida}-${largura}.webp`, 72);
  }
  console.log(`ok    ${f.saida}`);
}
// Foto de quem saiu da lista ou retirou a autorização não pode continuar na pasta pública.
for (const nome of await readdir(destino)) if (!feitas.has(nome) && !nome.startsWith("fundador-")) await rm(path.join(destino, nome));
