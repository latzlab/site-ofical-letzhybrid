// Desenha o símbolo do clube na GPU. Cada pixel mede a distância até o fio, então a borda fica nítida em qualquer zoom.
import { ARCO, CAVALO, CENTRO, CONTORNO, CORRIDA, DISCO, ESTACAO, FIO, RAIO, RESPIRO } from "./fio";

export type Cor = [number, number, number];
export const LIMAO: Cor = [198 / 255, 1, 0];
export const PRETO: Cor = [10 / 255, 10 / 255, 11 / 255];
export const BRANCO: Cor = [243 / 255, 243 / 255, 241 / 255];

export type Quadro = {
  /** Ponto do símbolo que está sob `tela`, em unidades da marca. */
  mundo: [number, number];
  tela: [number, number];
  /** Pixels de CSS por unidade da marca. */
  escala: number;
  fundo: Cor;
  feito: Cor;
  agora: Cor;
  /** 0: o fio que falta some no disco. 1: aparece em cinza. */
  falta: number;
  /** 0: o disco tem o tamanho da logo. 1: cresceu até cobrir a tela. */
  imersao: number;
  /** 0: disco preto, como na logo. 1: o disco vira janela para o filme que está atrás do canvas. */
  janela: number;
  /** Distância percorrida no fio. */
  percorrido: number;
  /** 1: respiros do brandbook. 0: fio inteiro, como na logo. */
  respiro: number;
  /** Índice da foto, ou -1. */
  foto: number;
  luz: number;
  rastro: number;
  direcao: [number, number];
  aproxima: number;
  desvio: [number, number];
  frente: number;
  /** 1: só o split de agora fica aceso, e a foto da estação aparece inteira. */
  veu: number;
};

const f = (n: number) => (Number.isInteger(n) ? `${n}.` : n.toFixed(4));
const v2 = ([x, y]: [number, number]) => `vec2(${f(x)},${f(y)})`;

const VERTICE = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENTO = `
precision highp float;
uniform vec2 uTela, uMundo, uEm, uDir, uDesvio, uFotoTam;
uniform float uEscala, uFalta, uImersao, uPercorrido, uRespiro, uTemFoto, uLuz, uRastro, uAproxima, uFoco, uFrente, uVeu, uDpr, uJanela;
uniform vec3 uFundo, uFeito, uAgora;
uniform sampler2D uFoto;
const vec3 PRETO = vec3(${PRETO.map(f).join(",")});
const vec3 CINZA = vec3(.553,.569,.596);
const vec2 O = vec2(${f(CENTRO)});
const float TAU = 6.2831853;

float aresta(vec2 p, vec2 a, vec2 b, inout float s){
  vec2 e = b - a, w = p - a;
  vec2 q = w - e * clamp(dot(w, e) / dot(e, e), 0., 1.);
  bvec3 c = bvec3(p.y >= a.y, p.y < b.y, e.x * w.y > e.y * w.x);
  if (all(c) || all(not(c))) s = -s;
  return dot(q, q);
}
float contorno(vec2 p){
  float s = 1., d = 1e9;
  ${CONTORNO.map((a, i) => `d = min(d, aresta(p, ${v2(a)}, ${v2(CONTORNO[(i + 1) % CONTORNO.length])}, s));`).join("\n  ")}
  return s * sqrt(d);
}
float volta(vec2 q){ return mod(atan(q.y, q.x) - (${f(ARCO.inicio)}), TAU); }
float anel(vec2 q, float a){
  float r = abs(length(q) - ${f(RAIO)}) - ${f(FIO / 2)};
  // Corte reto na ponta do pescoço. No cavalo o anel entra um pouco, para não haver emenda.
  float corte = (a < ${f(5.85)} ? -min(a, ${f(5.85)} - a) : min(a - ${f(5.85)}, TAU - a)) * ${f(RAIO)};
  return max(r, corte);
}
void perto(vec2 p, vec2 a, vec2 b, float l, inout float d, inout float s){
  vec2 e = b - a; float n = length(e);
  float k = clamp(dot(p - a, e) / (n * n), 0., 1.);
  float x = distance(p, a + e * k);
  if (x < d) { d = x; s = l + k * n; }
}
float caminho(vec2 p, vec2 q, float a){
  float s = a * ${f(RAIO)};
  float d = a < ${f(ARCO.fim - ARCO.inicio)} ? abs(length(q) - ${f(RAIO)}) : 1e9;
  ${(() => {
    let l = ARCO.comprimento;
    return CAVALO.slice(1)
      .map((b, i) => {
        const a = CAVALO[i];
        const linha = `perto(p, ${v2(a)}, ${v2(b)}, ${f(l)}, d, s);`;
        l += Math.hypot(b[0] - a[0], b[1] - a[1]);
        return linha;
      })
      .join("\n  ");
  })()}
  return s;
}
float ruido(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

vec3 foto(vec2 px){
  vec2 uv = px / uTela - .5;
  float tela = uTela.x / uTela.y, img = uFotoTam.x / uFotoTam.y;
  vec2 k = tela > img ? vec2(1., img / tela) : vec2(tela / img, 1.);
  vec2 centro = vec2(.5, clamp(uFoco, .5 * k.y, 1. - .5 * k.y));
  k /= uAproxima;
  uv = uv * k + centro + uDesvio * k;
  vec2 passo = uDir * k * uRastro * .55;
  float grao = ruido(px + 7.), soma = 0.;
  for (int i = 0; i < 16; i++) soma += texture2D(uFoto, uv + passo * ((float(i) + grao) / 16. - .5)).r;
  return vec3(soma / 16.);
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uTela.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 p = (px - uEm) / uEscala + uMundo;
  vec2 q = p - O;
  float fio = 1. / (uEscala * uDpr);
  float a = volta(q);
  float d = min(anel(q, a), contorno(p));
  float traco = smoothstep(.6 * fio, -.6 * fio, d);
  // O disco cresce até tomar a tela, sem misturar as cores do brandbook.
  float disco = smoothstep(.6 * fio, -.6 * fio, length(q) - ${f(DISCO)} - uImersao * uTela.x * 1.3 / uEscala - uImersao * uTela.y * 1.3 / uEscala);

  vec3 dentro = PRETO;
  if (uTemFoto > .5 && uLuz > .002) {
    vec3 im = foto(px);
    im = pow(im, vec3(1.12)) * .92;
    vec2 v = px / uTela;
    im *= 1. - .55 * smoothstep(.55, 1., v.y);
    im *= 1. - .45 * smoothstep(.82, 1., 1. - v.y);
    dentro = mix(PRETO, max(im, PRETO * .8), uLuz);
  }
  vec3 cheio = mix(uFundo, dentro, disco);
  vec3 cor = uFundo * (1. - disco) + dentro * disco * (1. - uJanela); // já multiplicada pela opacidade
  float opaco = 1. - disco * uJanela;

  // Onde este pixel está no fio, e em qual dos 16 splits.
  float l = caminho(p, q, a);
  float periodo = ${f(CORRIDA + ESTACAO + 2 * RESPIRO)};
  float par = floor((l + ${f(RESPIRO / 2)}) / periodo);
  float x = l - par * periodo;
  float folga = .5 * ${f(RESPIRO)} * (1. - uRespiro);
  float bloco = max(
    smoothstep(-folga - fio, -folga + fio, x) * smoothstep(${f(CORRIDA)} + folga + fio, ${f(CORRIDA)} + folga - fio, x),
    smoothstep(${f(CORRIDA + RESPIRO)} - folga - fio, ${f(CORRIDA + RESPIRO)} - folga + fio, x) * smoothstep(${f(CORRIDA + RESPIRO + ESTACAO)} + folga + fio, ${f(CORRIDA + RESPIRO + ESTACAO)} + folga - fio, x));
  bloco = mix(1., bloco, uRespiro);
  float inicio = x < ${f(CORRIDA + RESPIRO / 2)} ? par * periodo - ${f(RESPIRO / 2)} : par * periodo + ${f(CORRIDA + RESPIRO / 2)};
  float ja = smoothstep(uPercorrido + fio, uPercorrido - fio, l) * step(.5 * fio, uPercorrido); // sem percurso não sobra risco na largada
  float atual = step(inicio, uPercorrido) * step(uPercorrido, inicio + (x < ${f(CORRIDA + RESPIRO / 2)} ? ${f(CORRIDA + RESPIRO)} : ${f(ESTACAO + RESPIRO)}));
  vec3 aceso = mix(uFeito, uAgora, atual);
  float tinta = traco * bloco * (1. - uVeu * (1. - atual * .9)), cobre = tinta * mix(uFalta, 1., ja);
  cor = cor * (1. - cobre) + tinta * (aceso * ja + mix(cheio * .55, CINZA, .42) * uFalta * (1. - ja));
  opaco = mix(opaco, 1., cobre);

  // Primeiro plano fora de foco: o mesmo anel, mais perto da lente.
  if (uFrente > .002) {
    vec2 g = (px - uTela * vec2(.5, .5)) / (uEscala * 2.6) + (uMundo - O) * 1.12;
    float r = abs(length(g) - ${f(RAIO)}) - 34.;
    float m = smoothstep(46., -30., r) * uFrente;
    cor = mix(cor, vec3(.62, .63, .64), m * .5);
  }
  float g = ruido(px * uDpr + fract(uPercorrido) * 91.) - .5;
  cor += g * .055 * max(uLuz * disco * (1. - traco), uFrente * .8);
  gl_FragColor = vec4(min(cor, vec3(opaco)), opaco);
}`;

const NOMES = ["uTela", "uMundo", "uEm", "uDir", "uDesvio", "uFotoTam", "uEscala", "uFalta", "uImersao", "uPercorrido", "uRespiro", "uTemFoto", "uLuz", "uRastro", "uAproxima", "uFoco", "uFrente", "uVeu", "uDpr", "uJanela", "uFundo", "uFeito", "uAgora", "uFoto"] as const;

export type Cena = {
  medir(largura: number, altura: number): void;
  desenhar(q: Quadro): void;
  carregar(i: number, url: string, foco: number): Promise<void>;
  fechar(): void;
};

/** Devolve null quando o navegador não tem WebGL: a página segue com a logo em SVG. */
export function criarCena(canvas: HTMLCanvasElement): Cena | null {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const programa = gl.createProgram()!;
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, VERTICE], [gl.FRAGMENT_SHADER, FRAGMENTO]] as const) {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, fonte);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("Hero sem WebGL:", gl.getShaderInfoLog(s));
      return null;
    }
    gl.attachShader(programa, s);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(programa, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(programa, "p"), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(NOMES.map((n) => [n, gl.getUniformLocation(programa, n)])) as Record<(typeof NOMES)[number], WebGLUniformLocation | null>;
  const fotos: { textura: WebGLTexture; w: number; h: number; foco: number }[] = [];
  let larg = 1, alt = 1, dpr = 1, vivo = true;

  return {
    medir(w, h) {
      larg = w;
      alt = h;
      // Teto de pixels para telas grandes não perderem quadros.
      dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_600_000 / (w * h)));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    async carregar(i, url, foco) {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (!vivo) return;
      const textura = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, textura);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      fotos[i] = { textura, w: img.naturalWidth, h: img.naturalHeight, foco };
    },
    desenhar(q) {
      const im = fotos[q.foto];
      if (im) gl.bindTexture(gl.TEXTURE_2D, im.textura);
      gl.uniform2f(u.uTela, larg, alt);
      gl.uniform2f(u.uMundo, ...q.mundo);
      gl.uniform2f(u.uEm, ...q.tela);
      gl.uniform2f(u.uDir, ...q.direcao);
      gl.uniform2f(u.uDesvio, ...q.desvio);
      gl.uniform2f(u.uFotoTam, im?.w ?? 1, im?.h ?? 1);
      gl.uniform1f(u.uFoco, im?.foco ?? 0.5);
      gl.uniform1f(u.uTemFoto, im ? 1 : 0);
      gl.uniform1f(u.uEscala, q.escala);
      gl.uniform1f(u.uFalta, q.falta);
      gl.uniform1f(u.uImersao, q.imersao);
      gl.uniform1f(u.uJanela, q.janela);
      gl.uniform1f(u.uPercorrido, q.percorrido);
      gl.uniform1f(u.uRespiro, q.respiro);
      gl.uniform1f(u.uLuz, q.luz);
      gl.uniform1f(u.uRastro, q.rastro);
      gl.uniform1f(u.uAproxima, q.aproxima);
      gl.uniform1f(u.uFrente, q.frente);
      gl.uniform1f(u.uVeu, q.veu);
      gl.uniform1f(u.uDpr, dpr);
      gl.uniform3f(u.uFundo, ...q.fundo);
      gl.uniform3f(u.uFeito, ...q.feito);
      gl.uniform3f(u.uAgora, ...q.agora);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    fechar() {
      vivo = false;
      for (const im of fotos) if (im) gl.deleteTexture(im.textura);
      gl.deleteProgram(programa);
    },
  };
}
