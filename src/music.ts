// Recap music: one game track from the cache, played by the simulator's music-only embed (its docs/embed.md, "Music
// embed") in a hidden frame of its own, so the music starts on the loading screen, before the stage exists. The
// track is picked at random per page load and loops until the page is left. Browsers block audio until a gesture:
// the frame says so (sim:music-state blocked) and the page forwards its own next press (sim:resume).
import { h } from './dom';
import { SIM_URL } from './stage';

// Cache names (index 6 name hashes): the login theme, Sea Shanty 2, Autumn Voyage.
const TRACKS = ['scape main', 'sea shanty 2', 'autumn voyage'];
const PREFS_KEY = 'recap.music';
const DEFAULT_VOLUME = 0.35;

interface Prefs {
  volume: number;
  muted: boolean;
}

function readPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null') as Partial<Prefs> | null;
    if (p && typeof p.volume === 'number') return { volume: Math.min(1, Math.max(0, p.volume)), muted: !!p.muted };
  } catch {
    // blocked or bad: defaults
  }
  return { volume: DEFAULT_VOLUME, muted: false };
}

const svg = (d: string) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 16 16');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d);
  s.append(p);
  return s;
};
const SPEAKER = 'M2 6h3l4-3.5v11L5 10H2z';
const ICON = {
  on: () => svg(`${SPEAKER}M11 5.2a4 4 0 0 1 0 5.6l-.9-.9a2.7 2.7 0 0 0 0-3.8zM12.8 3.4a6.5 6.5 0 0 1 0 9.2l-.9-.9a5.2 5.2 0 0 0 0-7.4z`),
  off: () => svg(`${SPEAKER}M10.3 5.7l1-1 1.7 1.7 1.7-1.7 1 1L14 7.4l1.7 1.7-1 1L13 8.4l-1.7 1.7-1-1L12 7.4z`),
};

export interface Music {
  /** The mute button and volume slider: one element, moved between the loading screen and the control bar. */
  control: HTMLElement;
  destroy(): void;
}

/** Starts this page load's track in a hidden frame under `host` and returns its control. One per page load. */
export function startMusic(host: HTMLElement = document.body): Music {
  const track = TRACKS[Math.floor(Math.random() * TRACKS.length)]!;
  let prefs = readPrefs();
  let linked = false;
  let blocked = false;
  // The saved master volume goes in the src too, so a muted visit is silent before any message arrives.
  const boot = prefs.muted ? 0 : prefs.volume;
  const frame = h('iframe', {
    class: 'musicFrame',
    src: `${SIM_URL}?embed=music&tracks=${encodeURIComponent(track)}&volume=${boot}`,
    title: 'Recap music',
    'aria-hidden': 'true',
    tabIndex: -1,
    allow: 'autoplay',
  });
  const post = (msg: object) => frame.contentWindow?.postMessage(msg, window.location.origin);
  const master = () => (prefs.muted ? 0 : prefs.volume);

  const button = h('button', { type: 'button', class: 'musicMute' });
  const slider = h('input', { type: 'range', class: 'musicSlider', min: 0, max: 100, step: 1, 'aria-label': 'Music volume' });
  const control = h('div', 'music', button, slider);

  const paint = () => {
    const silent = prefs.muted || prefs.volume === 0;
    button.replaceChildren(silent ? ICON.off() : ICON.on());
    button.setAttribute('aria-label', silent ? 'Unmute music' : 'Mute music');
    button.title = blocked && !silent ? 'Click anywhere for sound' : silent ? 'Unmute music' : 'Mute music';
    control.classList.toggle('musicBlocked', blocked && !silent);
    slider.value = String(Math.round(master() * 100));
  };
  const save = (next: Prefs) => {
    prefs = next;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // blocked: the choice lasts this visit
    }
    if (linked) post({ type: 'sim:volume', volume: master() });
    paint();
  };
  button.addEventListener('click', () => {
    const silent = prefs.muted || prefs.volume === 0;
    save({ volume: prefs.volume || DEFAULT_VOLUME, muted: !silent });
  });
  slider.addEventListener('input', () => save({ volume: Number(slider.value) / 100, muted: false }));
  // Never a card step: the page's keys and wheel leave the slider alone.
  control.addEventListener('wheel', (e) => e.stopPropagation());

  // While the frame is blocked, the page's next press anywhere starts the sound.
  const resume = () => post({ type: 'sim:resume' });
  const listenResume = (on: boolean) => {
    const fn = on ? window.addEventListener : window.removeEventListener;
    fn('pointerdown', resume, true);
    fn('keydown', resume, true);
  };
  const onMessage = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow) return;
    const m = (e.data ?? {}) as { type?: string; blocked?: boolean };
    if (m.type === 'sim:hello' || m.type === 'sim:music-state') {
      if (!linked) {
        linked = true;
        // sim:music starts the track; sim:volume is the listener's master volume.
        post({ type: 'sim:music', track, volume: 1 });
        post({ type: 'sim:volume', volume: master() });
      }
      if (m.type === 'sim:music-state' && !!m.blocked !== blocked) {
        blocked = !!m.blocked;
        listenResume(blocked);
        paint();
      }
    }
  };
  window.addEventListener('message', onMessage);
  host.append(frame);
  paint();

  return {
    control,
    destroy() {
      window.removeEventListener('message', onMessage);
      listenResume(false);
      frame.remove();
      control.remove();
    },
  };
}
