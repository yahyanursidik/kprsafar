import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { Group, Vector3, Mesh, InstancedMesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeRoute, routeCurve } from '../src/lib/route.ts';
import { suitcase } from '../src/lib/suitcase.ts';
import { routes, lines } from '../src/data/trip.ts';

async function model(id: string) {
  const file = await readFile('public/models/' + id + '.glb');
  return (await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '')).scene;
}

test('Tutup berputar pada engsel sebelum isi muncul dan kembali ke posisi asal saat diulang', async () => {
  const shell = await model('koper');
  const track = new Group();
  const rig = suitcase(shell, track);
  const lid = shell.getObjectByName('Engsel')!;
  const tree = shell.getObjectByName('Pohon')!;
  const initial = tree.scale.clone();
  const open = lid.rotation.x;
  for (let i = 0; i < 2; i++) {
    rig.open(0);
    assert.equal(lid.rotation.x, Math.PI / 2);
    assert.equal(track.visible, false);
    assert.equal(tree.visible, false);
    rig.open(0.94);
    assert.ok(lid.rotation.x < Math.PI / 2 && lid.rotation.x > open);
    assert.equal(track.visible, false);
    rig.open(2.05);
    assert.ok(Math.abs(lid.rotation.x - open) < 1e-5);
    assert.ok(track.visible && tree.visible);
    assert.ok(tree.scale.distanceTo(initial) < 1e-6);
  }
});

for (const id of routes) {
  if (id === 'pesawat' || id === 'kapal') continue;
  test(id + ' mengikuti garis tengah dengan roda berputar dan narasi rute sendiri', async () => {
    assert.ok(lines[`rute-${id}`]);
    const route = await makeRoute(id, model);
    const curve = routeCurve(id);
    const points = curve.getSpacedPoints(400);
    const units = route.root.children.filter((child) => child.getObjectByName('Roda'));
    assert.equal(units.length, id === 'kereta' ? 3 : 1);
    const first = units[0];
    const start = first.position.x;
    let last = start;
    for (let i = 1; i <= 20; i++) {
      route.place(i / 20);
      assert.ok(first.position.x < last);
      last = first.position.x;
      for (const unit of units) {
        const wheel = unit.getObjectByName('Roda')!;
        assert.ok(wheel.rotation.z > 0);
        unit.updateMatrix();
        for (const side of [-1, 1]) {
          const contact = new Vector3(side * Math.abs(wheel.position.x), 0, 0).applyMatrix4(unit.matrix);
          const error = Math.min(...points.map((p) => p.distanceTo(contact)));
          assert.ok(error < 0.04, id + ' selisih roda ' + error);
        }
      }
    }
    assert.ok(start - last > 2.8);
    assert.equal(first.getObjectByName('Pintu')?.rotation.y ?? 0, 0);
    route.place(1, 1);
    if (id === 'bus') assert.ok(first.getObjectByName('Pintu')!.rotation.y > 1);
    route.place(0);
    assert.equal(first.position.x, start);
    assert.equal(first.getObjectByName('Roda')!.rotation.z, 0);
  });
}

test('Pesawat berpacu di landasan, terangkat, terbang, dan mendarat', async () => {
  const route = await makeRoute('pesawat', model);
  assert.ok(route.vehicle === 'pesawat');
  const plane = route.root.getObjectByName('Pesawat')!;
  const fan = plane.getObjectByName('Kipas')!;
  const gear = plane.getObjectByName('RodaTarik')!;
  assert.ok(fan && plane.getObjectByName('Kipas_1'));
  assert.ok(!plane.getObjectByName('Baling'));
  const wheel = plane.getObjectByName('Roda')!;
  const windsock = route.root.getObjectByName('KantongAngin')!;
  const y = () => plane.getWorldPosition(new Vector3()).y;
  const runway = y();
  assert.equal(runway, 1.233);
  route.place(0.2);
  assert.equal(y(), runway);
  assert.ok(wheel.rotation.z > 0 && Math.abs(windsock.rotation.y) > 0.01);
  const wheelStart = wheel.rotation.z;
  route.place(0.61);
  const fanStart = fan.rotation.x;
  const air = wheel.rotation.z;
  assert.ok(y() > runway + 0.7 && air > wheelStart && fanStart > 0);
  route.place(1);
  assert.ok(y() > runway + 2 && fan.rotation.x > fanStart);
  assert.equal(wheel.rotation.z, air);
  assert.equal(gear.visible, false);
  assert.equal(fan.rotation.x, plane.getObjectByName('Kipas_1')!.rotation.x);
  const peak = y();
  for (let i = 0; i <= 50; i++) {
    route.place(i / 50, 0, 'turun');
    assert.ok(y() >= runway && y() <= peak);
  }
  assert.equal(y(), runway);
  assert.ok(wheel.rotation.z > 0);
  assert.equal(gear.visible, true);
  assert.equal(gear.position.y, 0);
  route.taxi(0);
  assert.equal(fan.rotation.x, 0);
  assert.equal(y(), runway);
  route.taxi(1);
  assert.equal(y(), runway);
  assert.ok(fan.rotation.x > 0);
});

test('Kapal mengikuti ombak, keluar dari dermaga dan kembali menghadap pelabuhan', async () => {
  const route = await makeRoute('kapal', model);
  assert.ok(route.vehicle === 'kapal');
  const boat = route.root.getObjectByName('Kapal')!.parent!;
  const port = route.root.getObjectByName('Pelabuhan')!;
  const berth = boat.position.clone();
  const fixed = port.position.clone();
  const wave = route.root.getObjectByName('Ombak') as Mesh;
  const foam = route.root.getObjectByName('Buih') as InstancedMesh;
  const vertices = wave.geometry.getAttribute('position');
  const height = vertices.getY(Math.floor(vertices.count / 2));
  const start = foam.instanceMatrix.array.slice();
  const buoy = port.getObjectByName('PelampungLaut')!;
  const initial = buoy.position.y;
  route.place(0.5, 0, 'naik', 3.6);
  assert.notEqual(vertices.getY(Math.floor(vertices.count / 2)), height);
  assert.notEqual(buoy.position.y, initial);
  assert.notDeepEqual(foam.instanceMatrix.array, start);
  assert.ok(boat.position.z > berth.z + 0.34 && boat.position.x < berth.x - 1);
  // A level keel at a wave crest is normal. Check both directions over a full crossing.
  const pitch = [];
  for (let i = 0; i <= 40; i++) {
    route.place(i / 40);
    pitch.push(boat.rotation.z);
    assert.ok(Math.abs(boat.rotation.z) < 0.2 && Math.abs(boat.rotation.x) < 0.2);
  }
  assert.ok(Math.min(...pitch) < -0.01 && Math.max(...pitch) > 0.01);
  route.place(1);
  const sea = boat.position.clone();
  assert.ok(berth.x - sea.x > 3.5);
  route.place(0, 0, 'turun');
  assert.equal(boat.position.x, sea.x);
  assert.ok(Math.cos(boat.rotation.y) < 0);
  route.place(1, 0, 'turun');
  assert.equal(boat.position.x, berth.x);
  assert.equal(boat.position.z, berth.z);
  assert.deepEqual(port.position, fixed);
  route.taxi(0);
  assert.deepEqual(boat.position, berth);
  route.taxi(1);
  assert.ok(boat.position.x < berth.x - 1);
});
test('Penanda tangga mengikuti arah bacaan tanpa mengangkat laut', async () => {
  const route = await makeRoute('kapal', model, true);
  const mark = route.root.getObjectByName('Langkah')!;
  const low = mark.position.y;
  route.place(1);
  const high = mark.position.y;
  assert.ok(high > low + 0.45);
  route.place(0, 0, 'turun');
  assert.equal(mark.position.y, high);
  route.place(1, 0, 'turun');
  assert.equal(mark.position.y, low);
  assert.equal(route.root.rotation.z, 0);
});
test('Berganti ke kapal ketika koper terbuka menyembunyikan sawah sampai rute berganti', async () => {
  const shell = await model('koper');
  const track = new Group();
  const rig = suitcase(shell, track);
  const land = shell.getObjectByName('Lembah')!;
  rig.open(0.25);
  rig.setLandscape('kapal');
  rig.open(1.36);
  rig.open(2.05);
  assert.equal(land.visible, false);
  rig.setLandscape('pesawat');
  assert.equal(land.visible, true);
  rig.setLandscape('kapal');
  assert.equal(land.visible, false);
  rig.setLandscape('kereta');
  assert.equal(land.visible, true);
});
