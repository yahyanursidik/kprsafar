import { test, expect, type Page } from '@playwright/test';

declare global {
  interface Window {
    bedTest?: { source: AudioBufferSourceNode; gain: GainNode; ended: boolean; analyser: AnalyserNode };
  }
}

// Listen to actual samples passing through the mixer, independently of network events.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const connect = AudioBufferSourceNode.prototype.connect;
    AudioBufferSourceNode.prototype.connect = function (
      this: AudioBufferSourceNode, destination: AudioNode
    ) {
      if (this.loop && destination instanceof GainNode) {
        const analyser = this.context.createAnalyser();
        destination.connect(analyser);
        const bed = { source: this, gain: destination, ended: false, analyser };
        window.bedTest = bed;
        this.addEventListener('ended', () => { bed.ended = true; });
      }
      return Reflect.apply(connect, this, [destination]);
    } as typeof connect;
  });
});

function meter(page: Page) {
  return page.evaluate(() => {
    const bed = window.bedTest;
    if (!bed || bed.ended) return 'off';
    if (bed.source.context.state !== 'running') return 'paused';
    const samples = new Float32Array(bed.analyser.fftSize);
    bed.analyser.getFloatTimeDomainData(samples);
    if (!samples.some((v) => Math.abs(v) > 0.0001)) return 'silent';
    if (bed.gain.gain.value < 0.30) return 'soft';
    return bed.gain.gain.value > 0.65 ? 'normal' : 'transition';
  });
}

function audioFiles(page: Page) {
  const paths: string[] = [];
  page.on('request', (req) => {
    const path = new URL(req.url()).pathname;
    if (path.endsWith('.mp3')) paths.push(path);
  });
  return paths;
}

test('Suasana mengecil saat narasi dan berhenti saat suara dimatikan', async ({ page }) => {
  const files = audioFiles(page);
  await page.goto('/perjalanan/');
  await page.locator('.listen').tap();
  await expect(page.locator('.listen')).toHaveText('Jeda');
  await expect.poll(() => meter(page)).toBe('soft');
  expect(files).toContain('/audio/efek/koper.mp3');
  expect(files).toContain('/audio/suasana/pagi.mp3');
  await page.locator('.listen').tap();
  await expect.poll(() => meter(page)).toBe('normal');
  await page.locator('.sound').tap();
  await expect.poll(() => meter(page)).toBe('off');
});

test('Setiap kendaraan memiliki latar sendiri, jeda dan pergantian rute mengikuti koper', async ({ page }) => {
  const files = audioFiles(page);
  await page.goto('/perjalanan/');
  const fig = page.locator('.diorama');
  await fig.locator('canvas').waitFor({ timeout: 20000 });
  for (const key of ['kereta', 'mobil', 'motor', 'bus', 'pesawat', 'kapal']) {
    await page.locator('[data-vehicle="' + key + '"]').tap();
    await expect.poll(() => files).toContain('/audio/suasana/' + key + '.mp3');
    await expect(fig).toHaveAttribute('data-route', key);
    await expect.poll(() => meter(page)).toMatch(/normal|soft|transition/);
    if (key === 'kereta' || key === 'bus') {
      await fig.locator('.motion').tap();
      await expect.poll(() => meter(page)).toBe('paused');
      if (key === 'bus') {
        await fig.locator('.motion').tap();
        await expect.poll(() => meter(page)).toMatch(/normal|soft|transition/);
      }
    }
  }
  expect(files).toContain('/audio/efek/balok.mp3');
});

test('Pendamping dapat memilih latar saja, cerita manual, lalu efek tanpa latar', async ({ page }) => {
  const files = audioFiles(page);
  await page.goto('/pendamping/');
  await page.locator('#narration').tap();
  await page.locator('#effects').tap();
  await page.goto('/');
  await page.locator('#start').tap();
  await page.locator('[data-vehicle=mobil]').tap();
  await expect.poll(() => meter(page)).toBe('normal');
  expect(files).toEqual(['/audio/suasana/mobil.mp3']);
  await page.locator('.listen').tap();
  await expect(page.locator('.listen')).toHaveText('Jeda');
  await expect.poll(() => meter(page)).toBe('soft');
  await page.goto('/pendamping/');
  await expect(page.locator('#narration')).not.toBeChecked();
  await page.locator('#effects').tap();
  await page.locator('#ambience').tap();
  files.length = 0;
  await page.goto('/perjalanan/');
  await page.locator('[data-vehicle=kereta]').tap();
  await expect.poll(() => files).toContain('/audio/efek/balok.mp3');
  expect(files.some((f) => f.includes('/suasana/'))).toBe(false);
  expect(await meter(page)).toBe('off');
});

test('Hasil jawaban menghentikan latar dan halaman doa tetap hening', async ({ page }) => {
  const files = audioFiles(page);
  await page.goto('/perjalanan/kapal/kendaraan/');
  await page.locator('.level').tap();
  await page.locator('[data-mode=lanjut].level-item').tap();
  await page.locator('[data-listen=pelampung]').tap();
  await expect.poll(() => meter(page)).toBe('soft');
  await page.locator('[data-correct=yes]').tap();
  await expect.poll(() => meter(page)).toBe('off');
  await page.locator('[data-reason=yes]').tap();
  await expect.poll(() => files).toContain('/audio/efek/cap.mp3');
  files.length = 0;
  await page.goto('/doa/safar/');
  await page.locator('.listen').tap();
  await expect(page.locator('.listen')).toHaveText('Jeda');
  expect(await meter(page)).toBe('off');
  expect(files.some((f) => f.includes('/suasana/'))).toBe(false);
});
