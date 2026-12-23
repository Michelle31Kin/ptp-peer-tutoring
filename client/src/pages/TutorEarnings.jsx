import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { ghs, day } from './tutorShared.js';

const pct = (x) => Math.round(x * 100) + '%';

export default function TutorEarnings() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/payouts/mine').then(setD).catch((err) => setError(err.message));
  }, []);

  if (!d) return <main><div className="wrap">{error ? <p className="err">{error}</p> : <p className="sub">Loading…</p>}</div></main>;
  const { owed, rules } = d;

  return (
    <main><div className="wrap">
      <div className="head"><div><h1>Earnings</h1><p className="sub">PTP pays you {pct(rules.tutorShare)} of each completed session, plus {pct(rules.ratingBonus)} when your rating is {rules.bonusMinRating} or higher.</p></div></div>
      {error && <p className="err" role="alert">{error}</p>}

      <div className="stats">
        <div><b>{ghs(owed.total)}</b><span>PTP owes you now</span></div>
        <div><b>{owed.sessions}</b><span>sessions not yet paid out</span></div>
        <div><b>{owed.bonusApplies ? `+${ghs(owed.bonus)}` : '–'}</b><span>{owed.bonusApplies ? 'rating bonus included' : `bonus from ${rules.bonusMinRating}★`}</span></div>
        <div><b>{ghs(d.paidTotal)}</b><span>paid to you so far</span></div>
      </div>

      <h2 style={{ margin: '4px 0 10px' }}>Waiting to be paid</h2>
      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>Date</th><th>Course</th><th>Learner</th><th>Minutes</th><th className="num">Session cost</th><th className="num">Your {pct(rules.tutorShare)}</th></tr></thead>
          <tbody>
            {d.unpaidSessions.length === 0 && <tr><td colSpan="6" className="empty">Nothing waiting. Completed sessions appear here until PTP pays you.</td></tr>}
            {d.unpaidSessions.map((b) => (
              <tr key={b._id}>
                <td>{day(b.scheduledAt)}</td>
                <td><span className="tag">{b.course}</span></td>
                <td>{b.learner?.name}</td>
                <td>{b.minutesUsed ? `${b.minutesUsed} of ${b.sessionMinutes}` : `${b.sessionMinutes}`}</td>
                <td className="num">{ghs(b.value)}</td>
                <td className="num"><b>{ghs(b.value * rules.tutorShare)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 style={{ margin: '24px 0 10px' }}>Payouts received</h2>
      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>Date</th><th>Sessions</th><th className="num">Share</th><th className="num">Bonus</th><th className="num">Total</th><th>Sent to</th></tr></thead>
          <tbody>
            {d.history.length === 0 && <tr><td colSpan="6" className="empty">No payouts yet.</td></tr>}
            {d.history.map((p) => (
              <tr key={p._id}>
                <td>{day(p.createdAt)}</td>
                <td>{p.sessions}</td>
                <td className="num">{ghs(p.share)}</td>
                <td className="num">{ghs(p.bonus)}</td>
                <td className="num"><b>{ghs(p.total)}</b></td>
                <td className="mono">{p.momoNumber} {p.transactionId ? `· ${p.transactionId}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
