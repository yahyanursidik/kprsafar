import { z } from 'zod';
import raw from './lafaz.json' with { type: 'json' };
import recordings from './rekaman.json' with { type: 'json' };

const text = z.string().trim().min(1);
const entry = z.object({
  title: text,
  arabic: text.regex(/\p{Script=Arabic}/u),
  latin: text,
  meaning: text,
});
const full = ['b0', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6'] as const;
export const phrases = z
  .record(z.enum(['keluar', ...full, 'naik', 'turun', 'singgah', 'tambahan']), entry)
  .parse(raw);
export type Phrase = keyof typeof phrases;

// Paired word counts for the reading guide. The final line uses the remaining words.
// These are visual groupings only. Joined Latin spellings can cover several Arabic words.
const groups: Record<Phrase, [number, number][]> = {
  keluar: [
    [2, 1],
    [3, 2],
    [4, 5],
  ],
  b0: [
    [2, 2],
    [2, 2],
  ],
  b1: [
    [2, 1],
    [3, 3],
    [2, 3],
  ],
  b2: [[3, 4]],
  b3: [
    [3, 3],
    [2, 2],
    [3, 2],
  ],
  b4: [
    [3, 3],
    [2, 2],
  ],
  b5: [
    [3, 2],
    [2, 1],
  ],
  b6: [
    [4, 4],
    [3, 2],
    [2, 2],
    [2, 2],
  ],
  singgah: [[4, 2]],
  tambahan: [[3, 3]],
  naik: [],
  turun: [],
};

export function readingLines(id: Phrase) {
  const arabic = phrases[id].arabic.split(' ');
  const latin = phrases[id].latin.split(' ');
  const lines = groups[id].map(([a, l]) => ({
    arabic: arabic.splice(0, a).join(' '),
    latin: latin.splice(0, l).join(' '),
  }));
  if (!arabic.length || !latin.length) throw Error('Periksa pembagian bacaan ' + id);
  return [...lines, { arabic: arabic.join(' '), latin: latin.join(' ') }];
}

export const sources = {
  keluar: {
    name: 'HR. Abu Dawud 5095',
    url: 'https://sunnah.com/abudawud:5095',
    note: 'Doa umum ketika keluar rumah.',
  },
  safar: {
    name: 'HR. Muslim 1342',
    url: 'https://sunnah.com/muslim:1342',
    note: 'Takbir tiga kali, doa safar dan tambahan ketika pulang.',
  },
  bukit: {
    name: 'HR. Al-Bukhari 2993',
    url: 'https://sunnah.com/bukhari:2993',
    note: 'Takbir saat menanjak dan tasbih saat menurun.',
  },
  singgah: {
    name: 'HR. Muslim 2708a',
    url: 'https://sunnah.com/muslim:2708a',
    note: 'Bacaan saat singgah di suatu tempat.',
  },
};
export const prayers = {
  keluar: {
    name: 'Keluar rumah',
    order: ['keluar'],
    source: 'keluar',
    narration: 'rumah',
    note: 'Sebelum melangkah keluar rumah.',
  },
  safar: {
    name: 'Memulai safar',
    order: [...full],
    source: 'safar',
    narration: 'berangkat',
    note: 'Setelah duduk di kendaraan untuk memulai safar.',
  },
  naik: {
    name: 'Jalan menanjak',
    order: ['naik'],
    source: 'bukit',
    narration: 'naik',
    note: 'Saat jalan yang kita lalui makin tinggi.',
  },
  turun: {
    name: 'Jalan menurun',
    order: ['turun'],
    source: 'bukit',
    narration: 'turun',
    note: 'Saat jalan yang kita lalui makin rendah.',
  },
  singgah: {
    name: 'Saat singgah',
    order: ['singgah'],
    source: 'singgah',
    narration: 'singgah',
    note: 'Ketika keluarga singgah di penginapan.',
  },
  pulang: {
    name: 'Kembali dari safar',
    order: [...full, 'tambahan'],
    source: 'safar',
    narration: 'pulang',
    note: 'Baca doa safar, lalu lanjutkan dengan tambahan saat pulang.',
  },
} as const;
export type Prayer = keyof typeof prayers;
export const prayerIds = Object.keys(prayers) as Prayer[];

// A recording is optional in preview. Its cues must cover the complete reading in order.
const recording = z.object({
  src: text.regex(/^\/audio\/[a-z0-9_-]+\.(mp3|ogg|m4a)$/),
  durationMs: z.number().int().positive(),
  reviewer: text,
  cues: z.array(
    z.object({
      phraseId: z.enum(Object.keys(phrases) as Phrase[]),
      startMs: z.number().int().nonnegative(),
      endMs: z.number().int().positive(),
    }),
  ),
});
export function validateReading(id: Prayer, input: unknown) {
  const clip = recording.parse(input);
  const order = prayers[id].order;
  if (
    clip.cues.length !== order.length ||
    clip.cues.some(
      (cue, i) =>
        cue.phraseId !== order[i] ||
        cue.endMs <= cue.startMs ||
        cue.endMs > clip.durationMs ||
        (i > 0 && cue.startMs < clip.cues[i - 1].endMs),
    )
  )
    throw Error('Penanda audio tidak cocok untuk ' + id);
  return clip;
}
export const reviewedAudio: Partial<Record<Prayer, ReturnType<typeof validateReading>>> = {};
for (const [key, data] of Object.entries(recordings)) {
  const id = z.enum(prayerIds).parse(key);
  reviewedAudio[id] = validateReading(id, data);
}
