import { state } from './state';

function initReader(reader: HTMLElement) {
  const passage = reader.querySelector<HTMLElement>('.passage')!;
  const guide = reader.querySelector<HTMLElement>('.guide')!;
  const position = guide.querySelector<HTMLElement>('.position')!;
  const showAll = guide.querySelector<HTMLButtonElement>('.show-all')!;
  const steps = reader.querySelector<HTMLElement>('.steps')!;
  const prev = steps.querySelector<HTMLButtonElement>('.previous')!;
  const next = steps.querySelector<HTMLButtonElement>('.forward')!;
  const phrases = Array.from(passage.querySelectorAll<HTMLElement>('[data-phrase]'));
  const lines = Array.from(passage.querySelectorAll<HTMLElement>('.line'));
  let index = 0;
  let all = false;

  // Keep the original paired HTML available without JS, and reuse it on each level change.
  const sections = phrases.map((phrase) => {
    const block = phrase.querySelector<HTMLElement>('.lines')!;
    const pairs = Array.from(block.querySelectorAll<HTMLElement>('.line'));
    const whole = pairs[0].cloneNode(true) as HTMLElement;
    for (const key of ['.arabic', '.latin']) {
      whole.querySelector(key)!.textContent = pairs
        .map((pair) => pair.querySelector(key)!.textContent)
        .join(' ');
    }
    return { phrase, block, pairs, whole, meaning: phrase.querySelector<HTMLElement>('.meaning')! };
  });

  if (lines.length > 1) {
    const markers = lines.map((line, i) => {
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.className = 'marker';
      marker.textContent = String(i + 1);
      marker.setAttribute('aria-label', 'Tandai baris ' + (i + 1));
      marker.setAttribute('aria-pressed', String(i === 0));
      line.append(marker);
      line.onclick = (event) => {
        if (state.mode === 'awal' && event.target !== marker && !window.getSelection()?.toString())
          marker.click();
      };
      return marker;
    });
    markers.forEach((marker, i) => {
      marker.onclick = () => {
        markers[index].setAttribute('aria-pressed', 'false');
        marker.setAttribute('aria-pressed', 'true');
        index = i;
        // When the number is near the screen edge, show the whole Arabic/Latin pair.
        lines[i].scrollIntoView({ block: 'nearest' });
      };
    });
  }

  const more = document.createElement('details');
  more.className = 'more';
  const summary = document.createElement('summary');
  summary.textContent = 'Bacaan lengkap';
  more.append(summary);

  function update() {
    const guided = state.mode === 'paud' && lines.length > 1;
    const focus = guided && !all;
    const last = index === lines.length - 1;
    guide.hidden = !guided;
    steps.hidden = !focus;
    reader.classList.toggle('one', focus);
    position.textContent = focus ? 'Baris ' + (index + 1) + ' dari ' + lines.length : '';
    showAll.querySelector('span')!.textContent = focus ? 'Semua baris' : 'Satu baris';
    prev.disabled = index === 0;
    next.classList.toggle('again', last);
    next.querySelector('span')!.textContent = last ? 'Ulangi' : 'Berikutnya';

    for (const [i, line] of lines.entries()) {
      line.hidden = focus && i !== index;
      line.querySelector('.marker')?.setAttribute('aria-pressed', String(i === index));
    }
    for (const { phrase, block, pairs, whole, meaning } of sections) {
      const joined = state.mode === 'lanjut';
      if (joined !== (block.firstElementChild === whole))
        block.replaceChildren(...(joined ? [whole] : pairs));
      phrase.hidden = focus && !phrase.contains(lines[index]);
      // Meaning applies to a complete phrase. Show it below the controls on its final line.
      meaning.hidden = focus && pairs.at(-1) !== lines[index];
    }

    // At the boarding stop, younger SD readers can unfold the rest after the first takbir.
    const folded = reader.hasAttribute('data-collapsible') && state.mode === 'awal';
    if (folded && !more.isConnected) {
      more.append(...phrases.slice(1));
      passage.append(more);
    } else if (!folded && more.isConnected) {
      more.replaceWith(...phrases.slice(1));
    }
    if (folded && more.contains(lines[index])) more.open = true;
  }
  showAll.onclick = () => {
    all = !all;
    update();
  };
  prev.onclick = () => {
    index--;
    update();
  };
  next.onclick = () => {
    index = (index + 1) % lines.length;
    update();
  };
  let level = state.mode;
  document.addEventListener('safar:settings', () => {
    if (level === state.mode) return;
    level = state.mode;
    update();
  });
  update();
}

document.querySelectorAll<HTMLElement>('.reader').forEach(initReader);
