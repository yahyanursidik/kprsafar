import { ease } from './suitcase';

type Tween = (progress: number) => void;

// Both timelines run on the same frame. Panning the camera never cancels a journey.
export function createMotion(draw: () => void) {
  let frame = 0;
  let last: number | undefined;
  let journey: ((dt: number) => boolean) | undefined;
  let camera: ((dt: number) => boolean) | undefined;
  let paused = false;
  function request() {
    if (!frame && !document.hidden && (camera || (journey && !paused))) {
      frame = requestAnimationFrame(tick);
    }
  }
  function tick(now: number) {
    frame = 0;
    const dt = last === undefined ? 0 : Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!paused && journey?.(dt)) journey = undefined;
    if (camera?.(dt)) camera = undefined;
    draw();
    request();
    if (!frame) last = undefined;
  }
  function visibility() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = undefined;
    if (!document.hidden) {
      draw();
      request();
    }
  }
  document.addEventListener('visibilitychange', visibility);
  function animate(ms: number, tween: Tween) {
    let time = 0;
    camera = (dt) => {
      time = Math.min(1, time + (dt * 1000) / ms);
      tween(ease(time));
      return time === 1;
    };
    request();
  }
  return {
    animate,
    start(update: (dt: number) => boolean) {
      journey = update;
      paused = false;
      request();
    },
    stop() {
      journey = undefined;
    },
    pause(value: boolean) {
      paused = value;
      request();
    },
    stopCamera() {
      camera = undefined;
    },
    dispose() {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', visibility);
    },
  };
}
