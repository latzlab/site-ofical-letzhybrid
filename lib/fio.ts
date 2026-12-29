// Geometria do símbolo do LETZ Hybrid Club, nas mesmas unidades de public/marca/assinatura.svg.
// Um anel e um cavalo, um fio só: começa no pescoço, dá a volta, sobe na orelha, desce a cara e fecha no focinho.
export const CENTRO = 557;
export const RAIO = 422; // meio do fio
export const FIO = 54; // espessura
export const DISCO = 557;

const INICIO = Math.atan2(-312.4, 322.5); // ponta do pescoço
const ORELHA: [number, number] = [745.8, 179.6]; // onde o anel vira orelha
const FIM = Math.atan2(ORELHA[1] - CENTRO, ORELHA[0] - CENTRO) + 2 * Math.PI;
export const ARCO = { inicio: INICIO, fim: FIM, comprimento: RAIO * (FIM - INICIO) };

/** Meio do fio depois do anel: orelha, testa, focinho, queixo e ponta. */
export const CAVALO: [number, number][] = [ORELHA, [588, 272], [769, 674.5], [669.5, 722.5], [419, 610], [419, 474]];

/** Contorno exato do trecho do cavalo. Os quatro primeiros pontos acompanham o anel. */
export const CONTORNO: [number, number][] = [
  [684.9, 183.3], [702.4, 132.2], [732.4, 143.7], [766.8, 160.1], [799.6, 179.2],
  [622, 283], [804, 687], [670, 752], [392, 627], [392, 474], [446, 474], [446, 593], [669, 693], [734, 662], [554, 261],
];

const trechos = CAVALO.slice(1).map((b, i) => Math.hypot(b[0] - CAVALO[i][0], b[1] - CAVALO[i][1]));
export const TOTAL = ARCO.comprimento + trechos.reduce((a, b) => a + b, 0);

/** Os 16 splits do brandbook ao longo do fio: corrida comprida, estação curta, respiro entre elas. */
const parte = TOTAL / (8 * 100 + 15 * 15);
export const CORRIDA = 75 * parte;
export const ESTACAO = 25 * parte;
export const RESPIRO = 15 * parte;

/** Distância no fio para um ponto da prova, de 0 a 16. */
export function distancia(t: number) {
  const n = Math.min(15, Math.max(0, Math.floor(t)));
  const f = Math.min(1, Math.max(0, t - n));
  const antes = Math.floor(n / 2) * (CORRIDA + ESTACAO + 2 * RESPIRO) + (n % 2 ? CORRIDA + RESPIRO : 0);
  const tamanho = n % 2 ? ESTACAO : CORRIDA;
  // O respiro é percorrido junto com o split, para o fio nunca parar.
  return antes + f * (tamanho + (n < 15 ? RESPIRO : 0));
}

/** Ponto do fio e a normal para fora do disco (zero dentro do cavalo). */
export function ponto(l: number): { x: number; y: number; nx: number; ny: number } {
  if (l <= ARCO.comprimento) {
    const a = ARCO.inicio + l / RAIO;
    return { x: CENTRO + RAIO * Math.cos(a), y: CENTRO + RAIO * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) };
  }
  let resto = l - ARCO.comprimento;
  const saida = Math.max(0, 1 - resto / 260);
  for (let i = 0; i < trechos.length; i++) {
    if (resto <= trechos[i] || i === trechos.length - 1) {
      const k = Math.min(1, resto / trechos[i]);
      const [a, b] = [CAVALO[i], CAVALO[i + 1]];
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, nx: Math.cos(ARCO.fim) * saida, ny: Math.sin(ARCO.fim) * saida };
    }
    resto -= trechos[i];
  }
  throw new Error("fora do fio");
}
