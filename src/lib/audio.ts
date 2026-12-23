import type { Narration } from '../data/trip';
import { save, state } from './state';

let current: HTMLAudioElement | null = null;
let active = '';
let effect: { clip: HTMLAudioElement; travel: boolean; start: () => void } | null = null;
type Sound =
  | 'langkah'
  | 'gesper'
  | 'tas'
  | 'kertas'
  | 'ketuk'
  | 'kayu'
  | 'kunci'
  | 'pintu'
  | 'terbang'
  | 'layar'
  | 'dermaga';

export function quiet() {
  if (!effect) return;
  effect.clip.onended = effect.clip.onerror = null;
  effect.clip.pause();
  effect = null;
}

// The pause control belongs to the vehicle. Stories and answer cues are independent.
export function pauseTravelSound(paused: boolean) {
  if (!effect?.travel) return;
  if (paused) effect.clip.pause();
  else effect.start();
}

// Only one sound at a time. The next story, if any, belongs to this tap only.
export function soundEffect(id: Sound, after?: Narration) {
  quiet();
  const continueStory = () => {
    if (after && !document.hidden) play(after, true);
  };
  if (document.hidden || !state.sound || (current && !current.paused)) return;
  if (!state.effects) return continueStory();
  const clip = new Audio('/audio/efek/' + id + '.mp3');
  const travel = id === 'terbang' || id === 'layar' || id === 'dermaga';
  clip.volume = travel ? 0.55 : 0.82;
  function finish() {
    if (effect?.clip !== clip) return;
    quiet();
    continueStory();
  }
  clip.onended = clip.onerror = finish;
  function start() {
    clip.play().catch((error) => {
      if (error.name !== 'AbortError') finish();
    });
  }
  effect = { clip, travel, start };
  start();
}
function notify(error = false) {
  document.querySelectorAll<HTMLButtonElement>('[data-listen]').forEach((button) => {
    const playing = button.dataset.listen === active && current && !current.paused;
    button.classList.toggle('playing', Boolean(playing));
    const label = button.querySelector('span');
    if (label)
      label.textContent = playing
        ? 'Jeda'
        : button.dataset.listen === active && current
          ? 'Teruskan'
          : button.dataset.label || 'Dengarkan lagi';
  });
  document.querySelectorAll<HTMLElement>('[data-audio-error]').forEach((n) => (n.hidden = !error));
  document.dispatchEvent(
    new CustomEvent('safar:audio', { detail: { active, playing: Boolean(current && !current.paused) } }),
  );
}
export function stop() {
  quiet();
  current?.pause();
  current = null;
  active = '';
  notify();
}
export function play(track: Narration | string, auto = false, onTime?: (ms: number) => void) {
  quiet();
  if (!state.sound) {
    if (auto) return;
    save({ sound: true });
  }
  if (track !== active || !current) {
    stop();
    active = track;
    const clip = new Audio(track.startsWith('/') ? track : '/audio/' + track + '.mp3');
    current = clip;
    clip.onended = () => {
      if (clip === current) stop();
    };
    clip.ontimeupdate = () => {
      if (clip === current) onTime?.(clip.currentTime * 1000);
    };
  } else if (auto) {
    current.currentTime = 0;
  } else if (!current.paused) {
    current.pause();
    notify();
    return;
  }
  const clip = current;
  clip
    .play()
    .then(() => {
      if (current === clip) notify();
    })
    .catch((error) => {
      if (current !== clip) return;
      stop();
      if (!auto || error.name !== 'NotAllowedError') notify(true);
    });
}
document.addEventListener('click', (e) => {
  const trigger = (e.target as Element).closest<HTMLElement>('[data-listen]');
  if (trigger?.dataset.listen) play(trigger.dataset.listen);
});
document.addEventListener('safar:settings', () => {
  if (!state.sound || !state.effects) quiet();
  if (!state.sound && current) stop();
});
window.addEventListener('pagehide', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) quiet();
  if (document.hidden && current) {
    current.pause();
    notify();
  }
});
