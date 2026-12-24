import { modes, routes, stages, type Mode, type Vehicle, type Stage } from '../data/trip';

export interface Progress {
  last?: { vehicle: Vehicle; stage: Stage };
  visited: Partial<Record<Vehicle, Stage[]>>;
  cards: Vehicle[];
}
interface Settings {
  mode: Mode;
  sound: boolean;
  effects: boolean;
  ambience: boolean;
  narration: boolean;
  motionOff: boolean;
  latin: boolean;
  classroom: boolean;
}
type State = Progress & Settings;
const key = 'koper-safarku.v1';
const defaults: State = {
  mode: 'awal',
  sound: true,
  effects: true,
  ambience: true,
  narration: true,
  motionOff: false,
  latin: true,
  classroom: false,
  visited: {},
  cards: [],
};
function read(): State {
  try {
    let stored: string | null;
    try {
      stored = localStorage.getItem(key);
    } catch {
      stored = sessionStorage.getItem(key);
    }
    const data = JSON.parse(stored ?? '{}');
    if (!Object.hasOwn(modes, data.mode)) return { ...defaults };
    const state = { ...defaults, mode: data.mode };
    for (const opt of ['sound', 'effects', 'ambience', 'narration', 'motionOff', 'latin', 'classroom'] as const) {
      if (typeof data[opt] === 'boolean') state[opt] = data[opt];
    }
    // Keep an existing stories-only preference after upgrading.
    if (data.ambience === undefined && !state.effects) state.ambience = false;
    if (routes.includes(data.last?.vehicle) && stages.some((s) => s.id === data.last.stage))
      state.last = data.last;
    state.cards = routes.filter((id) => Array.isArray(data.cards) && data.cards.includes(id));
    state.visited = {};
    for (const id of routes) {
      if (Array.isArray(data.visited?.[id]))
        state.visited[id] = stages.map((s) => s.id).filter((s) => data.visited[id].includes(s));
    }
    return state;
  } catch {
    return { ...defaults };
  }
}
export const state = read();
export const reduced = () => state.motionOff || matchMedia('(prefers-reduced-motion: reduce)').matches;
export function save(change: Partial<State>) {
  Object.assign(state, change);
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
      /* Tetap gunakan memori halaman. */
    }
  }
  document.dispatchEvent(new Event('safar:settings'));
}
export function visit(vehicle: Vehicle, stage: Stage) {
  const visited = new Set(state.visited[vehicle]);
  visited.add(stage);
  save({ last: { vehicle, stage }, visited: { ...state.visited, [vehicle]: [...visited] } });
}
export function postcard(v: Vehicle) {
  if (!state.cards.includes(v)) save({ cards: [...state.cards, v] });
}
