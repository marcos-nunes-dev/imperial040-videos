// ─────────────────────────────────────────────────────────────
// IDENTIDADE VISUAL — Imperial 040
// Toda cor, tamanho e margem do projeto sai daqui. Não use cores soltas.
// ─────────────────────────────────────────────────────────────

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
} as const;

export const COLORS = {
  bg: '#0D0D0D', // fundo
  line: '#F2F2F2', // arestas brancas (carro certo, cenário)
  lineDim: '#8C8C8C', // arestas secundárias / cenário distante
  trackEdge: '#BDBDBD', // bordas da pista (cinza-claro)
  right: '#B5E01A', // verde-limão = CERTO
  wrong: '#FF5038', // vermelho = ERRADO
  hazard: '#FFB020', // âmbar = SÓ o pisca-alerta piscando (sinal real do carro)
  wrongFill: '#3A1410', // preenchimento do carro errado (parece translúcido e esconde linhas de trás)
  text: '#FFFFFF',
  captionBox: 'rgba(0,0,0,0.62)',
} as const;

// Espessura das linhas 3D, em pixels do vídeo final (1080x1920).
export const LINE = {
  car: 2.4,
  carWrong: 2.4,
  scenery: 1.8,
  sceneryFar: 1.4,
  trackEdge: 2.2,
} as const;

// Áreas seguras (px). Fora delas ficam os botões/legendas do Instagram e TikTok.
// Textos importantes SEMPRE dentro de SAFE.
export const SAFE = {
  top: 260, // barra superior (Reels/TikTok)
  bottom: 440, // legenda do post + botões de baixo
  left: 72,
  right: 170, // coluna de curtir/comentar/compartilhar
} as const;

// Posições fixas das camadas de texto (y em px a partir do topo)
export const LAYOUT = {
  titleY: 330, // topo dos títulos / selos de passo
  stampY: 560, // carimbos de impacto
  captionCenterY: 1300, // centro da legenda (2 linhas)
  brandY: 1920 - 250, // logo no rodapé (pequena, fixa)
} as const;

// Ângulo (graus) acima do qual uma aresta é desenhada. Maior = menos linhas.
export const EDGE_THRESHOLD = {
  car: 26,
  scenery: 30,
  tires: 40,
} as const;

// Distância (m) em que o cenário some no fundo (neblina com a cor do fundo).
export const FOG = {near: 35, far: 140} as const;
