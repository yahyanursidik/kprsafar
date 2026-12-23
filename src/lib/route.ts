import {
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Object3D,
} from 'three';
import { makeCruise } from './sea.ts';
import type { Vehicle } from '../data/trip';

// Blender exports the nose along -X. Distances below are in the model's local units.
const specs = {
  kereta: { scale: 0.735, axle: 0.811, radius: 0.174, front: 1.68, back: 6.62 },
  mobil: { scale: 0.79, axle: 1.014, radius: 0.351, front: 1.7, back: 1.65 },
  motor: { scale: 0.88, axle: 0.921, radius: 0.36, front: 1.35, back: 1.33 },
  bus: { scale: 0.71, axle: 1.31, radius: 0.322, front: 2.38, back: 2.31 },
};

export function routeCurve(vehicle: Exclude<Vehicle, 'pesawat' | 'kapal'>) {
  if (vehicle === 'kereta') {
    // Same centre line and rail height as crossing() in art/koper.py.
    return new CatmullRomCurve3(
      Array.from({ length: 41 }, (_, i) => {
        const x = (i - 20) * 0.23;
        return new Vector3(x, 1.254, 1.207 - 0.043 * x * x);
      }),
    );
  }
  const bends = {
    mobil: [0.29, 0.8, 1.39, 1.57, 1.08, 0.52, 0.36],
    motor: [0.42, 0.65, 1.41, 1.23, 0.58, 0.72, 0.47],
    bus: [0.43, 0.83, 1.17, 1.32, 1.28, 0.96, 0.48],
  };
  return new CatmullRomCurve3(bends[vehicle].map((z, i) => new Vector3((i - 3) * 1.47, 1.19, z)));
}

// Sweep a painted wooden deck along the very same curve the axles will follow.
function road(curve: CatmullRomCurve3, vehicle: Vehicle) {
  const group = new Group();
  const half = vehicle === 'motor' ? 0.58 : 0.82;
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const steps = 96;
  const samples = curve.getSpacedPoints(steps).map((p, i) => {
    const tangent = curve.getTangentAt(i / steps);
    return { p, lateral: new Vector3(-tangent.z, 0, tangent.x) };
  });
  function band(from: number, height: number, to: number, endHeight: number, tint: number, dashed = false) {
    const color = new Color(tint);
    const first = vertices.length / 3;
    samples.forEach(({ p, lateral }, i) => {
      const a = p.clone().addScaledVector(lateral, from);
      const b = p.clone().addScaledVector(lateral, to);
      vertices.push(a.x, a.y + height, a.z, b.x, b.y + endHeight, b.z);
      colors.push(color.r, color.g, color.b, color.r, color.g, color.b);
      const j = first + i * 2;
      if (i < steps && (!dashed || i % 8 < 4)) indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
    });
  }
  const trim = vehicle === 'bus' ? 0xdd6742 : vehicle === 'mobil' ? 0xd29750 : 0x248780;
  band(-half, 0, half, 0, 0x62616a);
  band(-0.036, 0.009, 0.036, 0.009, 0xffe8aa, true);
  band(-half, -0.19, -half, 0, trim);
  band(half, 0, half, -0.19, trim);
  band(half, -0.19, -half, -0.19, 0xb67339);
  for (const side of [-half, half]) {
    const edge = side * 0.9;
    band(edge - 0.04, 0.013, edge + 0.04, 0.013, 0xfff5d5);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  group.add(new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true })));
  return group;
}

// With the deck reflected for uphill travel, the local Z rotation counteracts its tilt.
// Keep each pier vertical and its foot inside the valley as the slope changes.
function supports(root: Group, curve: CatmullRomCurve3, vehicle: Vehicle, hill: boolean) {
  const train = vehicle === 'kereta';
  const width = train ? 0.78 : vehicle === 'motor' ? 0.85 : 1.22;
  const block = new BoxGeometry(0.32, 1, width).translate(0, -0.5, 0);
  const wood = new MeshStandardMaterial({ color: train ? 0xbd532e : 0xe6ab67 });
  const piers = (
    train ? [0.07, 0.15, 0.33, 0.5, 0.67, 0.85, 0.93] : [0.065, 0.26, 0.41, 0.59, 0.74, 0.935]
  ).map((u) => {
    const pier = new Mesh(block, wood);
    pier.position.copy(curve.getPointAt(u));
    pier.position.y = train && u >= 0.15 && u <= 0.85 ? 0.256 : 1.037;
    root.add(pier);
    return pier;
  });
  return (angle: number) => {
    for (const pier of piers) {
      const { x, y } = pier.position;
      const height = (hill ? 0.56 : 0) + Math.cos(angle) * y - Math.sin(angle) * x - 0.16;
      pier.rotation.z = angle;
      pier.visible = height > 0;
      pier.scale.y = Math.max(height, 0.001);
    }
  };
}

type Loader = (name: string) => Promise<Group>;
type Direction = 'naik' | 'turun';
const runwayHeight = 1.233;
const smooth = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

async function makeFlight(load: Loader) {
  const [plane, field] = await Promise.all([load('pesawat'), load('bandara')]);
  const root = new Group();
  root.add(field, plane);
  const gear = plane.getObjectByName('RodaTarik')!;
  const fans: Object3D[] = [];
  const flag = field.getObjectByName('KantongAngin')!;
  const wheels: Object3D[] = [];
  plane.traverse((part) => {
    if (part.name.startsWith('Kipas')) fans.push(part);
    if (part !== gear && part.name.startsWith('Roda')) wheels.push(part);
  });
  const scale = 0.773;
  plane.scale.setScalar(scale);
  // Pivot about the main wheels on rotation. Stow the gear only once airborne.
  function place(t: number, _arrival = 0, direction: Direction = 'naik') {
    const landing = direction === 'turun';
    const climb = landing ? 1 - t : t;
    const lift = smooth((climb - 0.315) / 0.655);
    const rotation = smooth((climb - 0.24) / 0.25);
    const bank = Math.sin(Math.PI * lift);
    const pitch = landing ? 0.049 * rotation - 0.184 * bank : rotation * (0.238 - 0.104 * lift);
    const clearance = 0.452 * scale * Math.max(0, Math.sin(pitch));
    plane.position.set(1.99 - 3.98 * t, runwayHeight + 2.89 * lift + clearance, 1.24 + 0.465 * lift);
    plane.rotation.set(-0.129 * bank, (landing ? -0.125 : 0.125) * lift, -pitch, 'YXZ');
    const retract = smooth((climb - 0.41) / 0.24);
    gear.position.y = 0.64 * retract;
    gear.scale.z = 1 - 0.68 * retract;
    gear.visible = retract < 1;
    for (const fan of fans) fan.rotation.x = 2 * Math.PI * 4.63 * t;
    const groundTravel = landing ? Math.max(0, t - 0.685) : Math.min(t, 0.365);
    for (const wheel of wheels) {
      const radius = wheel.position.y * scale;
      wheel.rotation.z = (3.98 * groundTravel) / radius;
    }
    flag.rotation.y = -0.13 * Math.sin(t * Math.PI * 6);
    flag.rotation.z = 0.26 * Math.sin(t * Math.PI * 4);
  }
  function taxi(t: number) {
    place((0.89 / 3.98) * t);
    plane.position.x = 0.24 - 0.89 * t;
    for (const fan of fans) fan.rotation.x = 2.7 * Math.PI * t;
  }
  place(0);
  return { root, place, taxi, vehicle: 'pesawat' as const, incline: () => {} };
}

export async function makeRoute(vehicle: Vehicle, load: Loader, hill = false) {
  if (vehicle === 'pesawat') return makeFlight(load);
  if (vehicle === 'kapal') return makeCruise(load, hill);
  const train = vehicle === 'kereta';
  const landmark = { kereta: 'sinyal', mobil: 'kebun-teh', motor: null, bus: 'halte' }[vehicle];
  const [car, coach, rail, scenery] = await Promise.all([
    load(vehicle),
    train ? load('gerbong') : null,
    train ? load('rel') : null,
    landmark && !hill ? load(landmark) : null,
  ]);
  const curve = routeCurve(vehicle);
  const root = new Group();
  root.add(rail ?? road(curve, vehicle));
  if (scenery) root.add(scenery);
  const incline = supports(root, curve, vehicle, hill);
  incline(0);
  const { scale, axle, radius, front, back } = specs[vehicle];
  const length = curve.getLength();
  const start = length - back * scale - 0.06;
  const travel = start - front * scale - 0.06;
  const point = (s: number) => curve.getPointAt(s / length);
  const stand = car.getObjectByName('Standar');
  if (stand) stand.visible = false;
  const units = (coach ? [car, coach, coach.clone()] : [car]).map((model, i) => {
    model.scale.setScalar(scale);
    root.add(model);
    const wheels: Object3D[] = [];
    model.traverse((part) => {
      if (!part.name.startsWith('Roda')) return;
      if (train) part.position.z /= scale;
      wheels.push(part);
    });
    return { model, wheels, offset: [0, 2.77, 5.39][i] * scale, halfAxle: (i ? 0.714 : axle) * scale };
  });
  const door = car.getObjectByName('Pintu');
  function place(progress: number, arrival = 0) {
    const travelled = progress * travel;
    for (const { model, wheels, offset, halfAxle } of units) {
      const s = start + offset - travelled;
      const a = point(s - halfAxle);
      const b = point(s + halfAxle);
      model.position.lerpVectors(a, b, 0.5);
      model.rotation.y = Math.atan2(a.z - b.z, b.x - a.x);
      if (vehicle === 'motor') {
        const bend = point(s).z - model.position.z;
        model.rotation.x = -bend * 1.2 * Math.sin(progress * Math.PI);
      }
      for (const wheel of wheels) wheel.rotation.z = travelled / (radius * scale);
    }
    if (door) door.rotation.y = arrival * 1.18;
  }
  place(0);
  return { root, place, vehicle, incline };
}
