// Hatch compacto 5 portas no estilo Gol G5/G6 (2008–2016), modelado em código para o estilo "linhas".
// SEM logotipos de marca. Medidas aproximadas do carro real:
//   comprimento 3,90 m · largura 1,66 m · altura 1,46 m · entre-eixos 2,47 m · pneu 175/70 R14
// Coordenadas: +Z frente, +X esquerda, +Y cima, chão em y = 0.
import * as THREE from 'three';

export const G5 = {
  length: 3.9,
  zFront: 1.95,
  zRear: -1.95,
  halfWidth: 0.83,
  frontAxle: 1.17,
  rearAxle: -1.3,
  wheelR: 0.295,
  archR: 0.375,
  track: 0.71, // meia bitola (centro da roda)
};

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ─────────── Formas ao longo do comprimento ───────────
const halfW = (z: number) => {
  let w = G5.halfWidth;
  if (z > 1.15) w -= 0.1 * ((z - 1.15) / 0.8) ** 2;
  if (z < -1.4) w -= 0.06 * ((-1.4 - z) / 0.55) ** 2;
  return w;
};

/** Altura da borda de cima da lataria (capô / linha de cintura / tampa traseira). */
const yTopEdge = (z: number) => {
  if (z >= 0.8) {
    const t = (G5.zFront - z) / (G5.zFront - 0.8); // 0 no bico, 1 na base do para-brisa
    return 0.69 + 0.24 * (1 - (1 - t) ** 2);
  }
  if (z >= -1.55) return 0.93 + 0.075 * ((0.8 - z) / 2.35);
  return 1.005 - 0.03 * clamp01((-1.55 - z) / 0.4);
};

const crownAt = (z: number) => (z > 0.8 ? 0.05 : 0.025);

const yBottom = (z: number) => {
  let y = 0.3;
  if (z > 1.55) y -= 0.08 * clamp01((z - 1.55) / 0.4);
  if (z < -1.6) y -= 0.05 * clamp01((-1.6 - z) / 0.35);
  for (const zc of [G5.frontAxle, G5.rearAxle]) {
    const d = z - zc;
    if (Math.abs(d) < G5.archR) y = Math.max(y, G5.wheelR + Math.sqrt(G5.archR ** 2 - d * d));
  }
  return y;
};

/** Arredondamento do bico e da traseira (seção encolhe nas pontas). */
const endShape = (z: number) => {
  if (z > 1.72) return 1 - clamp01((z - 1.72) / 0.23) ** 2;
  if (z < -1.84) return 1 - clamp01((-1.84 - z) / 0.11) ** 2;
  return 1;
};

// ─────────── Seção da lataria (meio perfil, de baixo/centro até cima/centro) ───────────
type P2 = [number, number];
export const bodySection = (z: number): P2[] => {
  const f = endShape(z);
  let w = halfW(z);
  let top = yTopEdge(z);
  let yb = yBottom(z);
  const mid = 0.45;
  top = mid + (top - mid) * (0.8 + 0.2 * f);
  yb = mid + (yb - mid) * (0.82 + 0.18 * f);
  w *= 0.86 + 0.14 * f;
  const crown = crownAt(z);
  const ysh = top - 0.11;
  return [
    [0, yb + 0.02],
    [0.93 * w, yb],
    [0.985 * w, Math.min(yb + 0.09, ysh - 0.06)],
    [1.0 * w, lerp(yb, ysh, 0.62)],
    [0.99 * w, ysh],
    [0.935 * w, top - 0.028],
    [0.89 * w, top],
    [0.5 * w, top + crown * 0.8],
    [0, top + crown],
  ];
};

/** x da lateral da lataria em certa altura (para desenhar detalhes em cima dela). */
export const sideX = (z: number, y: number) => {
  const s = bodySection(z);
  const side = s.slice(1, 7); // de baixo até a borda de cima
  if (y <= side[0][1]) return side[0][0];
  for (let i = 0; i < side.length - 1; i++) {
    const [x0, y0] = side[i];
    const [x1, y1] = side[i + 1];
    if (y <= y1) return lerp(x0, x1, (y - y0) / (y1 - y0 || 1));
  }
  return side[side.length - 1][0];
};

/** y do topo da lataria em certa distância lateral x. */
export const topY = (z: number, x: number) => {
  const s = bodySection(z);
  const top = s.slice(6); // da borda até o centro (x decrescente)
  const ax = Math.abs(x);
  if (ax >= top[0][0]) return top[0][1];
  for (let i = 0; i < top.length - 1; i++) {
    const [x0, y0] = top[i];
    const [x1, y1] = top[i + 1];
    if (ax >= x1) return lerp(y0, y1, (x0 - ax) / (x0 - x1 || 1));
  }
  return top[top.length - 1][1];
};

const insideBody = (z: number, x: number, y: number) => {
  const s = bodySection(z);
  if (y < s[1][1] || y > topY(z, x)) return false;
  return Math.abs(x) <= sideX(z, y);
};

/** Ponto na frente do carro (procura a superfície vindo de fora). */
export const onFront = (x: number, y: number, out = 0.008) => {
  for (let z = G5.zFront; z > 1.0; z -= 0.003) if (insideBody(z, x, y)) return new THREE.Vector3(x, y, z + out);
  return new THREE.Vector3(x, y, 1.0);
};
export const onRear = (x: number, y: number, out = 0.008) => {
  for (let z = G5.zRear; z < -1.0; z += 0.003) if (insideBody(z, x, y)) return new THREE.Vector3(x, y, z - out);
  return new THREE.Vector3(x, y, -1.0);
};
/** Ponto na lateral. side = 1 esquerda, -1 direita. */
export const onSide = (z: number, y: number, side: 1 | -1, out = 0.007) => new THREE.Vector3(side * (sideX(z, y) + out), y, z);
/** Ponto no capô/teto da lataria. */
export const onTop = (z: number, x: number, out = 0.007) => new THREE.Vector3(x, topY(z, x) + out, z);

// ─────────── Cabine (vidros + teto) ───────────
const Z_WS = 0.82; // base do para-brisa
const Z_ROOF_F = -0.06; // topo do para-brisa
const Z_ROOF_R = -1.4; // fim do teto (aerofólio)
const Z_RG = -1.83; // base do vidro traseiro

const roofY = (z: number) => {
  const yb = yTopEdge(z);
  if (z >= Z_ROOF_F) {
    const t = clamp01((Z_WS - z) / (Z_WS - Z_ROOF_F));
    return lerp(yb + 0.03, 1.455, Math.pow(t, 0.9));
  }
  if (z >= Z_ROOF_R) {
    const t = (Z_ROOF_F - z) / (Z_ROOF_F - Z_ROOF_R);
    return 1.455 - 0.045 * t * t + 0.01 * Math.sin(Math.PI * t);
  }
  const t = clamp01((Z_ROOF_R - z) / (Z_ROOF_R - Z_RG));
  return lerp(1.41, yb + 0.03, Math.pow(t, 1.05));
};

export const cabinSection = (z: number): P2[] => {
  const w = halfW(z);
  const yb = yTopEdge(z);
  const yr = roofY(z);
  const h = yr - yb;
  const x0 = 0.885 * w;
  const y1 = yb + Math.max(0.006, h - 0.075);
  const x1 = x0 - 0.31 * (y1 - yb);
  const x2 = x1 - 0.075 * clamp01(h / 0.3);
  return [
    [x0, yb + 0.002],
    [x1, y1],
    [x2, yr - 0.004],
    [0, yr + 0.022],
  ];
};

/** Ponto no vidro lateral: t = 0 na cintura, 1 no topo da janela. */
export const onGlass = (z: number, t: number, side: 1 | -1, out = 0.007) => {
  const [[x0, y0], [x1, y1]] = cabinSection(z);
  const x = lerp(x0, x1, t);
  const y = lerp(y0, y1, t);
  // normal aproximada da janela (inclinada para dentro)
  return new THREE.Vector3(side * (x + out), y + out * 0.3, z);
};
/** Ponto no para-brisa / vidro traseiro na posição lateral x. */
export const onCabinTop = (z: number, x: number, out = 0.007) => {
  const s = cabinSection(z);
  const top = s.slice(2);
  const ax = Math.abs(x);
  let y = top[top.length - 1][1];
  if (ax >= top[0][0]) y = top[0][1];
  else y = lerp(top[0][1], top[1][1], (top[0][0] - ax) / (top[0][0] || 1));
  return new THREE.Vector3(x, y + out, z);
};
export const CABIN = {Z_WS, Z_ROOF_F, Z_ROOF_R, Z_RG};

// ─────────── Malha por seções (loft) ───────────
const loft = (zs: number[], section: (z: number) => P2[], capEnds: boolean) => {
  const rings: THREE.Vector3[][] = zs.map((z) => {
    const half = section(z);
    const right = half.map(([x, y]) => new THREE.Vector3(x, y, z));
    const left = half
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => new THREE.Vector3(-x, y, z));
    return [...right, ...left];
  });
  const closed = capEnds; // lataria é fechada em volta; cabine é aberta embaixo
  const pos: number[] = [];
  const push = (v: THREE.Vector3) => pos.push(v.x, v.y, v.z);
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    const m = closed ? n : n - 1;
    for (let k = 0; k < m; k++) {
      const k2 = (k + 1) % n;
      push(a[k]);
      push(b[k]);
      push(b[k2]);
      push(a[k]);
      push(b[k2]);
      push(a[k2]);
    }
  }
  if (capEnds) {
    for (const [ring, flip] of [
      [rings[0], true],
      [rings[rings.length - 1], false],
    ] as const) {
      const c = ring.reduce((s, v) => s.add(v), new THREE.Vector3()).divideScalar(ring.length);
      for (let k = 0; k < ring.length; k++) {
        const p = ring[k];
        const q = ring[(k + 1) % ring.length];
        if (flip) {
          push(c);
          push(q);
          push(p);
        } else {
          push(c);
          push(p);
          push(q);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};

const range = (a: number, b: number, step: number) => {
  const out: number[] = [];
  for (let z = a; z < b - 1e-6; z += step) out.push(z);
  out.push(b);
  return out;
};

// ─────────── Linhas de detalhe ───────────
export type Detail = {points: THREE.Vector3[]; closed?: boolean; weight?: number};

const sideDetails = (side: 1 | -1): Detail[] => {
  const d: Detail[] = [];
  const seam = (z: number, y0: number, y1: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const y = lerp(y0, y1, i / 10);
      pts.push(onSide(z, y, side));
    }
    return pts;
  };
  const top = (z: number) => yTopEdge(z) - 0.035;
  // Porta dianteira: frente logo atrás do para-lama, traseira na coluna B
  d.push({points: seam(0.79, yBottom(0.79) + 0.07, top(0.79))});
  d.push({points: seam(-0.22, 0.37, top(-0.22))});
  // Porta traseira: termina logo antes da caixa de roda traseira
  d.push({points: seam(-0.9, yBottom(-0.9) + 0.07, top(-0.9))});
  // Soleira (linha de baixo das portas)
  {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) pts.push(onSide(lerp(0.79, -0.9, i / 12), 0.37, side));
    d.push({points: pts, weight: 0.8});
  }
  // Maçanetas
  for (const z of [-0.06, -0.8]) {
    const y = yTopEdge(z) - 0.13;
    d.push({points: [onSide(z, y, side, 0.012), onSide(z + 0.13, y + 0.005, side, 0.012), onSide(z + 0.13, y - 0.025, side, 0.012), onSide(z, y - 0.03, side, 0.012)], closed: true, weight: 0.8});
  }
  // Janelas (área de vidro): dianteira e traseira separadas pela coluna B
  const win = (z0: number, z1: number, t0 = 0.08, t1 = 0.9) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) pts.push(onGlass(lerp(z0, z1, i / 10), t0, side));
    for (let i = 0; i <= 10; i++) {
      const z = lerp(z1, z0, i / 10);
      // topo acompanha o para-brisa na frente
      const h = roofY(z) - yTopEdge(z);
      const t = Math.min(t1, Math.max(t0 + 0.05, t1 * clamp01((h - 0.04) / 0.36) + (1 - clamp01((h - 0.04) / 0.36)) * t0));
      pts.push(onGlass(z, t, side));
    }
    return {points: pts, closed: true, weight: 0.85};
  };
  d.push(win(0.7, -0.17));
  d.push(win(-0.29, -1.12));
  // Vidro fixo pequeno atrás (quebra-vento traseiro)
  d.push(win(-1.18, -1.42, 0.12, 0.72));
  // Tampinha do tanque (lado direito)
  if (side === -1) {
    const z = -1.5;
    const y = 0.82;
    d.push({points: [onSide(z, y, side), onSide(z - 0.15, y, side), onSide(z - 0.15, y - 0.12, side), onSide(z, y - 0.12, side)], closed: true, weight: 0.7});
  }
  // Pisca lateral no para-lama
  d.push({points: [onSide(1.0, 0.8, side, 0.01), onSide(0.93, 0.805, side, 0.01)], weight: 0.9});
  return d;
};

const frontDetails = (): Detail[] => {
  const d: Detail[] = [];
  const poly = (pts: [number, number][], closed = true, weight = 0.85) => d.push({points: pts.map(([x, y]) => onFront(x, y)), closed, weight});
  for (const s of [1, -1]) {
    // Farol grande, puxado para trás (o contorno "dobra" o canto do bico sozinho)
    const head: THREE.Vector3[] = (
      [
        [0.27, 0.64],
        [0.4, 0.68],
        [0.55, 0.715],
        [0.68, 0.74],
        [0.76, 0.735],
        [0.8, 0.69],
        [0.79, 0.6],
        [0.68, 0.565],
        [0.5, 0.565],
        [0.34, 0.58],
        [0.27, 0.6],
      ] as [number, number][]
    ).map(([x, y]) => onFront(s * x, y));
    d.push({points: head, closed: true});
    // lente interna (projetor)
    const ring: THREE.Vector3[] = [];
    for (let a = 0; a < 14; a++) {
      const ang = (a / 14) * Math.PI * 2;
      ring.push(onFront(s * (0.62 + Math.cos(ang) * 0.05), 0.64 + Math.sin(ang) * 0.04));
    }
    d.push({points: ring, closed: true, weight: 0.7});
    // farol de neblina
    const fog: THREE.Vector3[] = [];
    for (let a = 0; a < 14; a++) {
      const ang = (a / 14) * Math.PI * 2;
      fog.push(onFront(s * (0.56 + Math.cos(ang) * 0.055), 0.34 + Math.sin(ang) * 0.04));
    }
    d.push({points: fog, closed: true, weight: 0.7});
  }
  // Grade superior fina entre os faróis
  poly([
    [0.31, 0.655],
    [-0.31, 0.655],
    [-0.3, 0.6],
    [0.3, 0.6],
  ]);
  poly(
    [
      [0.29, 0.628],
      [-0.29, 0.628],
    ],
    false,
    0.6,
  );
  // Linha do para-choque
  poly(
    [
      [0.66, 0.53],
      [0.3, 0.54],
      [-0.3, 0.54],
      [-0.66, 0.53],
    ],
    false,
  );
  // Grade inferior (trapézio largo)
  poly([
    [0.44, 0.47],
    [-0.44, 0.47],
    [-0.36, 0.28],
    [0.36, 0.28],
  ]);
  for (const y of [0.42, 0.375, 0.33]) {
    const k = (0.47 - y) / 0.19;
    poly(
      [
        [0.44 - 0.08 * k, y],
        [-0.44 + 0.08 * k, y],
      ],
      false,
      0.55,
    );
  }
  // Placa
  poly([
    [0.2, 0.5],
    [-0.2, 0.5],
    [-0.2, 0.43],
    [0.2, 0.43],
  ]);
  return d;
};

const hoodDetails = (): Detail[] => {
  const d: Detail[] = [];
  for (const s of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const z = lerp(1.7, 0.86, i / 12);
      pts.push(onTop(z, s * lerp(0.3, 0.42, i / 12), 0.006));
    }
    d.push({points: pts, weight: 0.7});
  }
  // Limpadores
  for (const x of [0.12, -0.5]) {
    d.push({points: [onCabinTop(0.77, x), onCabinTop(0.74, x + 0.44)], weight: 0.6});
  }
  return d;
};

const rearDetails = (): Detail[] => {
  const d: Detail[] = [];
  const poly = (pts: [number, number][], closed = true, weight = 0.85) => d.push({points: pts.map(([x, y]) => onRear(x, y)), closed, weight});
  for (const s of [1, -1]) {
    // Lanterna vertical no canto, contornando para a lateral
    const tail: THREE.Vector3[] = [
      onRear(s * 0.5, 0.97),
      onRear(s * 0.5, 0.74),
      onRear(s * 0.58, 0.72),
      onSide(-1.82, 0.72, s as 1 | -1, 0.01),
      onSide(-1.72, 0.8, s as 1 | -1, 0.01),
      onSide(-1.66, 0.95, s as 1 | -1, 0.01),
      onSide(-1.62, yTopEdge(-1.62) - 0.03, s as 1 | -1, 0.01),
    ];
    d.push({points: tail, closed: true});
    d.push({points: [onRear(s * 0.53, 0.86), onRear(s * 0.66, 0.86)], weight: 0.6});
  }
  // Recorte da tampa traseira
  poly(
    [
      [0.47, 0.98],
      [0.47, 0.6],
      [-0.47, 0.6],
      [-0.47, 0.98],
    ],
    false,
  );
  // Rebaixo da placa
  poly([
    [0.24, 0.78],
    [-0.24, 0.78],
    [-0.22, 0.63],
    [0.22, 0.63],
  ]);
  // Linha do para-choque traseiro
  poly(
    [
      [0.7, 0.55],
      [-0.7, 0.55],
    ],
    false,
  );
  poly(
    [
      [0.55, 0.32],
      [-0.55, 0.32],
    ],
    false,
    0.6,
  );
  // Limpador traseiro
  d.push({points: [onCabinTop(-1.62, 0.0, 0.01), onCabinTop(-1.45, 0.42, 0.01)], weight: 0.7});
  return d;
};


// Linhas de estilo exatas (seguem a superfície) — no lugar de vincos "adivinhados" pelo ângulo.
const featureLines = (): Detail[] => {
  const d: Detail[] = [];
  const zs = range(G5.zRear, G5.zFront, 0.025);
  const along = (idx: number, side: 1 | -1, out: [number, number], zFilter?: (z: number) => boolean, weight = 1) => {
    let cur: THREE.Vector3[] = [];
    for (const z of zs) {
      if (zFilter && !zFilter(z)) {
        if (cur.length > 1) d.push({points: cur, weight});
        cur = [];
        continue;
      }
      const [x, y] = bodySection(z)[idx];
      cur.push(new THREE.Vector3(side * (x + out[0]), y + out[1], z));
    }
    if (cur.length > 1) d.push({points: cur, weight});
  };
  for (const side of [1, -1] as const) {
    along(1, side, [0.004, -0.004]); // borda de baixo (contorna as caixas de roda)
    along(4, side, [0.006, 0], undefined, 0.9); // vinco lateral
    along(6, side, [0.004, 0.006]); // borda do capô / cintura
    // cabine: topo da janela e calha do teto
    const cz = range(Z_RG, Z_WS, 0.025);
    for (const [idx, out, w] of [
      [1, [0.006, 0.004], 1],
      [2, [0.004, 0.007], 0.9],
    ] as const) {
      d.push({
        points: cz.map((z) => {
          const [x, y] = cabinSection(z)[idx];
          return new THREE.Vector3(side * (x + out[0]), y + out[1], z);
        }),
        weight: w,
      });
    }
  }
  // Travessas: topo do para-brisa e topo do vidro traseiro
  for (const z of [Z_ROOF_F, Z_ROOF_R]) {
    const sec = cabinSection(z);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const x = lerp(sec[2][0], -sec[2][0], i / 16);
      pts.push(onCabinTop(z, x, 0.008));
    }
    d.push({points: pts});
  }
  // Contorno do para-choque dianteiro e traseiro (anel da ponta)
  for (const z of [G5.zFront - 0.005, G5.zRear + 0.005]) {
    const half = bodySection(z);
    const ring = [...half.map(([x, y]) => new THREE.Vector3(x, y, z)), ...half.slice(1, -1).reverse().map(([x, y]) => new THREE.Vector3(-x, y, z))];
    const c = ring.reduce((a, v) => a.add(v), new THREE.Vector3()).divideScalar(ring.length);
    d.push({points: ring.map((v) => v.clone().lerp(c, -0.002).setZ(z + Math.sign(z) * 0.006)), closed: true, weight: 0.9});
  }
  return d;
};

// ─────────── Rodas ───────────
const tireGeometry = () => {
  const r = G5.wheelR;
  const prof = [
    [0.19, -0.088],
    [0.255, -0.093],
    [0.284, -0.084],
    [r, -0.058],
    [r, 0.058],
    [0.284, 0.084],
    [0.255, 0.093],
    [0.19, 0.088],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  const g = new THREE.LatheGeometry(prof, 30);
  g.rotateZ(Math.PI / 2); // eixo da roda em X
  return g;
};

/** Desenho da roda de liga (5 raios duplos) na face externa. sign = lado da face (+1 / -1 em X). */
export const rimDetails = (sign: number): Detail[] => {
  const x = sign * 0.075;
  const d: Detail[] = [];
  const circle = (r: number, n = 24) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pts.push(new THREE.Vector3(x, Math.sin(a) * r, Math.cos(a) * r));
    }
    return pts;
  };
  d.push({points: circle(0.172), closed: true, weight: 0.8});
  d.push({points: circle(0.055, 12), closed: true, weight: 0.7});
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    for (const off of [-0.11, 0.11]) {
      d.push({
        points: [
          new THREE.Vector3(x, Math.sin(a + off * 0.9) * 0.06, Math.cos(a + off * 0.9) * 0.06),
          new THREE.Vector3(x, Math.sin(a + off * 0.42) * 0.168, Math.cos(a + off * 0.42) * 0.168),
        ],
        weight: 0.7,
      });
    }
  }
  return d;
};

// ─────────── Montagem ───────────
export type HatchGeometry = {
  body: THREE.BufferGeometry;
  cabin: THREE.BufferGeometry;
  mirror: THREE.BufferGeometry;
  tire: THREE.BufferGeometry;
  rimDisc: THREE.BufferGeometry;
  details: Detail[];
  wheels: {x: number; z: number; front: boolean}[];
  wheelR: number;
  mirrors: {position: [number, number, number]; side: 1 | -1}[];
};

let cached: HatchGeometry | null = null;

export const buildHatchG5 = (): HatchGeometry => {
  if (cached) return cached;
  const bodyZs = [...range(G5.zRear, G5.zFront, 0.03)].sort((a, b) => a - b);
  // amostras extras nas pontas arredondadas
  for (const z of [1.88, 1.91, 1.93, 1.94, -1.9, -1.92, -1.935, -1.945]) bodyZs.push(z);
  bodyZs.sort((a, b) => a - b);
  const body = loft(bodyZs, bodySection, true);
  const cabinZs = range(Z_RG, Z_WS, 0.03).concat([Z_ROOF_F, Z_ROOF_R]).sort((a, b) => a - b);
  const cabin = loft(cabinZs, cabinSection, false);

  // Retrovisor: casca com frente arredondada
  const mShape = new THREE.Shape();
  mShape.moveTo(-0.02, 0.01);
  mShape.lineTo(0.15, 0.0);
  mShape.quadraticCurveTo(0.175, 0.045, 0.15, 0.1);
  mShape.lineTo(0.0, 0.095);
  mShape.closePath();
  const mirror = new THREE.ExtrudeGeometry(mShape, {depth: 0.07, bevelEnabled: false, curveSegments: 4});
  mirror.translate(0, 0, -0.035);

  const tire = tireGeometry();
  const rimDisc = new THREE.CircleGeometry(0.19, 30);
  rimDisc.rotateY(Math.PI / 2);

  const details = [...featureLines(), ...sideDetails(1), ...sideDetails(-1), ...frontDetails(), ...rearDetails(), ...hoodDetails()];

  const wheels = [
    {x: G5.track, z: G5.frontAxle, front: true},
    {x: -G5.track, z: G5.frontAxle, front: true},
    {x: G5.track, z: G5.rearAxle, front: false},
    {x: -G5.track, z: G5.rearAxle, front: false},
  ];
  const mY = yTopEdge(0.66) - 0.015;
  const mirrors: HatchGeometry['mirrors'] = [
    {position: [sideX(0.66, mY) - 0.03, mY, 0.66], side: 1},
    {position: [-sideX(0.66, mY) + 0.03, mY, 0.66], side: -1},
  ];
  cached = {body, cabin, mirror, tire, rimDisc, details, wheels, wheelR: G5.wheelR, mirrors};
  return cached;
};
