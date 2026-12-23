import {
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three';

const level = 0.74;
const swell = (x: number, z: number, time: number) =>
  0.065 * Math.sin(x * 2.51 + z * 1.15 + time * 2.9) +
  0.034 * Math.sin(z * 4.27 - x * 1.5 + time * 2.3) +
  0.017 * Math.cos(x * 5.2 - z * 3.25 + time * 4.5);

// Match the radius of the painted water block in art/kapal.py. Bring waves
// to rest over its rim so the moving surface stays attached to the suitcase.
function seaSurface() {
  const geometry = new PlaneGeometry(9.39, 5.36, 62, 36).rotateX(-Math.PI / 2);
  const pos = geometry.getAttribute('position');
  const weights = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const dz = Math.max(0, Math.abs(pos.getZ(i)) - 2.04);
    const halfWidth = 4.055 + Math.sqrt(Math.max(0, 0.64 ** 2 - dz ** 2));
    const x = pos.getX(i) / 4.695;
    pos.setX(i, x * halfWidth);
    weights[i] = Math.min(1, (1 - Math.abs(x)) * 7, (2.68 - Math.abs(pos.getZ(i))) * 3);
  }
  const sheet = new Mesh(geometry, new MeshStandardMaterial({ color: 0x28bacd, roughness: 0.38 }));
  sheet.name = 'Ombak';
  // Small caps and the ship's wake share a single draw call.
  const caps = 34,
    foam = 36;
  const ripples = new InstancedMesh(
    new SphereGeometry(1, 8, 5),
    new MeshStandardMaterial({ roughness: 0.54 }),
    caps + foam,
  );
  ripples.name = 'Buih';
  ripples.frustumCulled = false;
  const pose = new Object3D();
  for (let i = 0; i < ripples.count; i++) ripples.setColorAt(i, new Color(i < caps ? 0x95e9e4 : 0xf6ffff));
  function paint(i: number, x: number, z: number, w: number, h: number, angle: number, time: number) {
    const edge = Math.min(4.49 - Math.abs(x), 2.46 - Math.abs(z));
    const size = Math.min(1, Math.max(0, edge * 4));
    pose.position.set(x, level + swell(x, z, time) + 0.012, z);
    pose.scale.set(w * size, h * size, h * 1.43 * size);
    pose.rotation.y = angle;
    pose.updateMatrix();
    ripples.setMatrixAt(i, pose.matrix);
  }
  function update(time: number, boat: Group, speed: number, direction: number) {
    for (let i = 0; i < pos.count; i++) {
      const w = weights[i];
      pos.setY(i, level - 0.124 * (1 - w) + w * swell(pos.getX(i), pos.getZ(i), time));
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    for (let i = 0; i < caps; i++) {
      const x = 4.35 - ((i * 2.37 + time * 0.38) % 8.7);
      const z = -2.25 + (i % 6) * 0.865 + 0.141 * Math.sin(i * 1.65 + time);
      const crest = 0.64 + 0.35 * Math.cos(2 * time + i * 1.75);
      paint(i, x, z, crest * 0.29, 0.045 * crest, 0.12 * Math.sin(i), time);
    }
    for (let i = 0; i < foam; i++) {
      const age = ((i >> 1) / (foam / 2) + time * 0.38) % 1;
      const side = i % 2 ? 1 : -1;
      const x = boat.position.x + direction * (1.05 + age * 3.36);
      const z =
        boat.position.z +
        side * (0.65 + 0.55 * age + 0.084 * Math.sin(18 * age)) -
        Math.sin(boat.rotation.y) * direction * 1.45;
      const size = speed * Math.sin(age * Math.PI) ** 0.45;
      paint(caps + i, x, z, 0.32 * size, 0.081 * size, -side * direction * 0.21, time);
    }
    ripples.instanceMatrix.needsUpdate = true;
  }
  return { sheet, ripples, update };
}

export async function makeCruise(load: (name: string) => Promise<Group>, stairs: boolean) {
  const [boat, port] = await Promise.all([load('kapal'), load('pelabuhan')]);
  const root = new Group();
  const sea = seaSurface();
  root.add(port, sea.sheet, sea.ripples, boat);
  const flag = boat.getObjectByName('Bendera')!;
  const buoy = port.getObjectByName('PelampungLaut')!;
  const beacon = port.getObjectByName('LampuSuar')!;
  boat.scale.setScalar(0.935);

  // Mark one tread at a time without tilting the sea or moving the port.
  const marker = new Group();
  if (stairs) {
    marker.name = 'Langkah';
    marker.add(new Mesh(new SphereGeometry(0.121, 16, 10), new MeshStandardMaterial({ color: 0xffb610 })));
    marker.add(
      new Mesh(new TorusGeometry(0.137, 0.027, 8, 20), new MeshStandardMaterial({ color: 0xfff9db })),
    );
    boat.add(marker);
  }
  function place(t: number, _arrival = 0, direction: 'naik' | 'turun' = 'naik', time = t * 7.2) {
    const returning = direction === 'turun';
    const u = stairs ? 0.55 : returning ? 1 - t : t;
    const heading = returning && !stairs ? -1 : 1;
    const x = 1.826 - 3.868 * u;
    const z = 0.694 + 0.643 * u * (2 - u);
    const y = level + 0.7 * swell(x, z, time);
    boat.position.set(x, y, z);
    const course = Math.atan(0.335 * (1 - u)) * Math.min(1, u * 6);
    const pitch = (swell(x + 0.8, z, time) - swell(x - 0.8, z, time)) * 0.46;
    const roll = (swell(x, z - 0.52, time) - swell(x, z + 0.52, time)) * 0.54;
    boat.rotation.set(roll * heading, course + (heading < 0 ? Math.PI : 0), pitch * heading, 'YXZ');
    flag.rotation.y = 0.265 * Math.sin(time * 5.1) + 0.133 * Math.sin(time * 7.9);
    buoy.position.y = level + swell(buoy.position.x, buoy.position.z, time);
    buoy.rotation.z = 0.16 * Math.sin(time * 3);
    beacon.rotation.y = time * 1.62;
    sea.update(time, boat, stairs ? 0 : Math.min(1, Math.sin(t * Math.PI) * 2.3), heading);
    if (stairs) {
      const step = (returning ? 1 - t : t) * 5;
      marker.position.set(
        1.555 - 0.129 * step,
        0.842 + 0.098 * step + 0.151 * Math.abs(Math.sin(step * Math.PI)),
        0.978,
      );
    }
  }
  function taxi(t: number) {
    place(0.36 * t, 0, 'naik', t * 2.1);
  }
  place(0);
  return { root, vehicle: 'kapal' as const, place, taxi, incline: () => {} };
}
