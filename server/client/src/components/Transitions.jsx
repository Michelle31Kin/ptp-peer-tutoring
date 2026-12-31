import { useEffect, useState } from 'react';
import { currentSeason } from '../seasons.js';
import { SeasonSplash } from './Season.jsx';

// Full-screen moments: splash on first open, logo wipe (phone log in),
// cap toss (sign up) and ribbon unroll (session booked).
// play(kind) resolves when the screen is fully covered, so the caller can switch pages underneath.

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// [ms until the screen is covered, total ms on screen]
const TIMING = { wipe: [430, 950], cap: [1700, 2050], toss: [1000, 1350], ribbon: [2300, 2700], pay: [2300, 2600] };

// A short "cha-ching": two bright coin notes, made in the browser (no sound file needed).
export function coinSound() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const t = ctx.currentTime;
    [[1318.5, 0], [1975.5, 0.09], [2637, 0.18]].forEach(([freq, delay], i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.exponentialRampToValueAtTime(i === 2 ? 0.12 : 0.22, t + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.5);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t + delay);
      osc.stop(t + delay + 0.55);
    });
    setTimeout(() => ctx.close(), 1200);
  } catch { /* no sound available: carry on silently */ }
}

// play('pay', { from: 'You', to: 'PTP', amount: 'GHS 25.00', label: 'Payment sent to PTP', sound: true })
export function play(kind, info = {}) {
  if (kind === 'pay' && info.sound) setTimeout(coinSound, reduceMotion() ? 0 : 1400); // as the coin lands
  if (reduceMotion()) return Promise.resolve();
  return new Promise((covered) => {
    const done = setTimeout(covered, 3500); // never wait longer than this
    const finish = () => { clearTimeout(done); covered(); };
    window.dispatchEvent(new CustomEvent('ptp:play', { detail: { kind, covered: finish, info } }));
  });
}

const Mark = ({ caps = false, size = 120 }) => (
  <svg width={size} height={size * 0.87} viewBox="486 66 120 104" aria-hidden="true">
    <g className={caps ? 'tx-cap' : ''}><polygon points="529,73 537,70 545,73 537,76" fill="#2563EB" /><rect x="533" y="73" width="8" height="4" fill="#2563EB" /></g>
    <g className={caps ? 'tx-cap two' : ''}><polygon points="549,73 557,70 565,73 557,76" fill="#60A5FA" /><rect x="553" y="73" width="8" height="4" fill="#60A5FA" /></g>
    <circle cx="537" cy="81" r="6" fill="#60A5FA" /><circle cx="557" cy="81" r="6" fill="#2563EB" />
    <text x="491" y="128" fill="#fff" fontFamily="Inter, Arial, sans-serif" fontWeight="700" fontSize="40">P</text>
    <path d="M547 95 Q535 87 521 90 L521 100 Q535 97 547 104 Z" fill="#60A5FA" />
    <path d="M547 95 Q559 87 573 90 L573 100 Q559 97 547 104 Z" fill="#2563EB" />
    <rect x="544" y="103" width="6" height="25" fill="#fff" />
    <text x="576" y="128" fill="#fff" fontFamily="Inter, Arial, sans-serif" fontWeight="700" fontSize="40">P</text>
    <path d="M497 140 H597 L590 153 L597 166 H497 L504 153 Z" fill="#2563EB" />
    <text x="550" y="158" fill="#fff" fontFamily="Inter, Arial, sans-serif" fontWeight="700" fontSize="13" letterSpacing="4" textAnchor="middle">LEARN</text>
  </svg>
);

export function TransitionLayer() {
  const [run, setRun] = useState(null); // { kind, name, id }

  useEffect(() => {
    const onPlay = (e) => {
      const { kind, covered, info } = e.detail;
      if (!TIMING[kind]) return covered();
      const [coverAt, total] = TIMING[kind];
      const id = Date.now();
      setRun({ kind, id, info });
      setTimeout(covered, coverAt);
      setTimeout(() => setRun((r) => (r?.id === id ? null : r)), total);
    };
    window.addEventListener('ptp:play', onPlay);
    return () => window.removeEventListener('ptp:play', onPlay);
  }, []);

  if (!run) return null;
  if (run.kind === 'wipe') return <div className="tx tx-wipe" aria-hidden="true"><Mark size={84} /></div>;
  if (run.kind === 'pay') {
    const { from = 'You', to = 'PTP', amount = '', label = 'Payment sent' } = run.info || {};
    return (
      <div className="tx tx-paybox" role="status" aria-live="polite">
        <div className="tx-pay">
          <div className="tx-track">
            <span className={`tx-node ${from === 'PTP' ? 'ptp' : ''}`}>{from}</span>
            <span className="tx-line" aria-hidden="true" />
            <span className="tx-coin" aria-hidden="true">₵</span>
            <span className={`tx-node to ${to === 'PTP' ? 'ptp' : ''}`}>{to}<span className="tx-tick" aria-hidden="true">✓</span></span>
          </div>
          <p className="tx-amount">{amount}</p>
          <p className="tx-label">{label}</p>
        </div>
      </div>
    );
  }
  if (run.kind === 'toss') return <div className="tx tx-capbox tx-toss" aria-hidden="true"><Mark caps size={140} /></div>;
  if (run.kind === 'cap') return (
    <div className="tx tx-capbox" role="status" aria-live="polite">
      <Mark caps size={140} />
      <p className="tx-hello">You're in. Welcome to PTP Learn!</p>
    </div>
  );
  return (
    <div className="tx tx-ribbonbox" role="status" aria-live="polite">
      <div className="tx-ribbon"><span>Session booked</span></div>
    </div>
  );
}

export function Splash() {
  const season = currentSeason();
  const [show, setShow] = useState(() => {
    try { return !sessionStorage.getItem('ptp_splash') && !reduceMotion(); } catch { return false; }
  });
  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem('ptp_splash', '1'); } catch { /* ignore */ }
    const t = setTimeout(() => setShow(false), season ? 3200 : 1900);
    return () => clearTimeout(t);
  }, [show]);
  if (!show) return null;
  return (
    <div className={`tx tx-splash${season ? ' seasonal' : ''}`} aria-hidden="true">
      {season ? <SeasonSplash season={season} /> : (
        <div className="tx-splash-inner">
          <Mark size={130} />
          <div className="tx-bar"><span /></div>
        </div>
      )}
    </div>
  );
}
