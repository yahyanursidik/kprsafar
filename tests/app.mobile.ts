import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import lines from '../src/data/narasi.json' with { type: 'json' };

const levels = ['paud', 'awal', 'lanjut'] as const;
type Level = (typeof levels)[number];
const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page }) => {
  errors.set(page, []);
  page.on('pageerror', (error) => errors.get(page)!.push(error.message));
  await page.addInitScript(() => {
    // Observe actual media time. A request or a changed icon alone does not confirm playback.
    const play = HTMLMediaElement.prototype.play;
    const seen = new WeakSet<HTMLMediaElement>();
    HTMLMediaElement.prototype.play = function () {
      if (!seen.has(this)) {
        seen.add(this);
        this.addEventListener('timeupdate', () => {
          if (this.currentTime > 0.03 && !this.muted && this.volume > 0) {
            const doc = document.documentElement;
            const name = this.src.split('/').at(-1)!;
            const history = (doc.dataset.heard || '').split(' ');
            if (!history.includes(name)) doc.dataset.heard = [...history, name].join(' ');
          }
        });
      }
      return play.call(this);
    };
  });
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));

async function choose(page: Page, level: Level) {
  await page.locator('.level').tap();
  await page.locator('.level-item[data-mode="' + level + '"]').tap();
  await expect(page.locator('body')).toHaveAttribute('data-mode', level);
}

async function heard(page: Page, name: string) {
  await expect
    .poll(async () => (await page.locator('html').getAttribute('data-heard'))?.split(' '), {
      message: 'Klip tidak bergerak ' + name,
      timeout: 12500,
    })
    .toContain(name + '.mp3');
}

async function checkTouch(page: Page, checkHit = false) {
  const result = await page.evaluate(async (hit) => {
    await document.fonts.ready;
    const bad: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('Halaman melebar');
    const root = document.querySelector('dialog[open]') || document;
    for (const item of root.querySelectorAll<HTMLElement>('button, a[href]:not(.skip), input, summary')) {
      const r = item.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (Math.min(r.width, r.height) < 47.9 || r.left < -1 || r.right > innerWidth + 1)
        bad.push(
          [
            item.id || item.className || item.innerText,
            Math.round(r.width),
            Math.round(r.height),
            Math.round(r.x),
          ].join(' '),
        );
      if (hit && !item.matches(':disabled')) {
        item.scrollIntoView({ block: 'center', behavior: 'instant' });
        const { x, y, width, height } = item.getBoundingClientRect();
        const target = document.elementFromPoint(x + width / 2, y + height / 2);
        if (!item.contains(target)) bad.push('Tertutup ' + (item.id || item.className || item.innerText));
      }
    }
    return bad;
  }, checkHit);
  expect(result, page.url()).toEqual([]);
}

for (const level of levels) {
  test(level + ' · perjalanan kapal dengan sentuhan, suara dan model 3D', async ({ page }) => {
    await page.goto('/');
    await choose(page, level);
    await checkTouch(page);
    await page.locator('#start').tap();
    await page.waitForURL('**/perjalanan/');
    const fig = page.locator('.diorama');
    await expect(fig.locator('canvas')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#board')).toBeInViewport({ ratio: 1 });
    await checkTouch(page);
    await page.locator('[data-vehicle=kapal]').tap();
    await heard(page, 'kapal');
    await expect(fig).toHaveAttribute('data-route', 'kapal', { timeout: 15000 });
    await expect(fig).toHaveAttribute('data-phase', 'moving', { timeout: 20000 });
    await fig.locator('.motion').tap();
    await expect(fig).toHaveAttribute('data-phase', 'paused');
    await fig.locator('.turn').tap();
    await expect(fig).toHaveAttribute('data-phase', 'paused');
    await fig.locator('.motion').tap();
    await expect(fig).toHaveAttribute('data-phase', 'moving');
    await heard(page, 'layar');
    await page.locator('#board').tap();
    await page.waitForURL('**/perjalanan/kapal/');
    const story = page.locator('[data-listen=rute-kapal]');
    await expect(story).toHaveClass(/needs-tap|playing/, { timeout: 12000 });
    if (await story.evaluate((el) => el.classList.contains('needs-tap'))) await story.tap();
    await heard(page, 'dermaga');
    await heard(page, 'rute-kapal');
    await story.tap();
    await expect(story).toHaveText('Teruskan');
    await story.tap();
    await expect(story).toHaveText('Jeda');
    await checkTouch(page);
    await page.locator('[data-id=kendaraan]').tap();
    await page.locator('[data-correct=no]').tap();
    await heard(page, 'ketuk');
    await expect(page.locator('.feedback')).toContainText('oranye');
    await expect(page.locator('.feedback')).toBeInViewport({ ratio: 0.99 });
    await page.locator('[data-correct=yes]').tap();
    await heard(page, 'gesper');
    if (level === 'paud') await heard(page, 'berangkat');
    await checkTouch(page);
    if (level === 'lanjut') {
      await page.locator('[data-reason=no]').tap();
      await expect(page.locator('.reason [role=status]')).toContainText('Coba lagi.');
      await expect(page.locator('.reason [role=status]')).toBeInViewport({ ratio: 0.99 });
      await expect(page.locator('[data-reason=no]')).toHaveCSS('background-color', 'rgb(255, 243, 203)');
      await page.locator('[data-reason=yes]').tap();
      await expect(page.locator('[data-reason=yes]')).toHaveCSS('background-color', 'rgb(228, 246, 234)');
    }
    await expect(page.locator('.next')).toBeVisible();
    await page.locator('.replay').tap();
    await page.locator('.sound').tap();
    await expect(page.locator('.sound')).toHaveAttribute('aria-pressed', 'false');
    await page.locator('.next').tap();
    await expect(page.locator('.diorama')).toHaveAttribute('data-hill', 'naik');
    await expect(page.locator('html')).not.toHaveAttribute('data-heard', /mp3/);
  });

  test(level + ' · tata letak, bacaan dan pengaturan saat gerak dikurangi', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const models: string[] = [];
    page.on('request', (r) => {
      if (r.url().endsWith('.glb')) models.push(r.url());
    });
    await page.goto('/');
    await choose(page, level);
    await page.locator('.sound').tap();
    for (const path of [
      '/',
      '/perjalanan/',
      '/perjalanan/pesawat/',
      '/perjalanan/kapal/kendaraan/',
      '/perjalanan/kapal/bukit/',
      '/perjalanan/kapal/pulang/',
      '/kenangan/',
      '/pendamping/',
      '/doa/',
      '/doa/pulang/',
      '/doa/keluar/',
    ]) {
      await page.goto(path);
      for (const [width, height] of [
        [320, 568],
        [360, 640],
        [375, 548],
        [390, 664],
        [412, 839],
        [430, 760],
        [568, 320],
        [667, 375],
        [844, 390],
        [768, 1024],
        [820, 640],
        [1024, 768],
      ]) {
        await page.setViewportSize({ width, height });
        await checkTouch(page);
        if (height > width && ['/', '/perjalanan/'].includes(path))
          await expect(page.locator('#start, #board')).toBeInViewport({ ratio: 1 });
      }
    }
    await page.setViewportSize({ width: 360, height: 640 });
    if (level === 'paud') {
      await page.locator('.forward').tap();
      await expect(page.locator('.position')).toContainText('Baris 2');
      await page.locator('.previous').tap();
      await page.locator('.show-all').tap();
      await expect(page.locator('.arabic:visible')).toHaveCount(4);
    } else if (level === 'awal') {
      await page.locator('.marker').nth(1).tap();
      await expect(page.locator('.marker[aria-pressed=true]')).toHaveText('2');
      await expect(page.locator('.line').nth(1)).toBeInViewport({ ratio: 0.99 });
      await page.locator('.latin').nth(2).tap();
      await expect(page.locator('.marker[aria-pressed=true]')).toHaveText('3');
      await expect(page.locator('.line').nth(2)).toBeInViewport({ ratio: 0.99 });
    } else {
      await expect(page.locator('.arabic:visible')).toHaveCount(1);
    }
    await page.locator('#latin').tap();
    await expect(page.locator('.latin:visible')).toHaveCount(0);
    await page.locator('#practice').tap();
    await expect(page.locator('.arabic:visible')).toHaveCount(0);
    await page.locator('#practice').tap();
    await page.locator('#classroom').tap();
    await checkTouch(page);
    await page.locator('#classroom').tap();
    await page.goto('/pendamping/');
    await page.locator('#effects').tap();
    await expect(page.locator('#effects')).not.toBeChecked();
    await page.locator('#clear').tap();
    await page.locator('#confirm [value=cancel]').tap();
    await expect(page.locator('#confirm')).not.toBeVisible();
    expect(models).toEqual([]);
  });
}

test('Pusat tombol dapat diketuk pada setiap halaman dan tiap jenjang', async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const paths: string[] = await page.evaluate(async () => {
    const { urls } = await fetch('/paket.json').then((res) => res.json());
    return urls.filter((url: string) => url.endsWith('/'));
  });
  expect(paths.length).toBeGreaterThanOrEqual(53);
  await page.locator('.sound').tap();
  for (const level of levels) {
    await page.locator('.level').tap();
    await checkTouch(page, true);
    await page.locator('.level-item[data-mode="' + level + '"]').tap();
    for (const path of paths) {
      await page.goto(path);
      await expect(page.locator('body')).toHaveAttribute('data-mode', level);
      await checkTouch(page, true);
    }
  }
});

test('Bila putar otomatis ditolak, satu ketukan memutar cerita dan tombol suara menghentikannya', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let denied = false;
    HTMLMediaElement.prototype.play = function () {
      if (!denied && this.src.endsWith('/mulai.mp3')) {
        denied = true;
        return Promise.reject(new DOMException('Butuh ketukan', 'NotAllowedError'));
      }
      return play.call(this);
    };
  });
  await page.goto('/');
  await choose(page, 'paud');
  await page.locator('#start').tap();
  const button = page.locator('[data-listen=mulai]');
  await expect(button).toHaveText('Ketuk untuk dengar');
  await page.setViewportSize({ width: 320, height: 568 });
  await page.locator('.diorama canvas').waitFor();
  for (const level of levels) {
    if (level !== 'paud') await choose(page, level);
    await page.evaluate(() => window.scrollTo(0, 0));
    await checkTouch(page);
    await expect(button).toHaveText('Ketuk untuk dengar');
    await expect(page.locator('#board')).toBeInViewport({ ratio: 1 });
  }
  await button.tap();
  await heard(page, 'mulai');
  await expect(button).toHaveText('Jeda');
  await page.locator('.sound').tap();
  await expect(button).toHaveText('Dengar cerita');
  await expect(page.locator('[data-audio-error]')).toBeHidden();
});

// Count only browser frame intervals that include work on the WebGL canvas.
// A render may have several passes (e.g. shadows). Count each interval once.
async function watchCanvas(page: Page) {
  await page.addInitScript(() => {
    const clear = WebGL2RenderingContext.prototype.clear;
    let paints = 0;
    WebGL2RenderingContext.prototype.clear = function (mask) {
      if (this.canvas instanceof HTMLCanvasElement) this.canvas.dataset.paints = String(++paints);
      clear.call(this, mask);
    };
  });
}

test('Enam kendaraan dapat bergantian pada satu kanvas untuk tiga jenjang', async ({ page }, info) => {
  const measure = process.env.UKUR_ANIMASI === '1';
  if (measure) {
    test.slow();
    await watchCanvas(page);
  }
  await page.goto('/perjalanan/');
  await page.locator('.sound').tap();
  const figure = page.locator('.diorama');
  await expect(figure.locator('canvas')).toBeVisible({ timeout: 20000 });
  for (const level of levels) {
    await choose(page, level);
    for (const v of ['kereta', 'mobil', 'motor', 'bus', 'pesawat', 'kapal']) {
      await page.locator('[data-vehicle="' + v + '"]').tap();
      await expect(figure).toHaveAttribute('data-route', v, { timeout: 12000 });
      await expect(figure.locator('canvas')).toHaveCount(1);
      await expect(figure.locator('.info')).toBeHidden();
      await expect(page.locator('#board')).toBeEnabled();
      if (measure) {
        await expect(figure).toHaveAttribute('data-phase', 'moving', { timeout: 15000 });
        const times = await figure.locator('canvas').evaluate(async (canvas) => {
          const el = canvas as HTMLCanvasElement;
          const frames: number[] = [];
          const start = performance.now();
          let last = el.dataset.paints;
          while (performance.now() - start < 1800) {
            const now = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
            if (last === el.dataset.paints) continue;
            frames.push(now);
            last = el.dataset.paints;
          }
          return frames;
        });
        expect(times.length).toBeGreaterThan(1);
        const gaps = times.slice(1).map((t, i) => t - times[i]).sort((a, b) => a - b);
        const rate = (1000 * gaps.length) / (times.at(-1)! - times[0]);
        const p95 = gaps[Math.ceil(gaps.length * 0.95) - 1];
        console.log(['WebGL', info.project.name, level, v, rate.toFixed(1), p95.toFixed(1),
          gaps.filter((dt) => dt > 50).length].join(','));
      }
    }
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await checkTouch(page);
  await expect(page.locator('#board')).toBeInViewport({ ratio: 1 });
  await expect(figure).toHaveAttribute('data-route', 'kapal');
  await page.setViewportSize({ width: 390, height: 664 });
  await expect(figure.locator('canvas')).toBeVisible();
});

test('Paket luring memuat narasi dan efek yang dapat didekode', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pendamping/');
  await expect(page.locator('#narration-note')).toContainText('Kang Yahya');
  await page.locator('#download').tap();
  await expect(page.locator('#status')).toContainText('Paket lengkap', { timeout: 32000 });
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await context.setOffline(true);
  await page.goto('/doa/keluar/');
  await page.locator('.listen').tap();
  await expect(page.locator('.listen')).toHaveText('Jeda');
  await heard(page, (await page.locator('.listen').getAttribute('data-listen'))!);
  // Check the actual offline audio against the current recordings, even if a
  // previous release used the same URLs for a different narrator.
  const expected = Object.fromEntries(Object.keys(lines).map((id) => {
    const path = '/audio/' + id + '.mp3';
    const digest = createHash('sha256').update(readFileSync('public' + path)).digest('hex');
    return [path, digest];
  }));
  const results = await page.evaluate(async (names) => {
    const { urls } = (await fetch('/paket.json').then((r) => r.json())) as { urls: string[] };
    const files = urls.filter((path) => path.endsWith('.mp3'));
    const failed: string[] = [];
    const stories: Record<string, string> = {};
    const decoder = new OfflineAudioContext(1, 1, 44100);
    for (const file of files) {
      try {
        const response = await fetch(file);
        const data = await response.arrayBuffer();
        if (names.includes(file)) {
          const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
          stories[file] = Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
        }
        const buffer = await decoder.decodeAudioData(data);
        if (!response.ok || !buffer.duration || !buffer.getChannelData(0).some((x) => Math.abs(x) > 0.001))
          failed.push(file);
      } catch {
        failed.push(file);
      }
    }
    const partial = await fetch('/audio/mulai.mp3', { headers: { Range: 'bytes=100-159' } });
    return {
      failed,
      stories,
      fx: files.filter((path) => path.startsWith('/audio/efek/')).length,
      beds: files.filter((path) => path.startsWith('/audio/suasana/')).length,
      files: files.length,
      status: partial.status,
      length: (await partial.arrayBuffer()).byteLength,
    };
  }, Object.keys(expected));
  expect(results.stories).toEqual(expected);
  expect(results).toMatchObject({ failed: [], status: 206, length: 60 });
  expect(results.files).toBeGreaterThanOrEqual(53);
  expect(results.fx).toBeGreaterThanOrEqual(15);
  expect(results.beds).toBe(7);
  await page.goto('/perjalanan/kapal/kendaraan/');
  await page.locator('[data-correct=yes]').tap();
  await heard(page, 'gesper');
  await context.setOffline(false);
  await page.goto('/pendamping/');
  await page.locator('#remove').tap();
  await page.locator('.erase').tap();
  await expect(page.locator('#status')).toHaveText('Unduhan sudah dihapus.');
});

test('Kanvas berhenti saat membaca di bawahnya lalu bergerak lagi saat kembali', async ({ page }) => {
  await watchCanvas(page);
  await page.goto('/perjalanan/kapal/pulang/');
  const canvas = page.locator('.diorama canvas');
  const paints = async () => Number(await canvas.getAttribute('data-paints'));
  await expect(canvas).toBeInViewport({ timeout: 15000 });
  await expect.poll(paints).toBeGreaterThan(4);
  await page.locator('.finish').scrollIntoViewIfNeeded();
  await expect(canvas).not.toBeInViewport();
  const afterFrames = async (n: number) =>
    page.evaluate(async (n) => {
      for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame);
    }, n);
  await afterFrames(4);
  const idle = await paints();
  await afterFrames(10);
  expect(await paints()).toBe(idle);
  await canvas.scrollIntoViewIfNeeded();
  await expect.poll(paints).toBeGreaterThan(idle + 3);
  await expect(page.locator('.diorama')).toHaveAttribute('data-phase', 'moving');
});
