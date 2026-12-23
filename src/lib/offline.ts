const prefix = 'safarku-';
type Manifest = { urls: string[]; bytes: number; version: string };
type Confirm = (title: string, message: string, action: () => void) => void;
const status = document.querySelector<HTMLElement>('#status')!;
const download = document.querySelector<HTMLButtonElement>('#download')!;
const remove = document.querySelector<HTMLButtonElement>('#remove')!;
const progress = document.querySelector<HTMLProgressElement>('progress')!;
async function saved() {
  return (await caches.keys()).filter((k) => k.startsWith(prefix));
}
async function manifest(): Promise<Manifest> {
  const r = await fetch('/paket.json', { cache: 'no-store' });
  if (!r.ok) throw Error();
  return r.json();
}
async function sync() {
  const keys = await saved();
  remove.hidden = keys.length === 0;
  const available = keys.filter((k) => !k.endsWith('-temp'));
  const pkg = await manifest().catch(() => null);
  const key = available.at(-1);
  const installed = key ? await (await caches.open(key)).match('/paket.json') : undefined;
  const meta: Manifest | undefined = await installed?.json();
  const loaded = key && (await (await caches.open(key)).keys());
  const ready = !!(meta && loaded && loaded.length === meta.urls.length + 1);
  const current = ready && (!pkg || pkg.version === meta?.version);
  status.textContent = current
    ? 'Paket lengkap. Semua rute bisa dibuka tanpa internet.'
    : ready
      ? 'Pembaruan tersedia. Paket lama masih bisa digunakan.'
      : keys.length
        ? 'Paket belum lengkap. Sambungkan internet dan unduh ulang.'
        : pkg
          ? 'Ukuran unduhan sekitar ' + (pkg.bytes / 1e6).toFixed(1).replace('.', ',') + ' MB.'
          : 'Sambungkan internet untuk mengunduh paket.';
  download.hidden = current;
  download.querySelector('span')!.textContent = ready ? 'Perbarui paket' : 'Unduh paket';
}
async function install() {
  download.disabled = remove.disabled = true;
  status.textContent = 'Menyiapkan unduhan…';
  try {
    const pkg = await manifest();
    const key = prefix + pkg.version;
    const previous = await saved();
    const temp = await caches.open(key + '-temp');
    const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await reg.update();
    await navigator.serviceWorker.ready;
    progress.hidden = false;
    progress.value = 0;
    progress.max = pkg.urls.length;
    const pending = pkg.urls.slice();
    const fetchNext = async () => {
      let url;
      while ((url = pending.shift())) {
        const response = await fetch(url, { cache: 'reload' });
        if (!response.ok || response.redirected) throw Error();
        await temp.put(url, response);
        progress.value += 1;
        status.textContent = 'Mengunduh ' + progress.value + ' dari ' + progress.max + ' berkas…';
      }
    };
    const results = await Promise.allSettled(Array.from({ length: 4 }, fetchNext));
    if (results.some((r) => r.status === 'rejected')) throw Error();
    const complete = await caches.open(key);
    for (const url of pkg.urls) await complete.put(url, (await temp.match(url))!);
    await complete.put('/paket.json', new Response(JSON.stringify(pkg)));
    await caches.delete(key + '-temp');
    await Promise.all(previous.filter((k) => k !== key).map((k) => caches.delete(k)));
    await sync();
  } catch {
    status.textContent = 'Unduhan belum selesai. Periksa koneksi dan ruang penyimpanan, lalu coba lagi.';
    remove.hidden = false;
  } finally {
    download.disabled = remove.disabled = false;
    progress.hidden = true;
  }
}
export async function setup(ask: Confirm) {
  if (!('serviceWorker' in navigator) || !('caches' in window)) {
    status.textContent = 'Penyimpanan luring tidak tersedia di peramban atau koneksi ini.';
    return;
  }
  download.onclick = install;
  remove.onclick = () =>
    ask(
      'Hapus unduhan?',
      'Untuk membuka aplikasi lagi, perangkat ini perlu terhubung ke internet. Progres tetap tersimpan.',
      async () => {
        try {
          for (const key of await saved()) await caches.delete(key);
          const registration = await navigator.serviceWorker.getRegistration('/');
          if (registration?.active?.scriptURL === location.origin + '/sw.js')
            await registration.unregister();
          await sync();
          status.textContent = 'Unduhan sudah dihapus.';
        } catch {
          status.textContent = 'Belum bisa menghapus unduhan. Coba lagi.';
        }
      },
    );
  try {
    await sync();
  } catch {
    status.textContent = 'Peramban tidak memberi akses ke penyimpanan luring.';
  }
}
