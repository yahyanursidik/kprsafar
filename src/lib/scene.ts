import {
  Scene,
  OrthographicCamera,
  WebGLRenderer,
  HemisphereLight,
  DirectionalLight,
  PCFShadowMap,
  Group,
  Mesh,
  InstancedMesh,
  Raycaster,
  Vector2,
  Vector3,
  type Object3D,
  type Material,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { reduced } from './state';
import { pauseTravelSound, quiet, soundEffect } from './audio';
import { setting, type Vehicle, type Stage } from '../data/trip';
import { makeRoute } from './route';
import { ease, suitcase } from './suitcase';
import { createMotion } from './motion';

function disposeMeshes(group: Object3D) {
  group.traverse((o) => {
    if (o instanceof Mesh) {
      if (o instanceof InstancedMesh) o.dispose();
      o.geometry.dispose();
      const materials: Material[] = Array.isArray(o.material) ? o.material : [o.material];
      materials.forEach((m) => m.dispose());
    }
  });
}
function shadows(group: Object3D) {
  group.traverse((o) => {
    if (o instanceof Mesh) o.receiveShadow = o.castShadow = true;
  });
}
export async function init(figure: HTMLElement, fallback: () => void) {
  const container = figure.querySelector<HTMLElement>('.model')!;
  const { model: vehicle, stage } = figure.dataset as { model: Vehicle; stage?: Stage };
  const train = vehicle === 'kereta';
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  if (!context) throw Error('WebGL 2 tidak tersedia.');
  const backdrop = setting(vehicle, stage);
  const picker = figure.hasAttribute('data-picker');
  const travelling = !figure.hasAttribute('data-home') && !backdrop;
  const separateRoute = vehicle === 'pesawat' || vehicle === 'kapal';
  const parkedRoute = separateRoute && !travelling && (!backdrop || stage === 'kendaraan');
  const showCar = !travelling && !parkedRoute && (!backdrop || stage === 'kendaraan');
  const showTrack = showCar && backdrop !== 'kebun' && backdrop !== 'halaman';
  const loader = new GLTFLoader();
  const load = async (id: string) => (await loader.loadAsync('/models/' + id + '.glb')).scene;
  const [caseModel, bridge, car, coach, props, initialRoute] = await Promise.all([
    load('koper'),
    showTrack ? load(train ? 'rel' : 'jalan') : null,
    showCar ? load(vehicle) : null,
    showCar && train ? load('gerbong') : null,
    backdrop && !parkedRoute ? load(backdrop) : null,
    travelling || parkedRoute ? makeRoute(vehicle, load, stage === 'bukit') : null,
  ]);
  const scene = new Scene();
  const world = new Group();
  const camera = new OrthographicCamera(-6.24, 6.24, 5.4444, -5.4444, 0.1, 72);
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const touch = matchMedia('(pointer: coarse)').matches;
  let pixelRatio = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  canvas.setAttribute('aria-hidden', 'true');
  const sun = new DirectionalLight(0xffeed9, 2.17);
  sun.position.set(-5, 10, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, bottom: -8, top: 8, near: 1, far: 30 });
  const shadowSize = touch ? 512 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.normalBias = 0.022;
  sun.shadow.bias = -0.0004;
  const rim = new DirectionalLight(0xfff4da, 1.23);
  rim.position.set(4, 5, -3);
  scene.add(world, sun, rim, new HemisphereLight(0xfff8ea, 0xffddcc, 1.81));
  const vehicles: Group[] = car ? (coach ? [car, coach, coach.clone(true)] : [car]) : [];
  const path = new Group();
  world.add(caseModel, path);
  if (props) world.add(props);
  if (bridge) path.add(bridge);
  for (const unit of vehicles) path.add(unit);
  const paper = suitcase(caseModel, path);
  paper.setLandscape(initialRoute?.vehicle);
  let route = initialRoute;
  if (route) path.add(route.root);
  if (vehicle !== 'kapal' && (stage === 'bukit' || stage === 'pulang')) path.scale.x = -1;
  if (stage === 'bukit' && !separateRoute) path.position.y = 0.56;
  const wheels: Object3D[] = [];
  for (const model of vehicles)
    model.traverse((o) => {
      if (o.name.startsWith('Roda')) wheels.push(o);
    });
  shadows(world);
  const door = world.getObjectByName('Pintu');
  const buckle = world.getObjectByName('Gesper');
  const belt = world.getObjectByName('Sabuk');
  const key = world.getObjectByName('Kunci');
  const snack = world.getObjectByName('Bungkus');
  const bag = vehicle === 'bus' ? props?.getObjectByName('Bagasi') : undefined;
  const bagStart = bag?.position.clone();
  const bagSize = bag?.scale.clone();
  const helmet = world.getObjectByName('Helm');
  let disposed = false,
    yaw = 0,
    tilt = 0,
    zoom = 1;
  const pose =
    stage === 'rumah'
      ? [0.21, 0.09, 1.04]
      : stage === 'kendaraan'
        ? [0.38, -0.11, 1.07]
        : stage === 'singgah'
          ? [0.62, 0.02, 1.02]
          : stage === 'tujuan'
            ? [-0.17, 0.03, 1.02]
            : [0, 0, 1];
  const eye = new Vector3(-9.02, 8.34, 17);
  const center = new Vector3(-0.38, 2.2, 0);
  const up = new Vector3(0, 1, 0);
  let slowFrames = 0;
  function draw(dt = 0) {
    if (disposed || document.hidden) return;
    // Keep the timeline intact on slower GPUs. A single download stall shouldn't lower quality.
    if (touch && pixelRatio > 1 && dt > 0) {
      slowFrames = dt > 1 / 28 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames >= 10) {
        pixelRatio = Math.max(1, pixelRatio - 0.25);
        renderer.setPixelRatio(pixelRatio);
        slowFrames = 0;
      }
    }
    camera.position.copy(eye).applyAxisAngle(up, yaw).add(center);
    camera.position.y += tilt * 16;
    camera.lookAt(center);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  let previousWidth = 0,
    previousHeight = 0;
  const fit = () => {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height || (previousWidth === width && previousHeight === height)) return;
    previousWidth = width;
    previousHeight = height;
    renderer.setSize(width, height, false);
    draw();
  };
  function park(distance: number) {
    vehicles.forEach((v, i) => {
      const x = train ? [-2.421, 0.292, 2.889][i] + distance : 0;
      v.position.set(x, !showTrack ? 1.34 : train ? 1.254 : 1.12, 1.207 - 0.043 * x * x);
      v.rotation.y = train ? Math.atan(0.086 * x) : -0.14;
    });
    if (train) for (const w of wheels) w.rotation.z = -distance / 0.174;
  }
  const motion = createMotion(draw);
  const { animate } = motion;
  function focus(angle: number, height: number, scale: number) {
    const origin = [yaw, tilt, zoom];
    animate(760, (t) => {
      yaw = origin[0] + (angle - origin[0]) * t;
      tilt = origin[1] + (height - origin[1]) * t;
      zoom = origin[2] + (scale - origin[2]) * t;
    });
  }
  const reset = () => focus(0, 0, 1);
  function rotate() {
    const angle = yaw;
    const elevation = tilt;
    const size = zoom;
    animate(2240, (t) => {
      yaw = angle * (1 - t) + Math.sin(2 * Math.PI * t) * 0.73;
      zoom = size + (1 - size) * t - 0.11 * Math.sin(t * Math.PI);
      tilt = elevation * (1 - t) + 0.1 * Math.sin(t * Math.PI);
      if (!travelling) paper.breeze(t);
    });
  }
  function phase(status: 'opening' | 'moving' | 'idle' | 'paused') {
    if (figure.dataset.phase === status) return;
    figure.dataset.phase = status;
    figure.dispatchEvent(new Event('safar:phase'));
  }
  const openingDuration = 2.05;
  let elapsed = 0;
  let paused = false;
  function run(opening: boolean) {
    if (!route || disposed) return;
    elapsed = opening ? 0 : openingDuration;
    paused = false;
    const hill = stage === 'bukit';
    const incline = figure.dataset.hill === 'turun' ? -0.174 : 0.174;
    const startAngle = path.rotation.z;
    // On first arrival at the map, its short horn leads into the narration.
    // Replays and previews instead play the full waves and horn recording.
    const openingStory = figure.hasAttribute('data-intro');
    figure.removeAttribute('data-intro');
    let passed = false;
    function update(dt: number) {
      const flying = route!.vehicle === 'pesawat';
      const sailing = route!.vehicle === 'kapal';
      const slope = hill && !flying && !sailing;
      const duration = sailing ? (hill ? 4.2 : 7.2) : flying ? 4.9 : hill ? 3.15 : picker ? 3.55 : 4.3;
      const boarding = route!.vehicle === 'bus' && !hill ? 0.48 : 0;
      const delay = slope ? 0.6 : 0;
      elapsed += dt;
      if (elapsed < openingDuration + dt || dt === 0) {
        center.y = paper.open(elapsed);
        if (picker) container.style.setProperty('--shadow-offset', (center.y - 2.2) * 26 + '%');
      }
      const t = Math.max(0, elapsed - openingDuration);
      if (slope) {
        path.rotation.z = startAngle + (incline - startAngle) * ease(t / delay);
        route!.incline(path.rotation.z);
      }
      const arrival = t - delay - duration;
      const progress = ease((t - delay) / duration);
      const landing = stage === 'pulang' || figure.dataset.hill === 'turun';
      route!.place(progress, boarding ? ease(arrival / boarding) : 0, landing ? 'turun' : 'naik', t);
      if (sailing && !hill && !passed && t >= (picker ? 1.6 : 0.15)) {
        passed = true;
        if (!openingStory) soundEffect('layar');
      }
      if (flying && !passed && progress >= (landing ? 0.12 : 0.37)) {
        passed = true;
        if (figure.dataset.action !== 'stop') soundEffect('terbang');
      }
      paper.breeze(Math.min(1, t / (delay + duration)));
      const done = arrival >= boarding;
      phase(done ? 'idle' : elapsed < openingDuration ? 'opening' : 'moving');
      return done;
    }
    update(0);
    motion.start(update);
  }
  function toggle() {
    if (figure.dataset.phase === 'idle') {
      motion.stopCamera();
      yaw = 0;
      tilt = 0;
      zoom = 1;
      run(picker);
    } else {
      paused = !paused;
      pauseTravelSound(paused);
      motion.pause(paused);
      phase(paused ? 'paused' : elapsed < openingDuration ? 'opening' : 'moving');
    }
  }
  let selection = 0;
  async function select(next: Vehicle) {
    if (!picker || !route || disposed) return;
    quiet();
    const version = ++selection;
    if (next !== route.vehicle) {
      const replacement = await makeRoute(next, load).catch((error) => {
        if (version === selection && !disposed) throw error;
        return null;
      });
      if (!replacement) return;
      if (disposed || version !== selection) {
        disposeMeshes(replacement.root);
        return;
      }
      path.remove(route.root);
      disposeMeshes(route.root);
      route = replacement;
      paper.setLandscape(next);
      shadows(route.root);
      path.add(route.root);
    }
    figure.dataset.route = next;
    if (elapsed >= openingDuration) run(false);
    else if (paused) toggle();
  }
  function respond(action: string) {
    if (action === 'stop') {
      if (!separateRoute || paused) {
        motion.stop();
        phase('idle');
      }
    }
    if (action === 'door' && door) animate(760, (t) => (door.rotation.y = -1.31 * t));
    if (action === 'key' && key)
      animate(810, (t) => {
        key.rotation.z = -0.53 + t * 0.53;
        key.position.y = 2.46 + 0.24 * t;
      });
    if (action === 'tidy' && snack)
      animate(900, (t) => {
        snack.position.x = -0.447 + 3.16 * t;
        snack.position.y = 3.037 + 1.4 * Math.sin(t * Math.PI) - 0.79 * t;
        snack.position.z = 1.029 + 0.137 * t + 0.65 * Math.sin(t * Math.PI);
        snack.rotation.z = t * 4;
        snack.visible = t < 0.95;
      });
    if (action === 'boarding') {
      animate(route?.vehicle === 'kapal' ? 2100 : 800, (t) => {
        if (route?.vehicle === 'pesawat' || route?.vehicle === 'kapal') route.taxi(t);
        if (door) door.rotation.y = Math.min(1, t * 2.4) * 1.35;
        if (bag && bagStart && bagSize) {
          // Lift the case off the platform, then carry it through the open door.
          const enter = ease((t - 0.63) / 0.37);
          bag.position.set(
            bagStart.x - 3.21 * ease(t / 0.86),
            bagStart.y + 0.73 * Math.sin(t * Math.PI) + 0.29 * enter,
            bagStart.z + 0.23 * Math.sin(t * Math.PI) - 1.05 * enter,
          );
          bag.scale.copy(bagSize).multiplyScalar(1 - 0.46 * t);
          bag.rotation.z = -0.23 * Math.sin(2 * Math.PI * t);
          bag.visible = t < 0.96;
        }
        if (belt) {
          belt.position.y = 2.592 - 0.307 * t;
          belt.rotation.z = 0.05 * t;
        }
        if (buckle) buckle.rotation.x = t * 0.91;
        if (helmet) helmet.position.y = 1.228 + 0.23 * Math.sin(t * Math.PI);
        if (train) park(-0.34 * t);
      });
    }
    if (action === 'naik' || action === 'turun') {
      focus(0.49, vehicle === 'kapal' ? -0.088 : -0.17, 1.02);
      run(false);
    }
  }
  const interaction = (event: Event) => respond((event as CustomEvent<string>).detail);
  let drag: { x: number; y: number; yaw: number; tilt: number } | undefined;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    motion.stopCamera();
    drag = { x: e.clientX, y: e.clientY, yaw, tilt };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!drag || !e.isPrimary || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    yaw = Math.max(-1.35, Math.min(1.93, drag.yaw + (drag.x - e.clientX) * 0.009));
    tilt = Math.max(-0.32, Math.min(0.56, drag.tilt + (e.clientY - drag.y) * 0.003));
    zoom = 0.91;
    motion.invalidate();
  };
  canvas.onpointercancel = (e) => {
    if (e.isPrimary) drag = undefined;
  };
  canvas.onpointerup = (e) => {
    if (!e.isPrimary) return;
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) {
      const rect = canvas.getBoundingClientRect();
      const ray = new Raycaster();
      ray.setFromCamera(
        new Vector2(
          (2 * (e.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (e.clientY - rect.top)) / rect.height,
        ),
        camera,
      );
      const target = stage === 'rumah' ? door : stage === 'kendaraan' ? helmet || belt : undefined;
      if (stage === 'singgah' && key && ray.intersectObject(key, true).length) {
        respond('key');
        document.querySelector<HTMLButtonElement>('[data-listen=singgah]')?.click();
      }
      if (target && ray.intersectObject(target, true).length) {
        const trigger = document.querySelector<HTMLButtonElement>(
          stage === 'rumah' ? '.open-door' : '.unit:not([hidden]) [data-correct=yes]',
        );
        if (trigger?.offsetParent) trigger.click();
      }
    }
    drag = undefined;
  };
  const observer = new ResizeObserver(fit);
  const viewport = new IntersectionObserver(([entry]) => {
    if (disposed) return;
    const change = motion.setVisible(entry.isIntersecting);
    if (change) pauseTravelSound(change === 'suspend');
  });
  function dispose() {
    if (disposed) return;
    disposed = true;
    motion.dispose();
    observer.disconnect();
    viewport.disconnect();
    document.removeEventListener('safar:scene', interaction);
    canvas.removeEventListener('webglcontextlost', fallback);
    container.style.removeProperty('--shadow-offset');
    canvas.remove();
    disposeMeshes(world);
    sun.shadow.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  const controls = { dispose, rotate, reset, toggle, select };
  if (reduced()) {
    dispose();
    return controls;
  }
  if (parkedRoute && (route?.vehicle === 'pesawat' || route?.vehicle === 'kapal')) {
    if (stage === 'kendaraan') {
      route.taxi(0);
      if (figure.dataset.action) respond(figure.dataset.action);
      else focus(0.19, -0.056, 1.035);
    } else route.place(0.85);
  } else if (route) {
    figure.dataset.route = route.vehicle;
    if (stage === 'bukit' && figure.dataset.action === 'stop') {
      path.rotation.z = separateRoute ? 0 : figure.dataset.hill === 'turun' ? -0.174 : 0.174;
      route.incline(path.rotation.z);
      route.place(1, 0, figure.dataset.hill === 'turun' ? 'turun' : 'naik');
      phase('idle');
      yaw = 0.49;
      tilt = vehicle === 'kapal' ? -0.088 : -0.17;
    } else if (stage === 'bukit') respond(figure.dataset.hill ?? 'naik');
    else run(picker);
  } else {
    park(0);
    if (figure.dataset.action) respond(figure.dataset.action);
    else if (stage) focus(pose[0], pose[1], pose[2]);
  }
  container.append(canvas);
  canvas.addEventListener('webglcontextlost', fallback);
  document.addEventListener('safar:scene', interaction);
  observer.observe(container);
  viewport.observe(container);
  fit();
  return controls;
}
