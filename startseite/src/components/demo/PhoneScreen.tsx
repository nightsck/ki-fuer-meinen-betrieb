import { useRef } from 'react';
import type { DemoScene } from '../../data/demoScenes';

interface Props {
  scene: DemoScene;
  notify: DemoScene['confirm'] | null;
  sender: string;
}

/** Sperrbildschirm des Handys mit Push-Benachrichtigung. Ist dunkel, solange keine Nachricht da ist. */
export function PhoneScreen({ scene, notify, sender }: Props) {
  const on = notify !== null;
  // Letzte Nachricht behalten, damit der Text beim Ausblenden nicht verschwindet
  const last = useRef(notify);
  if (notify) last.current = notify;
  const shown = last.current;
  return (
    <div className={`ph-screen${on ? '' : ' is-off'}`} aria-hidden={!on}>
      <div className="ph-date">{scene.date}</div>
      <div className="ph-time">{scene.time}</div>
      <div className={`ph-note${on ? ' is-on' : ''}`}>
        <div className="ph-note-head">
          <span className="ph-app">S</span>
          <b>{sender}</b>
          <span>jetzt</span>
        </div>
        <div className="ph-note-title">{shown?.title ?? ''}</div>
        <div className="ph-note-text">{shown?.text ?? ''}</div>
      </div>
      <div className="ph-bar" />
    </div>
  );
}
