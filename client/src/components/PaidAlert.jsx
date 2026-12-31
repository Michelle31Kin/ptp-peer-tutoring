import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { coinSound } from './Transitions.jsx';

// Tutors: a pop-up the first time they open the app after PTP pays them.
export default function PaidAlert({ user }) {
  const [payout, setPayout] = useState(null);
  const okBtn = useRef(null);
  const key = `ptp_paid_seen_${user?.id || user?._id}`;

  useEffect(() => {
    if (user?.role !== 'tutor') return;
    const check = () => api('/payouts/latest').then(({ payout: p }) => {
      if (!p) return;
      let seen = null;
      try { seen = localStorage.getItem(key); } catch { /* ignore */ }
      if (seen !== p._id) setPayout(p);
    }).catch(() => {});
    check();
    const t = setInterval(() => !document.hidden && check(), 60000);
    return () => clearInterval(t);
  }, [user]);

  useEffect(() => {
    if (!payout) return;
    coinSound(); // may stay silent until the tutor has tapped the page once: browsers allow that
    okBtn.current?.focus();
  }, [payout]);

  if (!payout) return null;
  const close = () => {
    try { localStorage.setItem(key, payout._id); } catch { /* ignore */ }
    setPayout(null);
  };

  return (
    <div className="tour-backdrop" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="tour-card paid-card" role="dialog" aria-modal="true" aria-labelledby="paid-title" onKeyDown={(e) => e.key === 'Escape' && close()}>
        <span className="paid-coin" aria-hidden="true">₵</span>
        <p className="note" style={{ marginTop: 14 }}>Money alert</p>
        <h2 id="paid-title" style={{ fontSize: 22, margin: '4px 0 6px' }}>You've been paid GHS {Number(payout.total).toFixed(2)}</h2>
        <p className="sub">PTP sent your earnings for {payout.sessions} session{payout.sessions === 1 ? '' : 's'} to your MoMo number.</p>
        <div className="tour-actions" style={{ marginTop: 20 }}>
          <Link to="/tutor/earnings" className="btn line sm" onClick={close}>See earnings</Link>
          <span style={{ flex: 1 }} />
          <button ref={okBtn} type="button" className="btn sm" onClick={close}>Nice!</button>
        </div>
      </div>
    </div>
  );
}
