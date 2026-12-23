import { test, expect, type Page } from '@playwright/test';
const errors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  errors.set(page, []);
  page.on('pageerror', (error) => errors.get(page)!.push(error.message));
  page.on('console', (e) => {
    if (e.type() === 'error') errors.get(page)!.push(e.text());
  });
});
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]));
async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.body.scrollWidth - innerWidth), page.url()).toBeLessThanOrEqual(
    1,
  );
}
for (const mode of ['paud', 'awal', 'lanjut']) {
  for (const vehicle of ['kereta', 'mobil', 'motor', 'bus', 'pesawat', 'kapal']) {
    test(mode + ' · ' + vehicle + ' sampai kartu pos', async ({ page }) => {
      await page.setViewportSize({
        width: mode === 'paud' ? 360 : mode === 'awal' ? 1024 : 1280,
        height: 780,
      });
      await page.goto('/');
      await page.locator('.level').click();
      await page.locator('[data-mode="' + mode + '"].level-item').click();
      await page.locator('#start').click();
      await page.locator('[data-vehicle="' + vehicle + '"]').click();
      await expect(page.locator('#board')).toHaveText(
        'Naik ' + (vehicle === 'kapal' ? 'kapal laut' : vehicle),
      );
      await page.locator('#board').click();
      await expect(page.locator('.stop')).toHaveCount(6);
      await page.locator('.stop').first().click();
      await page.locator('.open-door').click();
      await expect(page.locator('.arabic:visible')).toHaveCount(mode === 'awal' ? 4 : 1);
      await page.locator('.try').click();
      await expect(page.locator('.arabic:visible')).toHaveCount(0);
      await page.locator('.try').click();
      await page.locator('.next').click();
      for (const id of ['kendaraan', 'bukit', 'singgah', 'tujuan']) {
        await expect(page).toHaveURL(new RegExp('/' + vehicle + '/' + id + '/$'));
        await checkWidth(page);
        await page.locator('[data-correct="no"]:visible').click();
        await expect(page.locator('.feedback:visible')).toHaveCount(1);
        await page.locator('[data-correct="yes"]:visible').click();
        if (mode === 'lanjut') {
          await expect(page.locator('.unit:visible .reason')).toBeVisible();
          await expect(page.locator('.unit:visible .next, .unit:visible .downhill')).toBeHidden();
          await page.locator('[data-reason=no]:visible').click();
          await expect(page.locator('.unit:visible .reason [role=status]')).not.toBeEmpty();
          await page.locator('[data-reason=yes]:visible').click();
          await expect(page.locator('.unit:visible .reason.solved')).toBeVisible();
        } else {
          await expect(page.locator('.reason:visible')).toHaveCount(0);
        }
        if (id === 'bukit') {
          await page.locator('.downhill').click();
          await page.locator('[data-correct="yes"]:visible').click();
          if (mode === 'lanjut') await page.locator('[data-reason=yes]:visible').click();
          await expect(page.locator('.unit:visible .arabic')).toContainText('سُبْحَانَ');
        }
        await page.locator('.next:visible').click();
      }
      await expect(page.locator('[data-phrase]')).toHaveCount(8);
      await expect(page.locator('.arabic:visible')).toHaveCount(
        mode === 'paud' ? 1 : mode === 'awal' ? 26 : 8,
      );
      if (mode === 'lanjut') {
        await page.locator('[data-sort=pulang]').click();
        await expect(page.locator('.finish')).toBeHidden();
        for (const key of ['keluar', 'safar', 'singgah', 'pulang'])
          await page.locator('[data-sort=' + key + ']').click();
      }
      await page.locator('.finish').click();
      await expect(page.locator('[data-card="' + vehicle + '"]')).toBeVisible();
      await page.locator('.brand').click();
      await expect(page.locator('#start')).toHaveText('Lanjutkan');
      await expect(page.locator('#start')).toHaveAttribute('href', '/perjalanan/' + vehicle + '/pulang/');
      await expect(page.locator('#choose')).toHaveAccessibleName('Pilih kendaraan lainnya');
      await expect(page.locator('#choose .switch img')).toBeVisible();
      await page.locator('#choose').click();
      await expect(page.locator('.option')).toHaveCount(6);
    });
  }
}
test('Dua ketukan membuka doa singgah tanpa 3D, audio dan mode kelas', async ({ page }) => {
  const resources: string[] = [];
  page.on('request', (r) => resources.push(r.url()));
  await page.goto('/');
  await page.getByRole('link', { name: 'Buka doa' }).click();
  await page.getByRole('link', { name: 'Saat singgah' }).click();
  await expect(page.locator('[lang=ar][dir=rtl]')).toHaveCount(2);
  expect(resources.filter((r) => /\.glb|scene\.|\.mp3/.test(r))).toEqual([]);
  const button = page.locator('.listen');
  await button.click();
  await expect(button).toHaveText('Jeda');
  await button.click();
  await expect(button).toHaveText('Teruskan');
  await button.click();
  await page.locator('.sound').click();
  await expect(button).toHaveText('Dengar cerita');
  await page.locator('#latin').click();
  await expect(page.locator('.latin:visible')).toHaveCount(0);
  await page.locator('#classroom').click();
  await expect(page.locator('nav')).toBeHidden();
  await page.locator('#practice').click();
  await expect(page.locator('.arabic:visible')).toHaveCount(0);
  await expect(page.locator('#practice')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#practice svg:visible')).toHaveCount(1);
  await page.locator('#practice').click();
  await expect(page.locator('#practice')).toHaveAttribute('aria-expanded', 'true');
  await page.locator('#classroom').click();
  await expect(page.locator('nav')).toBeVisible();
});
test('Ukuran sempit, tablet, laptop dan proyektor', async ({ page }) => {
  for (const width of [320, 390, 600, 768, 820, 900, 901, 960, 1024, 1180, 1280, 1600, 1920]) {
    await page.setViewportSize({ width, height: width > 1200 ? 810 : width === 1180 ? 683 : 680 });
    for (const path of [
      '/',
      '/doa/pulang/',
      '/perjalanan/',
      '/perjalanan/bus/',
      '/perjalanan/bus/kendaraan/',
      '/doa/',
      '/perjalanan/bus/bukit/',
      '/perjalanan/pesawat/',
      '/perjalanan/pesawat/kendaraan/',
      '/perjalanan/pesawat/bukit/',
      '/perjalanan/kapal/',
      '/perjalanan/kapal/kendaraan/',
      '/perjalanan/kapal/bukit/',
      '/pendamping/',
      '/kenangan/',
    ]) {
      await page.goto(path);
      await checkWidth(page);
      if (path === '/perjalanan/' && width > 800) {
        await expect(page.locator('#board')).toBeInViewport({ ratio: 1 });
      }
      if (path === '/') {
        const first = await page.locator('.btn').last().boundingBox();
        const model = await page.locator('.poster').boundingBox();
        if (width > 800)
          expect(first!.x + first!.width, 'Tombol masuk ke gambar pada ' + width).toBeLessThan(model!.x + 18);
      }
    }
  }
});
test('Mode kelas dan tombol kembali saat penyimpanan diblokir', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw Error('Ditolak');
      },
    }),
  );
  await page.goto('/doa/turun/');
  await page.locator('#classroom').click();
  await page.locator('#latin').click();
  await page.locator('.back').click();
  await expect(page.locator('li a')).toHaveCount(6);
  await page.goto('/perjalanan/kereta/rumah/');
  await page.locator('.open-door').click();
  await expect(page.locator('.next')).toBeVisible();
});
test('Hapus progres hanya sesudah konfirmasi, preferensi tetap disimpan', async ({ page }) => {
  await page.goto('/perjalanan/mobil/pulang/');
  await page.locator('.finish').click();
  await page.getByRole('link', { name: 'Pendamping' }).click();
  await page.locator('#sound').uncheck();
  await page.locator('#motionOff').check();
  await page.locator('#latin').uncheck();
  await page.locator('#classroom').check();
  await page.locator('#change-mode').click();
  await page.keyboard.press('Escape');
  await page.locator('#clear').click();
  await page.getByText('Batal').click();
  await page.locator('.brand').click();
  await expect(page.locator('#start')).toHaveText('Lanjutkan');
  await page.goto('/pendamping/');
  await page.locator('#clear').click();
  await page.locator('.erase').click();
  await page.locator('.brand').click();
  await expect(page.locator('#start')).toHaveText('Mulai perjalanan');
  await page.getByRole('link', { name: 'Kenangan' }).click();
  await expect(page.locator('#empty')).toBeVisible();
  await expect(page.locator('.sound')).toHaveAttribute('aria-pressed', 'false');
});
test('Paket luring memuat ulang HTML, GLB dan potongan audio', async ({ page, context }) => {
  await page.goto('/pendamping/');
  await page.locator('#download').click();
  await expect(page.locator('#status')).toContainText('Paket lengkap', { timeout: 18000 });
  await context.setOffline(true);
  await page.goto('/doa/pulang/');
  await expect(page.locator('[data-phrase]')).toHaveCount(8);
  await expect(page.locator('.arabic:visible')).toHaveCount(26);
  await page.locator('.listen').click();
  await expect(page.locator('.listen')).toHaveText('Jeda');
  await page.goto('/perjalanan/bus/bukit/');
  await page.locator('.poster').evaluate((i: HTMLImageElement) => i.decode());
  await page.goto('/perjalanan/bus/kendaraan/');
  await page
    .locator('.answer img')
    .evaluateAll((imgs) => Promise.all(imgs.map((img) => (img as HTMLImageElement).decode())));
  const statuses = await page.evaluate(async () => [
    (await fetch('/audio/rute-bus.mp3', { headers: { Range: 'bytes=10-45' } })).status,
    (await fetch('/models/koper.glb')).status,
    (await fetch('/models/halte.glb')).status,
    (await fetch('/images/tertutup.webp')).status,
    (await fetch('/audio/mulai.mp3', { headers: { Range: 'bytes=0-200' } })).status,
    (await fetch('/audio/efek/gesper.mp3', { headers: { Range: 'bytes=0-80' } })).status,
    (await fetch('/models/bandara.glb')).status,
    (await fetch('/models/pesawat.glb')).status,
    (await fetch('/images/gerak/gesper.webp')).status,
    (await fetch('/models/kapal.glb')).status,
    (await fetch('/models/pelabuhan.glb')).status,
    (await fetch('/images/gerak/pelampung.webp')).status,
    (await fetch('/audio/efek/layar.mp3', { headers: { Range: 'bytes=4-94' } })).status,
    (await fetch('/audio/efek/dermaga.mp3')).status,
  ]);
  expect(statuses).toEqual([206, 200, 200, 200, 206, 206, 200, 200, 200, 200, 200, 200, 206, 200]);
  await page.goto('/perjalanan/kapal/kendaraan/');
  await page.locator('[data-correct=yes]').click();
  await expect(page.locator('.feedback')).toContainText('jaket pelampung');
  await page.goto('/perjalanan/pesawat/kendaraan/');
  await page.locator('[data-correct=yes]').click();
  await expect(page.locator('.replay')).toBeVisible();
  await page.locator('[data-listen=kabin]').click();
  await expect(page.locator('[data-listen=kabin]')).toHaveText('Jeda');
  await page.goto('/pendamping/');
  await expect(page.locator('#status')).toContainText('Paket lengkap');
  await context.setOffline(false);
  await page.locator('#remove').click();
  await page.locator('.erase').click();
  await expect(page.locator('#status')).toHaveText('Unduhan sudah dihapus.');
  expect(await page.evaluate(() => caches.keys())).toEqual([]);
});
test.describe('WebGL', () => {
  test.use({ reducedMotion: 'no-preference' });
  test('Mulai membuka koper, jeda, lanjut dan ulangi pada satu kanvas', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.locator('#start').click();
    const figure = page.locator('figure.diorama');
    const toggle = figure.locator('.motion');
    await expect(figure).toHaveAttribute('data-phase', 'opening');
    await expect(page.locator('[data-listen=mulai]')).toHaveText('Jeda');
    await toggle.click();
    await expect(figure).toHaveAttribute('data-phase', 'paused');
    await expect(toggle).toHaveText('Lanjut gerak');
    await page.locator('[data-listen=mulai]').click();
    await expect(page.locator('[data-listen=mulai]')).toHaveText('Teruskan');
    await page.locator('[data-listen=mulai]').click();
    await figure.locator('.turn').click();
    await expect(figure).toHaveAttribute('data-phase', 'paused');
    await toggle.click();
    await expect(figure).toHaveAttribute('data-phase', 'moving', { timeout: 12000 });
    await expect(figure).toHaveAttribute('data-phase', 'idle', { timeout: 15000 });
    await expect(toggle).toHaveText('Ulangi gerak');
    await toggle.click();
    await expect(figure).toHaveAttribute('data-phase', 'opening');
    await expect(page.locator('canvas')).toHaveCount(1);
    await expect(page.locator('#board')).toBeInViewport({ ratio: 1 });
  });
  test('Pilihan terbaru berlaku saat unduhan tumpang tindih, lalu peta membacakan rute', async ({ page }) => {
    await page.goto('/perjalanan/');
    const figure = page.locator('.diorama');
    await expect(figure).toHaveAttribute('data-route', 'kereta');
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/models/mobil.glb', async (request) => {
      await pending;
      await request.continue();
    });
    const first = page.waitForRequest('**/models/mobil.glb');
    const loaded = page.waitForResponse('**/models/mobil.glb');
    await page.locator('[data-vehicle=mobil]').click();
    await first;
    await page.locator('[data-vehicle=motor]').click();
    await expect(figure).toHaveAttribute('data-route', 'motor');
    await page.locator('[data-vehicle=bus]').click();
    await expect(figure).toHaveAttribute('data-route', 'bus');
    release();
    await loaded;
    await expect(figure).toHaveAttribute('data-phase', 'moving', { timeout: 12000 });
    await expect(figure).toHaveAttribute('data-route', 'bus');
    await expect(page.locator('canvas')).toHaveCount(1);
    await page.locator('#board').click();
    await expect(page.locator('[data-listen=rute-bus]')).toHaveText('Jeda');
    await expect(figure).toHaveAttribute('data-route', 'bus');
    await page.locator('.sound').click();
    await expect(page.locator('[data-listen=rute-bus]')).toHaveText('Dengar cerita');
    await page.locator('[data-listen=rute-bus]').click();
    await expect(page.locator('[data-listen=rute-bus]')).toHaveText('Jeda');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('canvas')).toHaveCount(0);
  });
  test('Model dan kamera hidup saat diminta, satu kanvas, beralih ke gambar', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('canvas')).toHaveCount(0);
    await page.locator('.turn').click();
    await expect(page.locator('canvas')).toHaveCount(1);
    await page.locator('.reset').click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(page.locator('canvas')).toHaveCount(0);
    await expect(page.locator('.poster')).toBeVisible();
  });
  test('Semua rute memuat model yang dipilih', async ({ page }) => {
    for (const name of ['mobil', 'bus', 'motor', 'kereta', 'pesawat', 'kapal']) {
      await page.goto('/perjalanan/' + name + '/kendaraan/');
      await expect(page.locator('canvas')).toBeVisible();
      await page.locator('[data-correct="yes"]').click();
      await expect(page.locator('.boarding')).toBeVisible();
    }
  });
});

test('Mode tenang menampilkan pilihan terbaru tanpa unduhan GLB dan suara', async ({ page }) => {
  const assets: string[] = [];
  page.on('request', (r) => {
    if (/\.glb$|\.mp3$/.test(r.url())) assets.push(r.url());
  });
  await page.goto('/');
  await page.locator('.sound').click();
  await page.locator('#start').click();
  await page.locator('[data-vehicle=mobil]').click();
  await expect(page.locator('.poster')).toHaveAttribute('src', '/images/mobil.webp');
  await expect(page.locator('.motion')).toBeHidden();
  await page.locator('#board').click();
  await expect(page.locator('[data-listen=rute-mobil]')).toHaveText('Dengar cerita');
  expect(assets).toEqual([]);
});

test('Tanpa WebGL, latihan tetap interaktif dan tidak meminta model', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      name: string,
      ...options: unknown[]
    ) {
      return name.startsWith('webgl') ? null : Reflect.apply(get, this, [name, ...options]);
    } as typeof get;
  });
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto('/perjalanan/kereta/kendaraan/');
  await expect(page.locator('.diorama .info')).toContainText('Tampilan gambar');
  await page.locator('[data-correct=yes]').click();
  await expect(page.locator('.next')).toBeVisible();
  expect(requests.filter((r) => r.endsWith('.glb'))).toEqual([]);
});
test('Navigasi papan ketik dan pergantian jenjang', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  for (let n = 0; n < 6; n++) await page.keyboard.press('Tab');
  await expect(page.locator('.level')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'paud');
  await page.keyboard.press('Tab');
  await expect(page.locator('#start')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.locator('.option').last().focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/perjalanan\/kapal\/$/);
});
test('Pintu 3D, lereng dan kartu doa yang terbaca tanpa skrip', async ({ page, browser }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/perjalanan/kereta/rumah/');
  await expect(page.locator('canvas')).toBeVisible();
  await page.locator('.open-door').click();
  await expect(page.locator('.arabic:visible')).toHaveCount(4);
  await page.goto('/perjalanan/kereta/bukit/');
  await expect(page.locator('canvas')).toBeVisible();
  await page.locator('[data-correct=yes]:visible').click();
  await page.locator('.downhill').click();
  await expect(page.locator('.diorama')).toHaveAttribute('data-hill', 'turun');
  const staticPage = await browser.newPage({ javaScriptEnabled: false });
  await staticPage.goto(new URL('/doa/pulang/', page.url()).href);
  await expect(staticPage.locator('[data-phrase]')).toHaveCount(8);
  await expect(staticPage.locator('.arabic:visible')).toHaveCount(26);
  await staticPage.close();
});
test('Ukuran beranda dan pemuatan opsional model', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/', { waitUntil: 'networkidle' });
  const result = await page.evaluate(() =>
    [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')].map((r) => ({
      url: r.name,
      bytes: (r as PerformanceResourceTiming).transferSize,
    })),
  );
  expect(result.filter((r) => /scene\.|\.glb|\.mp3/.test(r.url))).toEqual([]);
  const size = result.reduce((total, r) => total + r.bytes, 0);
  console.log('Beranda awal', size, 'byte');
  expect(size).toBeLessThan(600000);
});

test('Semua bacaan dan navigasi halaman statis', async ({ page }) => {
  await page.goto('/doa/');
  const paths = await page.locator('li a').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')!));
  expect(paths).toHaveLength(6);
  for (const href of paths) {
    await page.goto(href);
    await expect(page.locator('.sheet .arabic').first()).toBeVisible();
    await expect(page.locator('.reference a')).toHaveAttribute('href', /^https:\/\/sunnah\.com\//);
    await page.locator('.actions a').click();
  }
  await expect(page).toHaveURL(/\/doa\/$/);
  await page.locator('.note a').click();
  await expect(page.locator('.ref')).toHaveCount(4);
  await page.getByRole('link', { name: 'Kenangan' }).click();
  await page.locator('.actions a').click();
  await expect(page).toHaveURL(/\/perjalanan\/$/);
  await page.locator('.back').click();
  await expect(page.locator('#start')).toBeVisible();
});

test('Peta, halaman lengkap, kontrol latihan, dan kartu tersimpan', async ({ page }) => {
  await page.goto('/perjalanan/kereta/');
  await page.locator('.back').click();
  await expect(page.locator('.option')).toHaveCount(6);
  await page.goto('/perjalanan/kereta/');
  await page.locator('[data-id=kendaraan]').click();
  await page.locator('[data-correct=yes]').click();
  await page.locator('.more summary').click();
  await expect(page.locator('[data-phrase]:visible')).toHaveCount(7);
  await expect(page.locator('.arabic:visible')).toHaveCount(24);
  await page.locator('.open-book').click();
  await expect(page).toHaveURL(/\/doa\/safar\/$/);
  await page.goto('/perjalanan/kereta/kendaraan/');
  await page.locator('.prev a').click();
  await page.locator('.back').click();
  for (const id of ['bukit', 'singgah', 'tujuan']) {
    await page.locator('[data-id=' + id + ']').click();
    await expect(page).toHaveURL(new RegExp('/' + id + '/$'));
    await page.locator('.back').click();
  }
  await page.locator('[data-id=pulang]').click();
  await page.locator('.finish').click();
  await page.locator('.listen').click();
  await expect(page.locator('.listen')).toHaveText('Jeda');
  await page.locator('[data-card=kereta] a').click();
  await expect(page.locator('[data-id=pulang]')).toHaveAttribute('aria-current', 'step');
});

test('Teks pembuka, kontrol cerita dan deskripsi kendaraan', async ({ page }) => {
  await page.goto('/perjalanan/');
  await expect(page.locator('.page-head p')).toHaveText(
    'Assalamualaikum! Hari ini kita mau safar. Mau naik apa?',
  );
  await expect(page.getByRole('button', { name: 'Bus', exact: true })).toHaveAccessibleDescription(
    'Terminal menuju lembah',
  );
  const listen = page.locator('[data-listen=mulai]');
  const clip = page.waitForResponse('**/audio/mulai.mp3');
  await listen.click();
  expect((await clip).ok()).toBeTruthy();
  await expect(listen).toHaveText('Jeda');
  await expect(listen.locator('svg:visible')).toHaveCount(1);
  await listen.click();
  await expect(listen).toHaveText('Teruskan');
  await expect(listen.locator('svg:visible')).toHaveCount(1);
});

test('Pilihan bergambar sejajar, petunjuk dan hasil terbaca dengan papan ketik', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const [path, first, second] of [
    ['kereta/kendaraan', 'tepi', 'batas'],
    ['mobil/kendaraan', 'sabuk', 'topi'],
    ['motor/kendaraan', 'topi', 'helm'],
    ['bus/kendaraan', 'rak', 'lorong'],
    ['pesawat/kendaraan', 'bantal', 'gesper'],
    ['kapal/kendaraan', 'pelampung', 'jas'],
    ['motor/tujuan', 'meja', 'sampah'],
  ]) {
    await page.goto('/perjalanan/' + path + '/');
    const pictures = page.locator('.answer img');
    await expect(pictures).toHaveCount(2);
    await expect(pictures.first()).toHaveAttribute('src', '/images/ikon/' + first + '.webp');
    await expect(pictures.last()).toHaveAttribute('src', '/images/ikon/' + second + '.webp');
    const positions = await pictures.evaluateAll(async (nodes) =>
      Promise.all(
        nodes.map(async (node) => {
          await (node as HTMLImageElement).decode();
          return node.getBoundingClientRect().top;
        }),
      ),
    );
    expect(Math.abs(positions[0] - positions[1])).toBeLessThan(1);
    await checkWidth(page);
    await page.locator('[data-correct=no]').press('Space');
    await expect(page.locator('.feedback > svg:first-child')).toBeVisible();
    await expect(page.locator('.feedback > svg:visible')).toHaveCount(1);
    await page.locator('[data-correct=yes]').press('Enter');
    await expect(page.locator('.feedback > svg:nth-child(2)')).toBeVisible();
    await expect(page.locator('.feedback > svg:visible')).toHaveCount(1);
    await expect(page.locator('.feedback span')).not.toBeEmpty();
  }
});

test('Ikon tahap konsisten dari peta ke doa dan tetap ada setelah mengurutkan', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const names = ['keluar', 'safar', 'bukit', 'singgah', 'tujuan', 'pulang'];
  await page.goto('/perjalanan/motor/');
  for (const [i, key] of names.entries()) {
    await expect(page.locator('.stop img').nth(i)).toHaveAttribute('src', '/images/ikon/' + key + '.webp');
  }
  await page.locator('a[href="/doa/"]').click();
  const order = ['keluar', 'safar', 'singgah', 'pulang'];
  for (const id of order) {
    await expect(page.locator('a[href="/doa/' + id + '/"] img')).toHaveAttribute(
      'src',
      '/images/ikon/' + id + '.webp',
    );
  }
  await page.locator('.level').click();
  await page.locator('.level-item[data-mode=lanjut]').click();
  await page.goto('/perjalanan/motor/pulang/');
  for (const [index, id] of order.entries()) {
    const button = page.locator('[data-sort=' + id + ']');
    await button.click();
    await expect(button.locator('img')).toHaveAttribute('src', '/images/ikon/' + id + '.webp');
    await expect(button.locator('.number')).toHaveText(index + 1 + '.');
  }
  await expect(page.locator('.finish')).toBeVisible();
});

test('Reaksi bergerak di tempat, pindah ke hasil, dan dapat diulang', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/perjalanan/pesawat/kendaraan/');
  const wrong = page.locator('[data-correct=no]');
  const right = page.locator('[data-correct=yes]');
  const tap = page.waitForResponse('**/audio/efek/ketuk.mp3');
  await wrong.click();
  await expect(wrong.locator('.poses')).toBeVisible();
  expect((await tap).ok()).toBeTruthy();
  const buckle = page.waitForResponse('**/audio/efek/gesper.mp3');
  await right.press('Enter');
  const repeat = page.getByRole('button', { name: 'Ulangi gerak dan bunyi sabuk pengaman' });
  await expect(repeat.locator('.poses')).toBeVisible();
  expect((await buckle).ok()).toBeTruthy();
  await expect(page.locator('.poses')).toHaveCount(0);
  await repeat.click();
  await expect(repeat.locator('.poses')).toHaveCSS('background-image', /gerak\/gesper/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.poses')).toHaveCount(0);
  await expect(page.locator('.replay')).toHaveAccessibleName('Ulangi bunyi sabuk pengaman');
  await page.locator('.sound').click();
  await expect(page.locator('.replay')).toBeDisabled();
  await expect(page.locator('.next')).toBeVisible();
});

test('Sakelar efek terpisah dari narasi, mode tenang melewati semua gerak jawaban', async ({ page }) => {
  const assets: string[] = [];
  page.on('request', (r) => {
    if (/\/efek\/|\/gerak\//.test(r.url())) assets.push(r.url());
  });
  await page.goto('/pendamping/');
  await page.locator('#effects').uncheck();
  await page.reload();
  await expect(page.locator('#effects')).not.toBeChecked();
  await expect(page.locator('#sound')).toBeChecked();
  await page.goto('/perjalanan/bus/kendaraan/');
  await page.locator('[data-listen=tas]').click();
  await expect(page.locator('[data-listen=tas]')).toHaveText('Jeda');
  await page.locator('[data-correct=no]').click();
  await page.locator('[data-correct=yes]').click();
  await expect(page.locator('.replay')).toBeDisabled();
  await expect(page.locator('.next')).toBeVisible();
  expect(assets).toEqual([]);
});

test('PAUD memutar efek sebelum cerita dan membatalkan antrean jika suara dimatikan', async ({ page }) => {
  await page.goto('/');
  await page.locator('.level').click();
  await page.locator('[data-mode=paud].level-item').click();
  for (const muted of [false, true]) {
    await page.goto('/perjalanan/mobil/kendaraan/');
    const next = page.locator('[data-listen=berangkat]');
    await page.locator('[data-correct=yes]').click();
    await expect(next).toHaveText('Dengar cerita');
    if (muted) await page.locator('.sound').click();
    else await expect(next).toHaveText('Jeda');
  }
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-listen=berangkat]')).toHaveText('Dengar cerita');
});

test('Pesawat berganti rute, terbang dengan suara, dan bisa dijeda', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/perjalanan/');
  const figure = page.locator('.diorama');
  const jet = page.waitForResponse('**/audio/efek/terbang.mp3', { timeout: 20000 });
  await page.locator('[data-vehicle=pesawat]').click();
  await expect(figure).toHaveAttribute('data-route', 'pesawat');
  await expect(page.locator('#board')).toHaveText('Naik pesawat');
  expect((await jet).ok()).toBeTruthy();
  await figure.locator('.motion').click();
  await expect(figure).toHaveAttribute('data-phase', 'paused');
  await page.locator('[data-vehicle=motor]').click();
  await expect(figure).toHaveAttribute('data-route', 'motor');
  await expect(page.locator('canvas')).toHaveCount(1);
  await page.locator('[data-vehicle=pesawat]').click();
  await page.locator('#board').click();
  await expect(page.locator('[data-map=pesawat]')).toBeVisible();
  await page.locator('[data-id=bukit]').click();
  await expect(page.locator('.question:visible')).toContainText('pesawat kita naik');
  await page.locator('[data-correct=yes]:visible').click();
  await page.locator('.downhill').click();
  await expect(page.locator('.diorama')).toHaveAttribute('data-hill', 'turun');
  await expect(page.locator('.question:visible')).toContainText('Pesawat mulai turun');
});

test('Kapal bersuara, bisa dijeda, lalu melanjutkan latihan pelampung dan dek', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    for (const event of ['play', 'pause']) {
      const method = event === 'play' ? 'play' : 'pause';
      const previous = HTMLMediaElement.prototype[method];
      Object.defineProperty(HTMLMediaElement.prototype, method, {
        value(this: HTMLMediaElement) {
          if (this.src.endsWith('/efek/layar.mp3')) document.documentElement.dataset.waves = event;
          return previous.call(this);
        },
      });
    }
  });
  await page.goto('/perjalanan/');
  const figure = page.locator('.diorama');
  const wave = page.waitForResponse('**/audio/efek/layar.mp3', { timeout: 20000 });
  await page.getByRole('button', { name: 'Kapal laut', exact: true }).click();
  await expect(figure).toHaveAttribute('data-route', 'kapal');
  expect((await wave).ok()).toBeTruthy();
  await figure.locator('.motion').click();
  await expect(figure).toHaveAttribute('data-phase', 'paused');
  await expect(page.locator('html')).toHaveAttribute('data-waves', 'pause');
  await figure.locator('.motion').click();
  await expect(figure).toHaveAttribute('data-phase', 'moving');
  await expect(page.locator('html')).toHaveAttribute('data-waves', 'play');
  const horn = page.waitForResponse('**/audio/efek/dermaga.mp3');
  await page.locator('#board').click();
  expect((await horn).ok()).toBeTruthy();
  await expect(page.locator('[data-listen=rute-kapal]')).toHaveText('Jeda');
  await expect(page.locator('[data-id=bukit]')).toContainText('Tangga di kapal');
  await page.locator('[data-id=kendaraan]').click();
  await page.getByRole('button', { name: 'Jas hujan' }).click();
  await expect(page.locator('.feedback')).toContainText('oranye');
  const click = page.waitForResponse('**/audio/efek/gesper.mp3');
  await page.getByRole('button', { name: 'Jaket pelampung' }).click();
  expect((await click).ok()).toBeTruthy();
  const again = page.getByRole('button', { name: 'Ulangi gerak dan bunyi jaket pelampung' });
  await expect(again).toBeVisible();
  await again.click();
  await expect(again.locator('.poses')).toHaveCSS('background-image', /gerak\/pelampung/);
  await page.locator('.next').click();
  await expect(page.locator('.question:visible')).toContainText('dek atas');
  await page.locator('[data-correct=yes]:visible').click();
  await page.locator('.downhill').click();
  await expect(figure).toHaveAttribute('data-hill', 'turun');
  await expect(page.locator('.question:visible')).toContainText('turun tangga');
});

async function changeLevel(page: Page, level: 'paud' | 'awal' | 'lanjut') {
  await page.locator('.level').click();
  await page.locator('.level-item[data-mode="' + level + '"]').click();
}

test('PAUD mengikuti orang tua per baris, bisa mengulang dan melihat semua baris', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 660 });
  await page.goto('/doa/keluar/');
  await changeLevel(page, 'paud');
  await expect(page.locator('.guidance p:visible')).toContainText('Ayah atau Ibu');
  await expect(page.locator('.previous')).toBeDisabled();
  await expect(page.locator('.line:visible [lang=ar][dir=rtl]')).toHaveText('بِسْمِ اللَّهِ،');
  await expect(page.locator('.latin:visible')).toHaveText('Bismillāh,');
  await expect(page.locator('.meaning')).toBeHidden();
  await page.locator('.forward').click();
  await expect(page.locator('.position')).toHaveText('Baris 2 dari 4');
  await expect(page.locator('.latin:visible')).toHaveText('tawakkaltu ‘alallāh,');
  await page.locator('#latin').click();
  await page.locator('.forward').click();
  await expect(page.locator('.latin:visible')).toHaveCount(0);
  await page.locator('#practice').click();
  await expect(page.locator('.steps')).toBeHidden();
  await page.locator('#practice').click();
  await page.locator('#latin').click();
  await expect(page.locator('.latin:visible')).toHaveText('lā ḥaula wa lā quwwata');
  await page.locator('.forward').click();
  await expect(page.locator('.meaning')).toBeVisible();
  await expect(page.locator('.forward')).toHaveText('Ulangi');
  await page.locator('.forward').click();
  await expect(page.locator('.position')).toHaveText('Baris 1 dari 4');
  await page.locator('.show-all').click();
  await expect(page.locator('.line:visible')).toHaveCount(4);
  await expect(page.locator('.steps')).toBeHidden();
  await page.locator('.show-all').click();
  await expect(page.locator('.line:visible')).toHaveCount(1);
  await checkWidth(page);
  await page.goto('/doa/turun/');
  await expect(page.locator('.guide')).toBeHidden();
  await expect(page.locator('.latin')).toHaveText('Subḥānallāh');
});

test('Pergantian jenjang menjaga naskah doa, arti dan urutan saat pulang', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/doa/pulang/');
  const copy = () =>
    page
      .locator('[data-phrase]')
      .evaluateAll((nodes) =>
        nodes.map((node) =>
          ['.arabic', '.latin', '.meaning'].map((key) =>
            Array.from(node.querySelectorAll(key), (el) => el.textContent).join(' '),
          ),
        ),
      );
  const original = await copy();
  await expect(page.locator('.guidance p:visible')).toContainText('satu baris');
  await expect(page.locator('.line:visible')).toHaveCount(26);
  await expect(page.locator('.line [lang="ar"][dir="rtl"] + .latin[dir="ltr"]')).toHaveCount(26);
  await changeLevel(page, 'paud');
  await page.locator('#classroom').click();
  for (let i = 1; i <= 26; i++) {
    await expect(page.locator('.position')).toHaveText('Baris ' + i + ' dari 26');
    await expect(page.locator('.arabic:visible')).toHaveCount(1);
    await expect(page.locator('.latin:visible')).toHaveCount(1);
    await checkWidth(page);
    if (i !== 26) await page.locator('.forward').click();
  }
  await expect(page.locator('[data-phrase=tambahan] .meaning')).toBeVisible();
  await page.locator('.previous').click();
  await expect(page.locator('.position')).toHaveText('Baris 25 dari 26');
  await page.locator('#classroom').click();
  await changeLevel(page, 'lanjut');
  await expect(page.locator('.line:visible')).toHaveCount(8);
  await expect(page.locator('.guidance p:visible')).toContainText('sampai selesai');
  expect(await copy()).toEqual(original);
  await changeLevel(page, 'awal');
  await expect(page.locator('.line:visible')).toHaveCount(26);
  expect(await copy()).toEqual(original);
  await changeLevel(page, 'paud');
  await expect(page.locator('.position')).toHaveText('Baris 25 dari 26');
  await expect(page.locator('.line:visible')).toHaveCount(1);
});

test('Latihan di kapal memakai baris yang sama dan tidak kehilangan jawaban saat beralih jenjang', async ({
  page,
}) => {
  await page.goto('/perjalanan/kapal/kendaraan/');
  await page.locator('[data-correct=yes]').click();
  await expect(page.locator('.arabic:visible')).toHaveCount(3);
  await changeLevel(page, 'paud');
  await expect(page.locator('.arabic:visible')).toHaveCount(1);
  for (let i = 0; i < 3; i++) await page.locator('.forward').click();
  await expect(page.locator('.latin:visible')).toHaveText('Subḥānallażī');
  await page.locator('.try').click();
  await expect(page.locator('.guidance')).toBeHidden();
  await page.locator('.try').click();
  await changeLevel(page, 'lanjut');
  await expect(page.locator('.arabic:visible')).toHaveCount(7);
  await changeLevel(page, 'awal');
  await expect(page.getByRole('button', { name: 'Tandai baris 4', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.locator('.more summary').click();
  await expect(page.locator('.arabic:visible')).toHaveCount(3);
  await page.locator('.more summary').click();
  await page.locator('.sound').click();
  await expect(page.locator('.arabic:visible')).toHaveCount(24);
  await expect(page.locator('.next')).toBeVisible();
});

test('Beranda menyesuaikan ajakan, ikon dan tautan lanjut saat jenjang berubah', async ({ page }) => {
  await page.goto('/');
  const start = page.locator('#start');
  for (const [level, action, icon, prayer] of [
    ['paud', 'Ayo jalan!', 'img', 'Baca doa'],
    ['lanjut', 'Mulai misi', '.compass', 'Latihan doa'],
    ['awal', 'Mulai perjalanan', '.play', 'Buka doa'],
  ]) {
    await page.locator('.level').click();
    await page.locator('.level-item[data-mode="' + level + '"]').click();
    await expect(start).toHaveAccessibleName(action);
    await expect(start.locator(icon)).toBeVisible();
    await expect(start.locator('svg:visible, img:visible')).toHaveCount(1);
    await expect(page.getByRole('link', { name: prayer })).toHaveAttribute('href', '/doa/');
  }
  await page.goto('/perjalanan/kapal/kendaraan/');
  await page.locator('.brand').click();
  await page.locator('.level').click();
  await page.locator('.level-item[data-mode="paud"]').click();
  await expect(start).toHaveAccessibleName('Lanjutkan');
  await expect(start).toHaveAttribute('href', '/perjalanan/kapal/kendaraan/');
});

test('Jawaban baru aktif ketika skrip latihan siap menerima ketukan', async ({ page }) => {
  const ready = Promise.withResolvers<void>();
  await page.route('**/_astro/*.js', async (route) => {
    await ready.promise;
    await route.continue();
  });
  await page.goto('/perjalanan/kapal/kendaraan/', { waitUntil: 'commit' });
  const raincoat = page.getByRole('button', { name: 'Jas hujan' });
  try {
    await expect(raincoat).toBeDisabled();
  } finally {
    ready.resolve();
  }
  await raincoat.click();
  await expect(page.locator('.feedback')).toContainText('oranye');
});

test('Pilihan kendaraan langsung menyesuaikan jenjang dan mempertahankan rute', async ({ page }) => {
  await page.goto('/perjalanan/');
  const option = page.locator('[data-vehicle=bus]');
  await option.click();
  await expect(option).toHaveAccessibleDescription('Terminal menuju lembah');
  await changeLevel(page, 'paud');
  await expect(page.locator('h1')).toHaveText('Mau naik apa?');
  await expect(page.locator('.option small:visible')).toHaveCount(0);
  await expect(option).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.diorama')).toHaveAttribute('data-model', 'bus');
  await changeLevel(page, 'lanjut');
  await expect(page.locator('h1')).toHaveText('Pilih misi perjalanan');
  await expect(option).toHaveAccessibleDescription('Simpan tas');
  await expect(page.locator('#board')).toHaveText('Naik bus');
  await page.locator('#board').click();
  await expect(page.locator('h1')).toHaveText('Peta misimu');
  await expect(page.locator('.stop small:visible')).toHaveCount(6);
  await page.locator('[data-id=kendaraan]').click();
  await page.locator('[data-correct=yes]').click();
  await expect(page.locator('.reason')).toBeVisible();
  await expect(page.locator('.next')).toBeHidden();
  await changeLevel(page, 'paud');
  await expect(page.locator('.reason')).toBeHidden();
  await expect(page.locator('.next')).toBeVisible();
  await changeLevel(page, 'lanjut');
  await page.locator('[data-reason=yes]').press('Enter');
  await expect(page.locator('.next')).toBeVisible();
  await changeLevel(page, 'awal');
  await changeLevel(page, 'lanjut');
  await expect(page.locator('.reason.solved')).toBeVisible();
  await page.locator('.back').click();
  await expect(page.locator('.trail-status')).toHaveText('1 dari 6 tahap sudah dibuka');
  await changeLevel(page, 'awal');
  await expect(page.locator('.trail-status')).toBeHidden();
});

test('Tandai satu baris dari teks atau keyboard dan ikuti barisnya di PAUD', async ({ page }) => {
  await page.goto('/doa/keluar/');
  await page.locator('.latin').nth(1).click();
  const current = page.locator('.marker[aria-pressed=true]');
  await expect(current).toHaveText('2');
  await page.locator('.marker').nth(2).press('Space');
  await expect(current).toHaveText('3');
  await page.locator('#latin').click();
  await changeLevel(page, 'paud');
  await expect(page.locator('.marker:visible')).toHaveCount(0);
  await expect(page.locator('.position')).toHaveText('Baris 3 dari 4');
  await page.locator('.forward').click();
  await changeLevel(page, 'awal');
  await expect(current).toHaveText('4');
  await expect(page.locator('.latin:visible')).toHaveCount(0);
});

test('Pilihan dan tombol naik muat di layar kecil pada semua jenjang', async ({ page }) => {
  await page.goto('/perjalanan/');
  for (const level of ['paud', 'awal', 'lanjut'] as const) {
    await changeLevel(page, level);
    for (const [width, height] of [
      [320, 568],
      [360, 740],
      [390, 844],
      [768, 1024],
      [820, 680],
      [1180, 683],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height });
      await checkWidth(page);
      await expect(page.locator('#board'), level + ' pada ' + width).toBeInViewport({ ratio: 1 });
    }
  }
});
