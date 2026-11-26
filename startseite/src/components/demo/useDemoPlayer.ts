import { useCallback, useEffect, useRef, useState } from 'react';
import type { BotConfig, DemoScene } from '../../data/demoScenes';

export type CursorTarget = 'rest' | 'launcher' | 'input' | 'send' | 'away';

export interface ChatMessage {
  id: number;
  from: 'bot' | 'user';
  text: string;
  /** Uhrzeit + „Gelesen“ unter Kundennachrichten */
  read?: boolean;
}

export interface PlayerState {
  sceneIndex: number;
  open: boolean;
  cursor: CursorTarget;
  pressed: boolean;
  messages: ChatMessage[];
  showDivider: boolean;
  typing: boolean;
  chips: boolean;
  input: string;
  inputFocused: boolean;
  confirm: DemoScene['confirm'] | null;
  /** Push-Benachrichtigung auf dem Handy */
  notify: DemoScene['confirm'] | null;
  /** Zählt bei jedem getippten Zeichen hoch (Licht auf der 3D-Tastatur) */
  keyPulse: number;
  /** Wird hochgezählt, wenn die Website im Bildschirm scrollen soll */
  scrollTick: number;
}

const initialState = (sceneIndex: number): PlayerState => ({
  sceneIndex,
  open: false,
  cursor: 'rest',
  pressed: false,
  messages: [],
  showDivider: false,
  typing: false,
  chips: false,
  input: '',
  inputFocused: false,
  confirm: null,
  notify: null,
  keyPulse: 0,
  scrollTick: 0,
});

/** Endzustand einer Szene: alles sichtbar (für reduced motion / statisches Bild) */
export function finalState(sceneIndex: number, scene: DemoScene, bot: BotConfig): PlayerState {
  let id = 0;
  const messages: ChatMessage[] = [{ id: id++, from: 'bot', text: bot.greeting }];
  for (const t of scene.turns) {
    messages.push({ id: id++, from: 'user', text: t.user, read: true });
    messages.push({ id: id++, from: 'bot', text: t.bot });
  }
  return {
    ...initialState(sceneIndex),
    open: true,
    showDivider: true,
    messages,
    confirm: scene.confirm,
    notify: scene.confirm,
    cursor: 'away',
  };
}

class Cancelled extends Error {}

/**
 * Pausierbare Uhr. Alle Wartezeiten laufen hierüber, damit Pause, Weiter und
 * Szenenwechsel garantiert keine alten Timer zurücklassen.
 */
class PausableClock {
  private pending = new Set<{
    remaining: number;
    started: number;
    timer: ReturnType<typeof setTimeout> | null;
    resolve: () => void;
    reject: (e: Error) => void;
  }>();
  paused = false;

  sleep(ms: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const entry = { remaining: ms, started: 0, timer: null as ReturnType<typeof setTimeout> | null, resolve, reject };
      this.pending.add(entry);
      if (!this.paused) this.arm(entry);
    });
  }

  private arm(entry: Parameters<PausableClock['pending']['add']>[0]) {
    entry.started = performance.now();
    entry.timer = setTimeout(() => {
      this.pending.delete(entry);
      entry.resolve();
    }, entry.remaining);
  }

  pause() {
    if (this.paused) return;
    this.paused = true;
    const now = performance.now();
    for (const e of this.pending) {
      if (e.timer) clearTimeout(e.timer);
      e.timer = null;
      e.remaining = Math.max(0, e.remaining - (now - e.started));
    }
  }

  resume() {
    if (!this.paused) return;
    this.paused = false;
    for (const e of this.pending) this.arm(e);
  }

  cancelAll() {
    for (const e of this.pending) {
      if (e.timer) clearTimeout(e.timer);
      e.reject(new Cancelled());
    }
    this.pending.clear();
  }
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** Tippgeschwindigkeit eines Menschen: unregelmäßig, Pausen nach Leer- und Satzzeichen */
function keyDelay(ch: string, prev: string): number {
  let d = rand(55, 125);
  if (ch === ' ') d += rand(20, 70);
  if (/[,.?!]/.test(prev)) d += rand(120, 260);
  if (Math.random() < 0.06) d += rand(180, 380); // kurzes Überlegen
  return d;
}

interface Options {
  scenes: DemoScene[];
  bot: BotConfig;
  /** false = Ablauf läuft nicht (z. B. reduced motion) */
  animate: boolean;
  /** Startszene (für Standbilder) */
  initialScene?: number;
}

export function useDemoPlayer({ scenes, bot, animate, initialScene = 0 }: Options) {
  const [state, setState] = useState<PlayerState>(() =>
    animate ? initialState(initialScene) : finalState(initialScene, scenes[initialScene]!, bot),
  );
  const [paused, setPaused] = useState(false);
  const clockRef = useRef<PausableClock>(new PausableClock());
  const runIdRef = useRef(0);

  const runFrom = useCallback(
    (startIndex: number) => {
      const clock = clockRef.current;
      clock.cancelAll();
      const runId = ++runIdRef.current;
      const live = () => runId === runIdRef.current;
      const set = (patch: Partial<PlayerState> | ((s: PlayerState) => Partial<PlayerState>)) => {
        if (!live()) return;
        setState((s) => ({ ...s, ...(typeof patch === 'function' ? patch(s) : patch) }));
      };
      const sleep = (ms: number) => clock.sleep(ms);
      let msgId = 0;

      const press = async () => {
        set({ pressed: true });
        await sleep(140);
        set({ pressed: false });
        await sleep(90);
      };

      const botSays = async (text: string) => {
        set({ typing: true });
        await sleep(rand(1000, 1600));
        const id = msgId++;
        set((s) => ({ typing: false, messages: [...s.messages, { id, from: 'bot', text: '' }] }));
        const words = text.split(' ');
        for (let i = 0; i < words.length; i++) {
          const partial = words.slice(0, i + 1).join(' ');
          set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, text: partial } : m)) }));
          await sleep(rand(55, 120) + (/[,.?!]$/.test(words[i] ?? '') ? rand(90, 180) : 0));
        }
      };

      const userTypes = async (text: string) => {
        set({ cursor: 'input' });
        await sleep(950);
        await press();
        set({ inputFocused: true });
        await sleep(rand(350, 600));
        let typed = '';
        for (const ch of text) {
          await sleep(keyDelay(ch, typed.slice(-1)));
          typed += ch;
          set((s) => ({ input: typed, keyPulse: s.keyPulse + 1 }));
        }
        await sleep(rand(350, 600));
        set({ cursor: 'send' });
        await sleep(650);
        await press();
        const id = msgId++;
        set((s) => ({
          input: '',
          chips: false,
          messages: [...s.messages, { id, from: 'user', text }],
          cursor: 'rest',
        }));
        await sleep(700);
        set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, read: true } : m)) }));
        await sleep(250);
      };

      const playScene = async (index: number) => {
        const scene = scenes[index]!;
        msgId = 0;
        set(initialState(index));
        await sleep(700);
        set((s) => ({ scrollTick: s.scrollTick + 1 }));
        await sleep(1100);
        set({ cursor: 'launcher' });
        await sleep(1150);
        await press();
        set({ open: true });
        await sleep(550);
        set({ showDivider: true });
        await sleep(300);
        await botSays(bot.greeting);
        set({ chips: true });
        await sleep(900);
        for (const turn of scene.turns) {
          await userTypes(turn.user);
          await botSays(turn.bot);
          await sleep(500);
        }
        set({ confirm: scene.confirm, notify: scene.confirm, inputFocused: false, cursor: 'away' });
        await sleep(4600);
        set({ open: false });
        await sleep(900);
      };

      void (async () => {
        let i = startIndex;
        try {
          for (;;) {
            await playScene(i);
            i = (i + 1) % scenes.length;
          }
        } catch (e) {
          if (!(e instanceof Cancelled)) throw e;
        }
      })();
    },
    [scenes, bot],
  );

  // Start / Stopp
  useEffect(() => {
    const clock = clockRef.current;
    if (animate) runFrom(initialScene);
    else setState(finalState(initialScene, scenes[initialScene]!, bot));
    return () => {
      runIdRef.current++;
      clock.cancelAll();
    };
  }, [animate, runFrom, initialScene, scenes, bot]);

  const selectScene = useCallback(
    (index: number) => {
      if (!animate) {
        setState(finalState(index, scenes[index]!, bot));
        return;
      }
      clockRef.current.resume();
      setPaused(false);
      runFrom(index);
    },
    [animate, runFrom, scenes, bot],
  );

  const togglePause = useCallback(() => {
    setPaused((p) => {
      if (p) clockRef.current.resume();
      else clockRef.current.pause();
      return !p;
    });
  }, []);

  /** Von außen pausieren (z. B. Szene nicht sichtbar), ohne den Button-Zustand zu ändern */
  const setHidden = useCallback(
    (hidden: boolean) => {
      if (hidden) clockRef.current.pause();
      else if (!paused) clockRef.current.resume();
    },
    [paused],
  );

  return { state, paused, selectScene, togglePause, setHidden };
}
