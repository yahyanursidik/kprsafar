import type { Narration } from '../data/trip';
import { save, state } from './state';

let current: HTMLAudioElement | null = null;
let active = '';
// Keep the element that received the child's tap when a cue leads into a story.
const player = new Audio();
let attempt = 0;
let waiting = '';
let retryIntro: (() => void) | undefined;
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
  | 'dermaga'
  | 'cap'
  | 'kartu';

export function quiet() {
  if (!effect) return;
  effect.clip.onended = effect.clip.onerror = null;
  effect.clip.pause();
  effect = null;
}

function offerTap(track: string, intro?: () => void) {
  waiting = track;
  retryIntro = intro;
  notify();
}

// The pause control belongs to the vehicle. Stories and answer cues are independent.
export function pauseTravelSound(paused: boolean) {
  if (!effect?.travel) return;
  if (paused) effect.clip.pause();
  else effect.start();
}

// One foreground cue at a time. Background recordings have independent gain.
export function soundEffect(id: Sound, after?: Narration) {
  quiet();
  const continueStory = () => {
    if (after && !document.hidden) play(after, true);
  };
  if (document.hidden || !state.sound || (current && !current.paused)) return;
  if (!state.effects) return continueStory();
  // A paused narration keeps its position while an independent effect plays.
  const clip = current ? new Audio() : player;
  clip.src = '/audio/efek/' + id + '.mp3';
  const travel = id === 'terbang' || id === 'layar' || id === 'dermaga';
  clip.volume = travel ? 0.55 : 0.82;
  function finish(error?: DOMException) {
    if (effect?.start !== start) return;
    quiet();
    if (after && state.narration && error?.name === 'NotAllowedError') {
      offerTap(after, () => soundEffect(id, after));
      return;
    }
    continueStory();
  }
  clip.onended = clip.onerror = () => finish();
  function start() {
    clip.play().catch((error) => {
      if (error.name !== 'AbortError') finish(error);
    });
  }
  effect = { clip, travel, start };
  start();
}
function notify(failed = '') {
  document.querySelectorAll<HTMLButtonElement>('[data-listen]').forEach((button) => {
    const playing = button.dataset.listen === active && current && !current.paused;
    const blocked = button.dataset.listen === waiting;
    button.classList.toggle('needs-tap', blocked);
    button.classList.toggle('playing', Boolean(playing));
    const error = button.nextElementSibling;
    if (error instanceof HTMLElement && error.hasAttribute('data-audio-error'))
      error.hidden = button.dataset.listen !== failed;
    const label = button.querySelector('span');
    if (label)
      label.textContent = blocked
        ? 'Ketuk untuk dengar'
        : playing
          ? 'Jeda'
          : button.dataset.listen === active && current
            ? 'Teruskan'
            : button.dataset.label || 'Dengarkan lagi';
  });
  document.dispatchEvent(
    new CustomEvent('safar:audio', { detail: { active, playing: Boolean(current && !current.paused) } }),
  );
}
export function stop() {
  attempt++;
  quiet();
  if (current) {
    current.onended = current.ontimeupdate = current.onerror = null;
    current.pause();
  }
  current = null;
  active = '';
  waiting = '';
  retryIntro = undefined;
  notify();
}
export function play(track: Narration | string, auto = false, onTime?: (ms: number) => void) {
  if (auto && !state.narration) return;
  quiet();
  if (!state.sound) {
    if (auto) return;
    save({ sound: true });
  }
  if (track !== active || !current) {
    stop();
    active = track;
    const clip = player;
    clip.volume = 1;
    clip.src = track.startsWith('/') ? track : '/audio/' + track + '.mp3';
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
    attempt++;
    current.pause();
    notify();
    return;
  }
  const clip = current;
  const id = ++attempt;
  const failed = (error?: DOMException) => {
    if (id !== attempt || current !== clip) return;
    stop();
    if (auto && error?.name === 'NotAllowedError') offerTap(track);
    else if (error?.name !== 'AbortError') notify(track);
  };
  clip.onerror = () => failed();
  clip
    .play()
    .then(() => {
      if (id === attempt && current === clip) notify();
    })
    .catch(failed);
}
document.addEventListener('click', (e) => {
  const trigger = (e.target as Element).closest<HTMLElement>('[data-listen]');
  const track = trigger?.dataset.listen;
  if (!track) return;
  if (track === waiting && retryIntro) {
    const retry = retryIntro;
    stop();
    retry();
  } else play(track);
});
document.addEventListener('safar:settings', () => {
  if (!state.sound || !state.effects) quiet();
  if (!state.sound && (current || waiting)) stop();
});
window.addEventListener('pagehide', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) quiet();
  if (document.hidden && current) {
    attempt++;
    current.pause();
    notify();
  }
});
