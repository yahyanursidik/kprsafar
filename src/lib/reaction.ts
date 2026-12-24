import { reduced, state } from './state';
import { soundEffect, stop } from './audio';
import type { Narration } from '../data/trip';

const sheets = new Map<string, HTMLImageElement>();
const sheetURL = (img: HTMLImageElement) => img.src.replace('/ikon/', '/gerak/');
let revision = 0;
let release: (() => void) | undefined;

function prepare(img: HTMLImageElement) {
  const url = sheetURL(img);
  let frame = sheets.get(url);
  if (!frame) {
    frame = new Image();
    frame.src = url;
    sheets.set(url, frame);
  }
  return frame;
}

export function endReaction() {
  revision++;
  release?.();
  release = undefined;
}

function settings() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('.replay:not([hidden])')) {
    const motion = !reduced();
    const sound = state.sound && state.effects;
    button.disabled = !(motion || sound);
    const action = motion && sound ? 'gerak dan bunyi' : motion ? 'gerak' : 'bunyi';
    button.title = button.ariaLabel = button.disabled
      ? button.dataset.name!
      : 'Ulangi ' + action + ' ' + button.dataset.name;
  }
  if (reduced()) return endReaction();
  const selector = state.mode === 'lanjut' ? '.answer img, .ordering img' : '.answer img';
  document.querySelectorAll<HTMLImageElement>(selector).forEach(prepare);
}
document.addEventListener('safar:settings', settings);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', settings);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) endReaction();
});
window.addEventListener('pagehide', endReaction);
settings();

// A single paint layer for a 4x4 sheet of actual Blender poses. The static
// illustration remains in the document if the animation cannot load.
async function illustrate(img: HTMLImageElement, token: number) {
  const sheet = prepare(img);
  try {
    await sheet.decode();
  } catch {
    return;
  }
  if (token !== revision || !img.isConnected || reduced() || !img.animate) return;
  const layer = document.createElement('i');
  layer.ariaHidden = 'true';
  layer.className = 'poses';
  layer.style.backgroundImage = 'url("' + sheet.src + '")';
  img.after(layer);
  img.style.opacity = '0';
  const frames = Array.from({ length: 16 }, (_, i) => ({
    backgroundPosition: ((i % 4) * 100) / 3 + '% ' + (Math.floor(i / 4) * 100) / 3 + '%',
    easing: 'steps(1, end)',
  }));
  const flip = layer.animate(frames, { duration: 830, fill: 'forwards' });
  release = () => {
    flip.cancel();
    layer.remove();
    img.style.removeProperty('opacity');
  };
  // A discarded wrapper stays inside the bin.
  if (!img.src.endsWith('/sampah.webp'))
    flip.onfinish = () => {
      if (revision === token) endReaction();
    };
}

const cues: Record<string, Parameters<typeof soundEffect>[0]> = {
  batas: 'langkah',
  rak: 'tas',
  sabuk: 'gesper',
  helm: 'gesper',
  pelampung: 'gesper',
  gesper: 'gesper',
  sampah: 'kertas',
  singgah: 'kunci',
  keluar: 'pintu',
  safar: 'tas',
  pulang: 'kartu',
};
export function react(button: HTMLButtonElement, right: boolean, feedback?: HTMLElement, after?: Narration) {
  endReaction();
  stop();
  const img = button.querySelector('img');
  const toy = img?.src.split('/').pop()?.split('.')[0] ?? button.dataset.sort;
  const key = toy ?? (button.closest('[data-narration="singgah"]') ? 'singgah' : '');
  soundEffect(right ? (button.hasAttribute('data-reason') ? 'cap' : cues[key] ?? 'kayu') : 'ketuk', after);
  if (img && feedback && right) {
    // Move the chosen object into the result so it can finish moving while
    // the explanation is already readable, including with the keyboard.
    const replay = feedback.querySelector<HTMLButtonElement>('.replay')!;
    replay.dataset.name = button.querySelector('span')!.textContent!.toLowerCase();
    replay.append(img.parentElement!);
    replay.hidden = false;
    settings();
  }
  if (reduced()) return;
  if (img) {
    void illustrate(img, revision);
    return;
  }
  const mark = feedback?.querySelector<SVGElement>(right ? 'svg:nth-child(2)' : 'svg:first-child');
  if (mark?.animate) {
    const motion = mark.animate(
      right
        ? [{ transform: 'scale(.6)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }]
        : [
            { transform: 'rotate(0)' },
            { transform: 'rotate(-14deg)' },
            { transform: 'rotate(12deg)' },
            { transform: 'rotate(0)' },
          ],
      { duration: 420, easing: 'ease-out' },
    );
    release = () => motion.cancel();
  }
}
