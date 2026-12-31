import { useEffect, useState } from 'react';
import { SEASONS, currentSeason } from '../seasons.js';
import { useAuth } from '../auth/AuthContext.jsx';

// Drawn simply, so they read well at any size.
const EMBLEMS = {
  tree: <><path d="M12 2l5 7h-3l4 6h-4l3 5H7l3-5H6l4-6H7z" fill="var(--season-2)" /><rect x="11" y="20" width="2" height="2.5" fill="#8B5E34" /><circle cx="12" cy="2.5" r="1.4" fill="var(--season-3)" /></>,
  star: <path d="M12 2.5l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.8 6.2 20.3l1.6-6.6L2.6 9.3l6.8-.5z" fill="#111" stroke="var(--season-2)" strokeWidth="1" />,
  spark: <><path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4" stroke="var(--season-1)" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="12" r="2" fill="var(--season-2)" /></>,
  heart: <path d="M12 21s-7.5-4.6-9.5-9.2C1 8.3 3.2 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.6 0 5.8 3.8 4.3 7.3C19.5 16.4 12 21 12 21z" fill="var(--season-1)" />,
  // Cross with the crown of thorns hung on it (Christmas and Easter: it's about Jesus).
  cross: <>
    <path d="M12 1.5v21M4.5 8h15" stroke="#C08A52" strokeWidth="2.4" strokeLinecap="round" />
    <ellipse cx="12" cy="8" rx="3.3" ry="1.6" fill="none" stroke="#6B4423" strokeWidth="1.2" />
    <path d="M9 6.9l-.7-.9M10.8 6.4l-.3-1M13.2 6.4l.3-1M15 6.9l.7-.9M9 9.1l-.7.9M10.8 9.6l-.3 1M13.2 9.6l.3 1M15 9.1l.7.9" stroke="#6B4423" strokeWidth=".9" strokeLinecap="round" />
  </>,
};

export function useSeason() {
  const [key, setKey] = useState(() => currentSeason());
  useEffect(() => {
    const on = () => setKey(currentSeason());
    window.addEventListener('ptp:season', on);
    return () => window.removeEventListener('ptp:season', on);
  }, []);
  return key;
}

export function SeasonEmblems({ season, size = 40 }) {
  const list = [].concat(SEASONS[season]?.emblem || []).filter((e) => EMBLEMS[e]);
  return list.map((e) => (
    <svg key={e} className="season-emblem" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{EMBLEMS[e]}</svg>
  ));
}

const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Fireworks, snow or hearts inside a box. Pure CSS, a few dozen dots.
export function SeasonEffect({ season, bursts = 4 }) {
  const kind = SEASONS[season]?.effect;
  if (!kind || reduce()) return null;
  const cols = SEASONS[season].colors;
  if (kind === 'fireworks') {
    const at = [[22, 30], [78, 26], [36, 74], [66, 70], [50, 16]].slice(0, bursts);
    return (
      <div className="season-fx" aria-hidden="true">
        {at.flatMap(([x, y], k) => Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2, r = 50 + (i % 3) * 14;
          return <i key={`${k}-${i}`} className="fw" style={{ left: `${x}%`, top: `${y}%`, background: cols[(i + k) % cols.length], '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r}px`, animationDelay: `${k * 0.35}s` }} />;
        }))}
      </div>
    );
  }
  return (
    <div className={`season-fx ${kind}`} aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 8) * 0.35}s`, animationDuration: `${3.5 + (i % 5) * 0.6}s`, color: cols[i % 2] }}>{kind === 'hearts' ? '♥' : ''}</i>
      ))}
    </div>
  );
}

// B: the splash screen during a season (the year rolls over at New Year).
export function SeasonSplash({ season }) {
  const s = SEASONS[season];
  const now = new Date();
  const title = s.title(now);
  const roll = season === 'newyear';
  return (
    <div className="tx-splash-inner season-splash">
      {roll
        ? <div className="yr-roll"><span className="old">{Number(title) - 1}</span><span className="new">{title}</span></div>
        : <><div className="season-emblems"><SeasonEmblems season={season} size={64} /></div><div className="season-title">{title}</div></>}
      <div className="tx-bar"><span /></div>
      <p className="season-line">{s.greeting(now)}</p>
      <SeasonEffect season={season} bursts={3} />
    </div>
  );
}

// C: a greeting card once a day, after the person logs in.
export default function SeasonGreeting() {
  const key = useSeason();
  const { user } = useAuth();
  const [show, setShow] = useState(false);

  // Once a day per account, after they log in.
  useEffect(() => {
    if (!key || !user) return;
    const seenKey = `ptp_season_seen_${key}_${user.id || user._id}`;
    const today = new Date().toDateString();
    try { if (localStorage.getItem(seenKey) === today) return; localStorage.setItem(seenKey, today); } catch { /* ignore */ }
    const t = setTimeout(() => setShow(true), 1200); // after the log-in animation
    return () => clearTimeout(t);
  }, [key, user]);

  if (!show || !key) return null;
  const s = SEASONS[key];
  const now = new Date();
  const first = (user?.name || '').split(' ')[0];
  const close = () => setShow(false);
  return (
    <div className="season-backdrop" onClick={(e) => e.target === e.currentTarget && close()} onKeyDown={(e) => e.key === 'Escape' && close()}>
      <SeasonEffect season={key} />
      <div className="season-card" role="dialog" aria-modal="true" aria-labelledby="season-title">
        {key === 'newyear'
          ? <div className="season-year">{s.title(now)}</div>
          : <div className="season-emblems"><SeasonEmblems season={key} size={48} /></div>}
        <h2 id="season-title">{key === 'newyear' ? `Happy New Year${first ? `, ${first}` : ''}!` : `${s.title(now)}${first ? `, ${first}` : ''}!`}</h2>
        <p className="sub">{key === 'newyear' ? 'New year, new courses. Keep learning.' : s.greeting(now)}</p>
        <button type="button" className="btn sm" autoFocus onClick={close}>Thanks</button>
      </div>
    </div>
  );
}
