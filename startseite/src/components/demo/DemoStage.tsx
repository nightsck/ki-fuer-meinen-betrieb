import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { DEMO_BRANCHEN, type BrancheKey } from '../../data/demoScenes';
import { BranchSite, SITE_SIZE, type SiteVariant } from './BranchSite';
import { useDemoPlayer } from './useDemoPlayer';
import './branch-site.css';
import './demo-stage.css';

// three.js wird erst geladen, wenn die Szene sichtbar ist und WebGL verfügbar ist
const Scene3D = lazy(() => import('./Scene3D'));

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

type Mode = 'pending' | '3d' | '2d' | 'static';

function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

interface Props {
  branche?: BrancheKey;
  /** Bilder, die in public/ vorhanden sind (wird von der Astro-Seite beim Build ermittelt) */
  availableImages?: string[];
}

export default function DemoStage({ branche = 'autohaus', availableImages = [] }: Props) {
  const config = DEMO_BRANCHEN[branche];
  const [mode, setMode] = useState<Mode>('pending');
  const [variant, setVariant] = useState<SiteVariant>('desktop');
  const [visible, setVisible] = useState(true);
  const [ready3d, setReady3d] = useState(false);
  // ?standbild=1..n zeigt eine Szene fest im Moment der Bestätigung (für Screenshots / Fallback-Bild)
  const [still, setStill] = useState<number | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });

  // Umgebung prüfen (nur im Browser)
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const narrow = window.matchMedia('(max-width: 767px)');
    const decide = () => {
      setVariant(narrow.matches ? 'compact' : 'desktop');
      const params = new URLSearchParams(window.location.search);
      const st = Number(params.get('standbild'));
      if (st >= 1 && st <= config.scenes.length) setStill(st - 1);
      const forced = params.get('demo');
      if (forced === '2d' || forced === 'static') setMode(forced);
      else if (reduced.matches) setMode('static');
      else setMode(hasWebGL() ? '3d' : '2d');
    };
    decide();
    reduced.addEventListener('change', decide);
    narrow.addEventListener('change', decide);
    return () => {
      reduced.removeEventListener('change', decide);
      narrow.removeEventListener('change', decide);
    };
  }, [config.scenes.length]);

  const player = useDemoPlayer({ scenes: config.scenes, bot: config.bot, animate: (mode === '3d' || mode === '2d') && still === null, initialScene: still ?? 0 });
  const { state, paused, selectScene, togglePause, setHidden } = player;
  const scene = config.scenes[state.sceneIndex]!;

  // Rendering und Ablauf pausieren, wenn die Szene nicht im Viewport ist
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const onVis = () => setHidden(!visible || document.hidden);
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [visible, setHidden]);

  // Maus-Parallax (nur Desktop, nur Zeigegeräte)
  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    pointer.current.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    pointer.current.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
  }, []);
  const onPointerLeave = useCallback(() => {
    pointer.current.x = 0;
    pointer.current.y = 0;
  }, []);

  const onReady = useCallback(() => setReady3d(true), []);
  const show3d = mode === '3d';

  return (
    <div className="ds-root" ref={rootRef}>
      <div
        className={`ds-stage${scene.night ? ' is-night' : ''}${show3d ? ' is-3d' : ''}${mode === '2d' || mode === 'static' ? ' is-flat' : ''}`}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      >
        {/* Standbild: Platzhalter beim Laden und Fallback ohne WebGL / bei reduzierter Bewegung */}
        <img
          className={`ds-poster${show3d && ready3d ? ' is-hidden' : ''}`}
          src={`${BASE}3d/fallback.webp`}
          srcSet={`${BASE}3d/fallback-1200.webp 1200w, ${BASE}3d/fallback.webp 2400w`}
          sizes="(min-width: 1280px) 1232px, 100vw"
          alt="Aufgeklapptes Notebook auf einem dunklen Schreibtisch. Auf dem Bildschirm die Website eines Autohauses mit geöffnetem Chat-Assistenten, daneben ein Smartphone mit Benachrichtigung."
          width={2400}
          height={1350}
          decoding="async"
          loading="lazy"
        />
        {show3d && (
          <Suspense fallback={null}>
            <Scene3D
              config={config}
              scene={scene}
              state={state}
              variant={variant}
              availableImages={availableImages}
              active={visible}
              pointer={pointer}
              onReady={onReady}
            />
          </Suspense>
        )}
        {show3d && variant === 'compact' && (
          <div className={`ds-toast${state.notify ? ' is-on' : ''}`} aria-hidden="true">
            <span className="ds-toast-app">S</span>
            <span className="ds-toast-body">
              <span className="ds-toast-head"><b>{config.bot.notifySender}</b> jetzt</span>
              <span className="ds-toast-title">{state.notify?.title ?? scene.confirm.title}</span>
              <span className="ds-toast-text">{state.notify?.text ?? scene.confirm.text}</span>
            </span>
          </div>
        )}
      </div>

      {/* 2D-Ablauf (ohne WebGL) bzw. statisches Chat-Bild (reduzierte Bewegung) */}
      {(mode === '2d' || mode === 'static') && (
        <FlatDemo>
          {(v) => <BranchSite config={config} scene={scene} state={state} variant={v} availableImages={availableImages} />}
        </FlatDemo>
      )}

      <div className="ds-controls" role="group" aria-label="Demo steuern">
        <div className="ds-tabs">
          {config.scenes.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className="ds-tab"
              aria-pressed={state.sceneIndex === i}
              onClick={() => selectScene(i)}
            >
              <span className="ds-tab-time">{s.time}</span>
              {s.label}
            </button>
          ))}
        </div>
        {mode !== 'static' && (
          <button type="button" className="ds-pause" aria-pressed={paused} onClick={togglePause}>
            {paused ? (
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z" fill="currentColor" /></svg>
            )}
            {paused ? 'Weiter' : 'Pause'}
          </button>
        )}
      </div>
      <p className="ds-live" aria-live="polite">
        {state.confirm ? `${state.confirm.title}: ${state.confirm.text}` : ''}
      </p>
    </div>
  );
}

/** Skaliert die virtuelle Website auf die verfügbare Breite */
function FlatDemo({ children }: { children: (v: SiteVariant) => React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e?.contentRect.width ?? 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const v: SiteVariant = width >= 640 ? 'desktop' : 'compact';
  const size = SITE_SIZE[v];
  const scale = width ? width / size.w : 1;
  return (
    <div ref={ref} className="ds-flat" style={{ height: width ? size.h * scale : undefined }}>
      {width > 0 && (
        <div style={{ width: size.w, height: size.h, transform: `scale(${scale})`, transformOrigin: '0 0' }}>{children(v)}</div>
      )}
    </div>
  );
}
