// Tudo o que é número neste arquivo foi conferido em página pública (hyresult.com e roxlyfe.com) em 28/12/2026.
// Regra do brandbook: se não pode ser conferido por alguém de fora em dois minutos, não entra.

/** Oito corridas e oito estações, na ordem da prova. `bloco` é onde o split aceso para na tela, longe do rosto. */
export const SPLITS = [
  { nome: "Corrida 1", medida: "1.000 m" },
  { nome: "SkiErg", medida: "1.000 m", foto: "skierg", bloco: [0.78, 0.42], quem: "Gabriel Bueno", foco: 0.38 },
  { nome: "Corrida 2", medida: "1.000 m" },
  { nome: "Sled push", medida: "50 m", foto: "sled-push", bloco: [0.83, 0.3], quem: "Gabriel Ladeia", foco: 0.3 },
  { nome: "Corrida 3", medida: "1.000 m" },
  { nome: "Sled pull", medida: "50 m", foto: "sled-pull", bloco: [0.31, 0.74], blocoEmPe: [0.2, 0.62], quem: "Gabriel Bueno", foco: 0.22 },
  { nome: "Corrida 4", medida: "1.000 m" },
  { nome: "Burpee broad jump", medida: "80 m", foto: "burpee", bloco: [0.24, 0.42], quem: "Gabriel Bueno", foco: 0.42 },
  { nome: "Corrida 5", medida: "1.000 m" },
  { nome: "Remo", medida: "1.000 m", foto: "remo", bloco: [0.2, 0.36], quem: "Gabriel Bueno", foco: 0.42 },
  { nome: "Corrida 6", medida: "1.000 m" },
  { nome: "Farmers carry", medida: "200 m", foto: "farmers", bloco: [0.8, 0.3], quem: "Gabriel Ladeia", foco: 0.45 },
  { nome: "Corrida 7", medida: "1.000 m" },
  { nome: "Sandbag lunges", medida: "100 m", foto: "lunges", bloco: [0.79, 0.34], quem: "Luiz Felipe Nunes", foco: 0.24 },
  { nome: "Corrida 8", medida: "1.000 m" },
  { nome: "Wall balls", medida: "100 reps", foto: "wall-balls", bloco: [0.77, 0.52], quem: "Gabriel Ladeia", foco: 0.2 },
] as const;

export type Resultado = {
  prova: string;
  data: string;
  formato: string;
  dupla?: string;
  tempo: string;
  posicao: number;
  largaram: number;
  faixa: string;
  link: string;
  /** Tempo de prova, em segundos, ao fim de cada um dos 16 splits. */
  acumulado: number[];
  /** Posição ao fim de cada split. */
  posicoes: number[];
};

/** Linha de resultado da ficha. O `link` é a página pública onde ela pode ser conferida. */
export type Marca = { valor: string; formato: string; prova: string; nota?: string; link: string };

export type Atleta = {
  chave: string;
  nome: string[];
  /** Tem `/fotos/<chave>-3x4.webp`. Sem ela o atleta aparece na grade como "em breve" e não abre ficha. */
  foto?: boolean;
  /** Tem `/video/atletas/<chave>.mp4`. Sem ele a ficha abre com a primeira foto do álbum. */
  video?: boolean;
  lugar?: string;
  oficio?: string;
  desde?: number;
  instagram?: string;
  frase?: string;
  marcas?: Marca[];
  resultado?: Resultado;
  /** `/fotos/<chave>-1.webp`, `-2`, e assim por diante. `forma` = largura dividida pela altura. */
  album?: { alt: string; forma: number }[];
};

/** Resultado de Gabriel Bueno e Caio Goulart: é a prova que a hero percorre. */
export const PROVA: Resultado = {
  prova: "HYROX São Paulo",
  data: "out 2026",
  formato: "Dupla Open",
  dupla: "Caio Goulart",
  tempo: "59:04",
  posicao: 11,
  largaram: 572,
  faixa: "3º na faixa 25 a 29",
  link: "https://www.hyresult.com/result/LR3MS4JI5A02EC",
  acumulado: [242, 480, 754, 872, 1183, 1354, 1641, 1786, 2034, 2300, 2555, 2658, 2906, 3081, 3331, 3544],
  posicoes: [8, 2, 7, 6, 12, 10, 13, 12, 10, 13, 13, 12, 13, 11, 12, 11],
};
export const PROVA_DUPLA = "Gabriel Bueno e Caio Goulart";

const RIO = "https://roxlyfe.com/hyrox-rio-november-2026/";
const SP_ABRIL = "https://roxlyfe.com/hyrox-sao-paulo-april-2026/";

/** Quem não tem foto liberada entra só com o nome. */
export const TIME: Atleta[] = [
  {
    chave: "derik",
    nome: ["Derik", "Afornali"],
    foto: true,
    video: true,
    marcas: [
      { valor: "1º", formato: "Dupla Pro", prova: "HYROX Rio de Janeiro, nov 2026", nota: "54:46, com Rodrigo Gasparin", link: RIO },
      { valor: "3º", formato: "Individual Pro", prova: "HYROX Rio de Janeiro, nov 2026", link: RIO },
    ],
  },
  {
    chave: "cadu",
    nome: ["Cadu", "Assayag"],
    foto: true,
    video: true,
    oficio: "Fundador do clube",
    marcas: [
      { valor: "1º", formato: "Dupla Pro", prova: "HYROX São Paulo, abr 2026", nota: "56:12, com Bruno Carvalho", link: SP_ABRIL },
      { valor: "1º", formato: "Dupla Pro", prova: "HYROX Fortaleza, fev 2026", link: "https://www.hyresult.com/result/LR3MS4JI472B7E" },
      { valor: "54:50", formato: "Dupla Pro", prova: "HYROX Rio de Janeiro, nov 2026", link: RIO },
    ],
  },
  {
    chave: "bruno",
    nome: ["Bruno", "Carvalho"],
    foto: true,
    video: true,
    marcas: [
      { valor: "1º", formato: "Individual Pro", prova: "HYROX São Paulo, out 2026", nota: "58:41", link: "https://roxlyfe.com/hyrox-sao-paulo/" },
      { valor: "1º", formato: "Dupla Pro", prova: "HYROX São Paulo, abr 2026", nota: "56:12, com Cadu Assayag", link: SP_ABRIL },
    ],
  },
  {
    chave: "bueno",
    nome: ["Gabriel", "Bueno"],
    foto: true,
    video: true,
    lugar: "São Lourenço, MG",
    oficio: "Treinador",
    desde: 2025,
    instagram: "gabrielbueno.coach",
    frase: "Hoje vivo o HYROX dentro e fora das competições.",
    resultado: PROVA,
    album: [
      { alt: "Gabriel Bueno de braço erguido na chegada do HYROX São Paulo", forma: 1.502 },
      { alt: "Gabriel Bueno e Caio Goulart diante do painel com o tempo de 59:04", forma: 0.563 },
      { alt: "Gabriel Bueno correndo na orla, com o fundo borrado pelo movimento", forma: 0.667 },
      { alt: "Gabriel Bueno e Caio Goulart correndo lado a lado em uma estrada", forma: 0.667 },
      { alt: "Retrato de Gabriel Bueno de boné e moletom", forma: 0.803 },
      { alt: "Gabriel Bueno puxando a corda do trenó durante a prova", forma: 0.667 },
      { alt: "Gabriel Bueno de gorro, fazendo sinal de positivo", forma: 0.75 },
    ],
  },
  {
    chave: "ladeia",
    nome: ["Gabriel", "Ladeia"],
    foto: true,
    video: true,
    lugar: "Belém, PA",
    oficio: "Bancário",
    desde: 2025,
    instagram: "gabrielladeia",
    frase: "Constância antes de talento.",
    resultado: {
      prova: "HYROX Rio de Janeiro",
      data: "nov 2026",
      formato: "Individual Pro",
      tempo: "1:08:55",
      posicao: 31,
      largaram: 425,
      faixa: "4º na faixa 35 a 39",
      link: "https://www.hyresult.com/result/LR3MS4JI5C9283",
      acumulado: [209, 484, 720, 887, 1144, 1460, 1716, 1976, 2246, 2517, 2799, 2912, 3202, 3505, 3831, 4135],
      posicoes: [69, 63, 39, 12, 13, 22, 21, 29, 30, 31, 32, 27, 27, 32, 34, 31],
    },
    album: [
      { alt: "Gabriel Ladeia diante do painel com o tempo de 1:08:55", forma: 0.487 },
      { alt: "Gabriel Ladeia de óculos escuros, com a mão na nuca", forma: 0.667 },
      { alt: "Gabriel Ladeia empurrando o trenó no treino", forma: 0.667 },
      { alt: "Gabriel Ladeia correndo à beira-mar, com palmeiras ao fundo", forma: 0.667 },
      { alt: "Gabriel Ladeia no avanço com o saco de areia nos ombros", forma: 0.667 },
      { alt: "Gabriel Ladeia correndo no asfalto, visto de cima", forma: 0.801 },
      { alt: "Gabriel Ladeia com a bola de wall ball", forma: 0.667 },
      { alt: "Gabriel Ladeia correndo de frente em uma avenida", forma: 0.667 },
    ],
  },
  {
    chave: "igor",
    nome: ["Igor", "Rondon"],
    foto: true,
    video: true,
    lugar: "Cuiabá, MT",
    marcas: [
      { valor: "59:24", formato: "Dupla mista", prova: "HYROX Rio de Janeiro, nov 2026", nota: "9º de 1.137 duplas, 2º na faixa 30 a 34", link: "https://www.hyresult.com/result/LR3MS4JI5C9623" },
    ],
  },
  {
    chave: "luiz",
    nome: ["Luiz", "Felipe", "Nunes"],
    foto: true,
    lugar: "Caçador, SC",
    instagram: "luizzfelipenunes",
    frase: "Resiliência!",
    album: [{ alt: "Luiz Felipe Nunes sorrindo no avanço com o saco de areia nos ombros", forma: 0.667 }],
  },
  {
    chave: "machado",
    nome: ["Felipe", "Machado"],
    foto: true,
    lugar: "São Paulo, SP",
    oficio: "Empresário",
    desde: 2025,
    instagram: "felipemachadooooo",
    frase: "Calma, respira, agora mete marcha!",
    resultado: {
      prova: "HYROX Rio de Janeiro",
      data: "nov 2026",
      formato: "Dupla Pro",
      dupla: "Jeisiel Guimarães",
      tempo: "59:51",
      posicao: 29,
      largaram: 300,
      faixa: "3º na faixa 40 a 44",
      link: "https://www.hyresult.com/result/LR3MS4JI5C9510",
      acumulado: [183, 427, 666, 830, 1099, 1327, 1586, 1718, 1995, 2241, 2527, 2628, 2899, 3091, 3376, 3591],
      posicoes: [2, 5, 12, 29, 33, 28, 28, 23, 30, 28, 30, 29, 29, 29, 29, 29],
    },
    marcas: [
      { valor: "3º", formato: "Revezamento misto", prova: "HYROX São Paulo, out 2026", nota: "1:01:38, com Vanessa Aud, Kerline Cardoso e Caíque Saraiva", link: "https://www.hyresult.com/result/LR3MS4JI5A0C6D" },
    ],
    album: [
      { alt: "Felipe Machado empurrando o trenó durante a prova", forma: 0.667 },
      { alt: "Felipe Machado saltando na linha de chegada", forma: 1.525 },
      { alt: "Felipe Machado no SkiErg durante a prova", forma: 0.667 },
      { alt: "Retrato de Felipe Machado de boné e capuz", forma: 0.667 },
      { alt: "Felipe Machado correndo entre as estações da prova", forma: 0.667 },
      { alt: "Felipe Machado correndo no parque, de óculos espelhados", forma: 0.804 },
      { alt: "Felipe Machado de boné para trás, com o letreiro HYROX ao fundo", forma: 0.559 },
      { alt: "Felipe Machado de perfil, no intervalo entre duas estações", forma: 0.667 },
    ],
  },
  { chave: "segantini", nome: ["Eduardo", "Segantini"] },
  { chave: "lino", nome: ["Matheus", "Lino"] },
  { chave: "ralph", nome: ["Ralph"] },
  { chave: "bedin", nome: ["Raphael", "Bedin"] },
  { chave: "marques", nome: ["Renato", "Marques"] },
  { chave: "rodrigo", nome: ["Rodrigo"] },
  { chave: "lisboa", nome: ["Ronald", "Lisboa"] },
];

/** As linhas de resultado de um atleta: a que vem do resultado com os 16 splits e as escritas à mão. */
export function marcasDe({ marcas = [], resultado: r }: Atleta): Marca[] {
  if (!r) return marcas;
  const nota = `${r.posicao}º de ${r.largaram} ${r.dupla ? "duplas" : "atletas"}, ${r.faixa}${r.dupla ? `, com ${r.dupla}` : ""}`;
  return [{ valor: r.tempo, formato: r.formato, prova: `${r.prova}, ${r.data}`, nota, link: r.link }, ...marcas];
}

export const FUNDADORES = [
  { nome: "Yann", foto: "fundador-yann", alt: "Yann de óculos escuros, com a mão aberta para a câmera" },
  { nome: "Cadu", foto: "fundador-cadu", alt: "Cadu sorrindo, com o punho fechado para a câmera" },
  { nome: "Bruno", foto: "fundador-bruno", alt: "Bruno sorrindo, de boné da HTC" },
];

export function relogio(total: number) {
  const t = Math.floor(total);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${String(m).padStart(2, "0")}:${s}`;
}
