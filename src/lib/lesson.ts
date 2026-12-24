import { state, visit, postcard } from './state';
import { play, stop, soundEffect } from './audio';
import { endReaction, react } from './reaction';
import type { Stage, Vehicle } from '../data/trip';

const lesson = document.querySelector<HTMLElement>('.lesson')!;
const v = lesson.dataset.route as Vehicle;
const stage = lesson.dataset.phase as Stage;
const units = Array.from(lesson.querySelectorAll<HTMLElement>('.unit'));
let current = units[0];
function tellScene(detail: string) {
  const figure = lesson.querySelector<HTMLElement>('.diorama')!;
  figure.dataset.action = detail;
  if (detail === 'naik' || detail === 'turun') figure.dataset.hill = detail;
  document.dispatchEvent(new CustomEvent('safar:scene', { detail }));
}
visit(v, stage);

const order = ['keluar', 'safar', 'singgah', 'pulang'];
let done = 0;
const finish = lesson.querySelector<HTMLAnchorElement>('.finish');
const ordering = lesson.querySelector<HTMLElement>('.ordering');
const messages = lesson.querySelector<HTMLElement>('.sort-message');
function activeMode() {
  const solo = state.mode === 'lanjut';
  for (const unit of units) {
    const reason = unit.querySelector<HTMLElement>('.reason');
    if (!reason) continue;
    reason.hidden = !solo;
    unit.querySelector<HTMLElement>('.next, .downhill')!.hidden =
      solo && !reason.classList.contains('solved');
  }
  if (ordering && finish) {
    ordering.hidden = !solo;
    finish.hidden = solo && done < order.length;
  }
}
activeMode();
document.addEventListener('safar:settings', activeMode);
ordering?.querySelectorAll<HTMLButtonElement>('[data-sort]').forEach((b) => {
  b.onclick = () => {
    react(b, b.dataset.sort === order[done]);
    if (b.dataset.sort !== order[done]) {
      messages!.textContent =
        done === 0
          ? 'Kita mulai dari pintu rumah. Coba lagi, ya.'
          : done === 1
            ? 'Kita sudah duduk di kendaraan. Apa berikutnya?'
            : 'Kita beristirahat di penginapan dulu, ya.';
      messages!.scrollIntoView({ block: 'nearest' });
      return;
    }
    b.disabled = true;
    done++;
    b.querySelector('.number')!.textContent = done + '. ';
    messages!.textContent =
      done === order.length
        ? 'Urutannya sudah tepat! Apa yang kita tambahkan saat pulang?'
        : 'Sekarang pilih situasi berikutnya.';
    if (done === order.length) finish!.hidden = false;
    messages!.scrollIntoView({ block: 'nearest' });
  };
});
if (finish) finish.onclick = () => postcard(v);
function start() {
  const id = current.dataset.narration!;
  if (state.mode === 'paud') play(id, true);
  if (stage === 'bukit') tellScene(current.dataset.direction!);
}
let lastLevel = state.mode;
document.addEventListener('safar:settings', () => {
  if (lastLevel === state.mode) return;
  lastLevel = state.mode;
  if (state.mode === 'paud' && current.querySelector<HTMLElement>('.after')?.hidden) {
    play(current.dataset.narration!, true);
  }
});
function focus(node: HTMLElement) {
  node.tabIndex = -1;
  node.focus({ preventScroll: true });
  if (node.getBoundingClientRect().bottom > innerHeight || node.getBoundingClientRect().top < 0)
    node.scrollIntoView({ block: 'start' });
}
for (const unit of units) {
  const result = unit.querySelector<HTMLElement>('.after')!;
  const answers = unit.querySelector<HTMLElement>('.answers');
  const feedback = unit.querySelector<HTMLElement>('.feedback');
  const repeat = unit.querySelector<HTMLButtonElement>('.replay');
  const demonstrate = () => {
    if (stage === 'kendaraan') tellScene('boarding');
    else if (stage === 'tujuan') tellScene('tidy');
    else if (stage === 'singgah') tellScene('key');
    else tellScene('stop');
  };
  if (repeat)
    repeat.onclick = () => {
      react(repeat, true);
      demonstrate();
    };
  const door = unit.querySelector<HTMLButtonElement>('.open-door');
  if (door)
    door.onclick = () => {
      stop();
      door.hidden = true;
      result.hidden = false;
      tellScene('door');
      soundEffect('pintu');
      focus(result);
    };
  answers?.querySelectorAll<HTMLButtonElement>('.answer').forEach(
    (b) =>
      (b.onclick = () => {
        const right = b.dataset.correct === 'yes';
        react(
          b,
          right,
          feedback!,
          state.mode === 'paud' && stage === 'kendaraan' && right ? 'berangkat' : undefined,
        );
        feedback!.hidden = false;
        const message = feedback!.querySelector('span')!;
        feedback!.classList.toggle('correct', right);
        if (!right) {
          message.textContent = answers.dataset.hint!;
          b.classList.add('hint');
          feedback!.scrollIntoView({ block: 'nearest' });
          return;
        }
        message.textContent = answers.dataset.answer!;
        answers.hidden = true;
        result.hidden = false;
        demonstrate();
        focus(feedback!);
        if (reason && !reason.hidden && reason.getBoundingClientRect().bottom > innerHeight) {
          feedback!.scrollIntoView({ block: 'start' });
        }
      }),
  );
  const reason = unit.querySelector<HTMLElement>('.reason');
  if (reason) {
    const options = reason.querySelectorAll<HTMLButtonElement>('[data-reason]');
    const message = reason.querySelector<HTMLElement>('[role=status]')!;
    for (const option of options) {
      option.onclick = () => {
        const right = option.dataset.reason === 'yes';
        react(option, right);
        message.textContent = right ? reason.dataset.explain! : 'Coba lagi. ' + reason.dataset.clue;
        options.forEach((b) => b.classList.toggle('retry', !right && b === option));
        if (!right) {
          message.scrollIntoView({ block: 'nearest' });
          return;
        }
        reason.classList.add('solved');
        options.forEach((b) => (b.disabled = true));
        activeMode();
        focus(message);
      };
    }
  }
  const practice = unit.querySelector<HTMLButtonElement>('.try');
  if (practice)
    practice.onclick = () => {
      const text = unit.querySelector<HTMLElement>('.lesson-text')!;
      text.hidden = !text.hidden;
      practice.setAttribute('aria-expanded', String(!text.hidden));
      practice.querySelector('span')!.textContent = text.hidden ? 'Buka bacaan' : 'Coba sendiri';
      stop();
    };
}
// Static HTML can be visible while the browser is still downloading this module.
for (const button of lesson.querySelectorAll<HTMLButtonElement>('.answer, .open-door')) {
  button.disabled = false;
}
const down = lesson.querySelector<HTMLButtonElement>('.downhill');
if (down)
  down.onclick = () => {
    endReaction();
    stop();
    current.hidden = true;
    current = units[1];
    current.hidden = false;
    focus(current);
    start();
  };
start();
