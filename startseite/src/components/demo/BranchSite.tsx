import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import type { BrancheConfig, DemoScene } from '../../data/demoScenes';
import type { CursorTarget, PlayerState } from './useDemoPlayer';

export type SiteVariant = 'desktop' | 'compact';

/** Virtuelle Bildschirmgröße in CSS-Pixeln (Seitenverhältnis des Laptop-Displays 1,544 : 1) */
export const SITE_SIZE: Record<SiteVariant, { w: number; h: number }> = {
  desktop: { w: 960, h: 622 },
  compact: { w: 560, h: 363 },
};

interface Props {
  config: BrancheConfig;
  scene: DemoScene;
  state: PlayerState;
  variant: SiteVariant;
  /** Bilder, die tatsächlich in public/ liegen (beim Build ermittelt) */
  availableImages: readonly string[];
}

/** Position eines Elements relativ zu `root`, unabhängig von CSS-3D-Transformationen */
function offsetWithin(el: HTMLElement, root: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

function useCursorPosition(
  rootRef: RefObject<HTMLDivElement | null>,
  targets: Record<Exclude<CursorTarget, 'rest' | 'away'>, RefObject<HTMLElement | null>>,
  target: CursorTarget,
  size: { w: number; h: number },
) {
  const [pos, setPos] = useState({ x: size.w * 0.62, y: size.h * 0.55 });
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (target === 'rest') {
      setPos({ x: size.w * 0.6, y: size.h * 0.52 });
      return;
    }
    if (target === 'away') {
      setPos({ x: size.w * 0.42, y: size.h * 0.7 });
      return;
    }
    const el = targets[target].current;
    if (!el) return;
    const o = offsetWithin(el, root);
    const fx = target === 'input' ? 0.3 : 0.5;
    setPos({ x: o.x + el.offsetWidth * fx, y: o.y + el.offsetHeight * 0.55 });
  }, [target, size.w, size.h]);
  return pos;
}

function Icon({ d, size = 14 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ICON = {
  lock: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z',
  chat: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  send: 'M22 2 11 13M22 2l-7 20-4-9-9-4z',
  min: 'M5 12h14',
  close: 'M18 6 6 18M6 6l12 12',
  check: 'M20 6 9 17l-5-5',
  back: 'M15 18l-6-6 6-6',
  fwd: 'M9 18l6-6-6-6',
  reload: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  pin: 'M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
};

function CarPhoto({ src, alt, available }: { src: string; alt: string; available: boolean }) {
  if (available) return <img className="am-car-img" src={src} alt={alt} loading="lazy" decoding="async" />;
  // Platzhalter: Eigene Fotos unter public/demo/cars/ ablegen (Dateinamen siehe src/data/demoScenes.ts).
  return (
    <div className="am-car-img am-car-placeholder" role="img" aria-label={alt}>
      <span>Foto folgt</span>
    </div>
  );
}

export function BranchSite({ config, scene, state, variant, availableImages }: Props) {
  const { site, bot } = config;
  const size = SITE_SIZE[variant];
  const rootRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  const cursor = useCursorPosition(rootRef, { launcher: launcherRef, input: inputRef, send: sendRef }, state.cursor, size);

  // Seite beim Szenenstart sanft zu den Fahrzeugen scrollen, beim Reset wieder nach oben
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    if (state.scrollTick === 0) page.scrollTo({ top: 0 });
    else page.scrollTo({ top: variant === 'desktop' ? 250 : 210, behavior: 'smooth' });
  }, [state.scrollTick, state.sceneIndex, variant]);

  // Chat immer ans Ende scrollen
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [state.messages, state.typing, state.confirm, state.chips]);

  const style = { width: size.w, height: size.h } as CSSProperties;
  const userTime = scene.time;

  return (
    <div ref={rootRef} className={`am-root am-${variant}${scene.night ? ' am-night' : ''}`} style={style}>
      {/* Systemleiste mit Uhrzeit */}
      <div className="am-sysbar">
        <span className="am-sys-left">Ablage&nbsp;&nbsp;Bearbeiten&nbsp;&nbsp;Ansicht</span>
        <span className="am-sys-right">{scene.date.split(',')[0]?.slice(0, 2)}. {scene.time}</span>
      </div>
      {/* Browserfenster */}
      <div className="am-chrome">
        <div className="am-tabs">
          <span className="am-dots" aria-hidden="true"><i /><i /><i /></span>
          <div className="am-tab">
            <span className="am-fav">{site.logoMark[0]}</span>
            <span className="am-tab-title">{site.tabTitle}</span>
            <Icon d={ICON.close} size={10} />
          </div>
        </div>
        <div className="am-bar">
          <span className="am-nav-icons" aria-hidden="true">
            <Icon d={ICON.back} size={13} />
            <Icon d={ICON.fwd} size={13} />
            <Icon d={ICON.reload} size={12} />
          </span>
          <div className="am-url">
            <Icon d={ICON.lock} size={11} />
            <span>{site.domain}</span>
          </div>
        </div>
      </div>

      <div className="am-viewport">
        <div ref={pageRef} className="am-page">
          <div className="am-info">
            <span><Icon d={ICON.clock} size={11} /> {site.infoLeft}</span>
            <span><Icon d={ICON.pin} size={11} /> {site.infoRight}</span>
          </div>
          <header className="am-header">
            <div className="am-logo">
              <span className="am-logo-mark">{site.logoMark}</span>
              <span className="am-logo-text">
                <strong>{site.name.split(' ')[0]}</strong> {site.name.split(' ').slice(1).join(' ')}
              </span>
            </div>
            <nav className="am-nav">
              {site.nav.map((n) => (
                <span key={n}>{n}</span>
              ))}
            </nav>
            <span className="am-btn am-btn-primary am-nav-cta">{site.navCta}</span>
            <span className="am-burger" aria-hidden="true"><Icon d={ICON.menu} size={18} /></span>
          </header>

          <section className="am-hero">
            <div className="am-hero-copy">
              <span className="am-kicker">{site.hero.kicker}</span>
              <h1>{site.hero.title}</h1>
              <p>{site.hero.lead}</p>
              <div className="am-hero-actions">
                <span className="am-btn am-btn-primary">{site.hero.primary}</span>
                <span className="am-btn am-btn-ghost">{site.hero.secondary}</span>
              </div>
            </div>
            <div className="am-hero-media">
              <CarPhoto src={site.listing[0]!.image} alt={site.listing[0]!.imageAlt} available={availableImages.includes(site.listing[0]!.image)} />
            </div>
          </section>

          <section className="am-listing">
            <div className="am-listing-head">
              <h2>{site.listingTitle}</h2>
              <span className="am-link">{site.listingLink} →</span>
            </div>
            <div className="am-cards">
              {site.listing.map((car) => (
                <article key={car.title} className="am-card">
                  <div className="am-card-media">
                    <CarPhoto src={car.image} alt={car.imageAlt} available={availableImages.includes(car.image)} />
                    {car.badge && <span className="am-badge">✓ {car.badge}</span>}
                  </div>
                  <div className="am-card-body">
                    <h3>{car.title}</h3>
                    <p className="am-meta">{car.meta.join(' · ')}</p>
                    <p className="am-price">{car.price}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="am-services">
            {site.services.map((s) => (
              <div key={s.title} className="am-service">
                <strong>{s.title}</strong>
                <span>{s.text}</span>
              </div>
            ))}
          </section>
          <footer className="am-footer">
            © {site.name} · {site.infoRight} · Impressum · Datenschutz
          </footer>
        </div>

        {/* Chat-Widget */}
        <button
          ref={launcherRef}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className={`am-launcher${state.open ? ' is-hidden' : ''}${state.pressed && state.cursor === 'launcher' ? ' is-pressed' : ''}`}
        >
          <Icon d={ICON.chat} size={variant === 'desktop' ? 24 : 22} />
        </button>

        <div className={`am-panel${state.open ? ' is-open' : ''}`} aria-hidden={!state.open}>
          <div className="am-panel-head">
            <span className="am-avatar">
              {bot.initial}
              <i className="am-online" />
            </span>
            <span className="am-panel-title">
              <strong>{bot.name}</strong>
              <small>{bot.subtitle}</small>
            </span>
            <span className="am-panel-tools" aria-hidden="true">
              <Icon d={ICON.min} size={15} />
              <Icon d={ICON.close} size={15} />
            </span>
          </div>

          <div ref={messagesRef} className="am-messages">
            {state.showDivider && <div className="am-divider"><span>Heute, {scene.time}</span></div>}
            {state.messages.map((m) => (
              <div key={m.id} className={`am-msg am-msg-${m.from}`}>
                {m.from === 'bot' && <span className="am-msg-avatar">{bot.initial}</span>}
                <div className="am-msg-col">
                  <div className="am-bubble">{m.text}</div>
                  {m.from === 'user' && (
                    <span className="am-msg-meta">
                      {userTime}
                      {m.read ? ' · Gelesen' : ''}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {state.chips && (
              <div className="am-chips">
                {bot.chips.map((c) => (
                  <span key={c} className="am-chip">{c}</span>
                ))}
              </div>
            )}
            {state.typing && (
              <div className="am-msg am-msg-bot">
                <span className="am-msg-avatar">{bot.initial}</span>
                <div className="am-bubble am-typing" aria-label={`${bot.name} schreibt`}>
                  <i /><i /><i />
                </div>
              </div>
            )}
            {state.confirm && (
              <div className="am-confirm">
                <span className="am-confirm-icon"><Icon d={ICON.check} size={16} /></span>
                <span>
                  <strong>{state.confirm.title}</strong>
                  <small>{state.confirm.text}</small>
                </span>
              </div>
            )}
          </div>

          <div className="am-compose">
            <div ref={inputRef} className={`am-input${state.inputFocused ? ' is-focused' : ''}`}>
              {state.input ? <span className="am-input-text"><span>{state.input}</span></span> : <span className="am-input-ph">{bot.placeholder}</span>}
              {state.inputFocused && <i className="am-caret" />}
            </div>
            <button
              ref={sendRef}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              className={`am-send${state.input ? ' is-active' : ''}${state.pressed && state.cursor === 'send' ? ' is-pressed' : ''}`}
            >
              <Icon d={ICON.send} size={15} />
            </button>
          </div>
          <div className="am-powered">{bot.poweredBy}</div>
        </div>
      </div>

      {/* Mauszeiger */}
      <svg
        className={`am-cursor${state.pressed ? ' is-pressed' : ''}`}
        style={{ transform: `translate(${cursor.x}px, ${cursor.y}px)` }}
        width="22"
        height="22"
        viewBox="0 0 22 22"
        aria-hidden="true"
      >
        <path d="M3 2 L3 17.5 L7 13.8 L9.8 20 L12.6 18.8 L9.9 12.7 L15.4 12.7 Z" fill="#111" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
