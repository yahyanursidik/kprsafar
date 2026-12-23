import { MathUtils, type Object3D } from 'three';
import type { Vehicle } from '../data/trip';

const ramp = (n: number) => MathUtils.clamp(n, 0, 1);
export const ease = (n: number) => 0.5 - 0.5 * Math.cos(Math.PI * ramp(n));
function spring(t: number, strength = 1.24) {
  const x = ramp(t) - 1;
  return 1 + (strength + 1) * x * x * x + strength * x * x;
}

export function suitcase(model: Object3D, tracks: Object3D) {
  const hinge = model.getObjectByName('Engsel')!;
  const openAngle = hinge.rotation.x;
  const valley = model.getObjectByName('Lembah')!;
  const clouds: { part: Object3D; x: number }[] = [];
  const trees: { part: Object3D; z: number; start: number }[] = [];
  let landscape: 'land' | 'pesawat' | 'kapal' = 'land';
  let time = Infinity;
  function setLandscape(vehicle?: Vehicle) {
    landscape = vehicle === 'pesawat' || vehicle === 'kapal' ? vehicle : 'land';
    valley.visible = landscape !== 'kapal' && time > 0.81;
    for (const { part, start } of trees) {
      if (part.position.z > 0) part.visible = landscape !== 'pesawat' && time > start;
    }
  }
  const pieces: { part: Object3D; start: number; scale: typeof model.scale }[] = [];
  model.traverse((part) => {
    let start: number;
    if (part.name.startsWith('Pohon')) {
      start = 1.13 + (part.position.x + 4.3) * 0.041;
      trees.push({ part, z: part.rotation.z, start });
    } else if (part.name.startsWith('Rumah')) start = 1.29 + (part.position.x + 3) * 0.028;
    else if (part.name.startsWith('Awan')) {
      start = 0.87 + (part.position.x + 3) * 0.035;
      clouds.push({ part, x: part.position.x });
    } else if (part.name === 'Matahari') start = 1.16;
    else if (part.name === 'Pegunungan') start = 0.79;
    else return;
    pieces.push({ part, start, scale: part.scale.clone() });
  });
  function open(seconds: number) {
    time = seconds;
    const uncover = ease((seconds - 0.23) / 1.25);
    const settle = 0.038 * Math.sin(Math.PI * ramp((seconds - 1.3) / 0.43));
    hinge.rotation.x = MathUtils.lerp(Math.PI / 2, openAngle, uncover) - settle;
    hinge.position.y = 0.48 * (1 - ease((seconds - 0.36) / 0.74));
    const rise = ease((seconds - 0.81) / 0.53);
    valley.visible = landscape !== 'kapal' && rise > 0;
    valley.scale.y = Math.max(0.001, rise);
    tracks.visible = seconds > 1.24;
    tracks.scale.y = Math.max(0.001, spring((seconds - 1.24) / 0.63, 0.77));
    for (const { part, start, scale } of pieces) {
      part.visible =
        seconds > start && !(landscape === 'pesawat' && part.name.startsWith('Pohon') && part.position.z > 0);
      part.scale.copy(scale).multiplyScalar(Math.max(0.001, spring((seconds - start) / 0.55)));
    }
    return MathUtils.lerp(-0.15, 2.2, ease((seconds - 0.44) / 1.0));
  }
  function breeze(t: number) {
    const wind = Math.sin(Math.PI * t);
    clouds.forEach(({ part, x }, i) => (part.position.x = x + wind * (0.16 + i * 0.049)));
    trees.forEach(
      ({ part, z }, i) => (part.rotation.z = z + 0.039 * wind * Math.sin(3 * Math.PI * t + i * 0.51)),
    );
  }
  return { open, breeze, setLandscape };
}
