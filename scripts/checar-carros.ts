// Verifica se algum carro encosta em outro (e mostra a ordem do comboio ao longo do tempo).
// Uso: npx esbuild scripts/checar-carros.ts --bundle --platform=node --outfile=out/check.cjs --log-level=error && node out/check.cjs <pasta-do-video>
import {simulateLaneDrive} from '../src/lib/drive';

const slug = process.argv[2] ?? 'regras-01-estrada';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const mods: Record<string, any> = {
  'regras-01-estrada': require('../src/videos/regras-01-estrada/roteiro'),
};
const R = mods[slug];
const fps = 30;
const frames = R.DURATION_FRAMES;
const ids = Object.keys(R.CARS);
const poses: Record<string, any[]> = {};
for (const id of ids) poses[id] = simulateLaneDrive(R.CARS[id], fps, frames);

const lat = (id: string, f: number) => {
  const def = R.CARS[id];
  // lateral a partir da posição: distância assinada até o centro
  const p = poses[id][f];
  const u = p.s / def.track.length;
  const c = def.track.pointAt(u, 0);
  const left = def.track.pointAt(u, 1).sub(c);
  return p.position.clone().sub(c).dot(left);
};
let worst = {d: Infinity, a: '', b: '', t: 0, ds: 0, dl: 0};
let problems = 0;
for (let f = 0; f < frames; f++) {
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      const ds = Math.abs(poses[a][f].s - poses[b][f].s);
      const dl = Math.abs(lat(a, f) - lat(b, f));
      if (ds < 4.4 && dl < 1.8) {
        problems++;
        if (problems < 15) console.log(`ENCOSTA t=${(f / fps).toFixed(2)}s ${a}x${b} frente=${ds.toFixed(2)}m lado=${dl.toFixed(2)}m`);
      }
      const score = Math.max(ds - 4.0, 0) + Math.max(dl - 1.7, 0) * 3;
      if (ds < 12 && score < worst.d) worst = {d: score, a, b, t: f / fps, ds, dl};
    }
}
console.log(problems ? `${problems} quadros com carros encostando` : 'OK: nenhum carro encosta em outro');
console.log(`mais perto: ${worst.a}x${worst.b} em t=${worst.t.toFixed(2)}s (frente ${worst.ds.toFixed(2)} m, lado ${worst.dl.toFixed(2)} m)`);
for (const t of [0, 20, 30, 40, 45, 47, 50, 55]) {
  const f = Math.min(frames - 1, t * fps);
  const order = ['A', 'B', 'C', 'D'].map((id) => [id, poses[id][f].s - poses.A[f].s, lat(id, f)] as const).sort((x, y) => y[1] - x[1]);
  console.log(`t=${t}s ` + order.map(([id, d, l]) => `${id}${d >= 0 ? '+' : ''}${d.toFixed(0)}${l > 0 ? 'E' : 'D'}`).join(' '));
}
