import { state } from './state';
import type { Vehicle } from '../data/trip';

type Background = 'pagi' | Vehicle;
type Layer = { source: AudioBufferSourceNode; gain: GainNode };
type Accent = 'koper' | 'balok';

// The narration player owns its own gesture, seek and replay state. This second
// layer only mixes local recordings and can fail without interrupting a lesson.
export function connectAmbience(figure: HTMLElement) {
  const stage = figure.dataset.stage;
  if (figure.hasAttribute('data-home') || stage === 'pulang' || !window.AudioContext) return;
  const picker = figure.hasAttribute('data-picker');
  const garden = picker || stage === 'rumah' || stage === 'singgah' || stage === 'tujuan';
  let scenery: Background = garden ? 'pagi' : (figure.dataset.model as Vehicle);
  let ctx: AudioContext | undefined;
  let bed: Layer | undefined;
  let accent: Layer | undefined;
  let speaking = false;
  let visible = true;
  let reading = false;
  let disposed = false;
  let started = false;
  let opening = picker;
  let version = 0;
  let request: AbortController | undefined;
  let timer = 0;
  const buffers = new Map<string, AudioBuffer>();

  const allowed = () => state.sound && !state.classroom && !disposed && !reading;
  const paused = () => document.hidden || !visible || figure.dataset.phase === 'paused';
  const level = () => (speaking ? 0.22 : 0.78);

  function fade(layer: Layer | undefined, seconds: number) {
    if (!ctx || !layer) return;
    const now = ctx.currentTime;
    layer.gain.gain.setTargetAtTime(0, now, Math.max(0.003, seconds / 5));
    layer.source.stop(now + seconds);
  }

  function clear(fadeTime = 0) {
    version++;
    request?.abort();
    window.clearTimeout(timer);
    fade(bed, fadeTime);
    fade(accent, 0);
    bed = accent = undefined;
    started = false;
  }

  async function playRecording(name: Background | Accent, loop: boolean, serial: number, signal: AbortSignal) {
    const audio = ctx!;
    const url = '/audio/' + (loop ? 'suasana/' : 'efek/') + name + '.mp3';
    let buffer = buffers.get(url);
    if (!buffer) {
      const response = await fetch(url, { signal });
      if (!response.ok) return;
      buffer = await audio.decodeAudioData(await response.arrayBuffer());
      if (signal.aborted || serial !== version) return;
      buffers.set(url, buffer);
    }
    if (!allowed() || serial !== version || !(loop ? state.ambience : state.effects)) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(gain).connect(audio.destination);
    source.onended = () => {
      gain.disconnect();
      source.disconnect();
      if (accent?.source === source) accent = undefined;
    };
    if (loop) {
      bed = { source, gain };
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(level(), audio.currentTime, 0.16);
      // Let the scenery fade out while children think, even if they leave the page open.
      timer = window.setTimeout(() => {
        fade(bed, 0.9);
        bed = undefined;
      }, 16000);
    } else {
      accent = { source, gain };
      gain.gain.value = 0.62;
    }
    source.start();
  }

  function start(cue?: Accent) {
    if (!allowed()) return;
    // A new vehicle replaces the previous (possibly paused) ride.
    if (cue) clear(paused() ? 0 : 0.14);
    if (document.hidden || !visible || (!cue && paused())) return;
    const effect = state.effects && (cue || (opening ? 'koper' : undefined));
    if (!state.ambience && !effect) return;
    try {
      ctx ??= new AudioContext();
      if (ctx.state !== 'running') void ctx.resume().catch(() => {});
    } catch {
      return;
    }
    if (started) return;
    opening = false;
    started = true;
    request = new AbortController();
    const signal = request.signal;
    const serial = version;
    if (effect) void playRecording(effect, false, serial, signal).catch(() => {});
    if (state.ambience) void playRecording(scenery, true, serial, signal).catch(() => {});
  }

  function sync() {
    if (!allowed()) return clear();
    if (!ctx) return;
    if (paused()) {
      if (ctx.state === 'running') void ctx.suspend().catch(() => {});
    } else if (started && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  }

  figure.addEventListener('safar:vehicle', () => {
    scenery = figure.dataset.model as Vehicle;
    opening = false;
    start('balok');
  });
  figure.addEventListener('safar:phase', sync);
  figure.querySelector('.motion')?.addEventListener('click', () => {
    if (figure.dataset.phase !== 'idle') return;
    if (picker) start('koper');
    else if (!bed) {
      clear();
      start();
    }
  }, true);
  document.addEventListener('safar:scene', (event) => {
    const action = (event as CustomEvent<string>).detail;
    reading = action !== 'naik' && action !== 'turun';
    if (reading) clear(0.18);
    else if (ctx) start();
  });
  document.addEventListener('safar:audio', (event) => {
    speaking = (event as CustomEvent<{ playing: boolean }>).detail.playing;
    if (speaking) start();
    if (bed && ctx) bed.gain.gain.setTargetAtTime(level(), ctx.currentTime, speaking ? 0.045 : 0.25);
  });
  // Unlock only from a relevant action or successful story playback.
  document.addEventListener('click', (event) => {
    const el = (event.target as Element).closest('button, canvas');
    if (!el || !el.matches('[data-listen], .sound, .motion, .turn, canvas')) return;
    start();
  });
  document.addEventListener('safar:settings', sync);
  document.addEventListener('visibilitychange', sync);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(figure.querySelector('.model')!);
  window.addEventListener('pagehide', () => {
    disposed = true;
    observer.disconnect();
    clear();
    if (ctx) void ctx.close().catch(() => {});
    buffers.clear();
  }, { once: true });
}
