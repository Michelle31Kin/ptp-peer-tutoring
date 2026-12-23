import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Badge } from './MyBookings.jsx';
import { ghs, when } from './tutorShared.js';

const TABS = [
  ['upcoming', 'Upcoming', (b) => b.status === 'confirmed'],
  ['waiting', 'Waiting for payment', (b) => ['pending_payment', 'awaiting_confirmation'].includes(b.status)],
  ['past', 'Past', (b) => ['completed', 'cancelled'].includes(b.status)],
];

export default function TutorSessions() {
  const [bookings, setBookings] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => api('/bookings/mine').then((d) => setBookings(d.bookings ?? [])).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  async function act(b, action) {
    const q = action === 'complete'
      ? `Mark ${b.course} with ${b.learner?.name} as done? The learner will then be able to rate you.`
      : `Cancel ${b.course} with ${b.learner?.name} on ${when(b.scheduledAt)}?`;
    if (!window.confirm(q)) return;
    setBusy(b._id);
    setError('');
    try {
      await api(`/bookings/${b._id}/${action}`, { method: 'PATCH' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  const fn = TABS.find((t) => t[0] === tab)[2];
  const list = (bookings || []).filter(fn).sort((a, b) =>
    tab === 'past' ? new Date(b.scheduledAt) - new Date(a.scheduledAt) : new Date(a.scheduledAt) - new Date(b.scheduledAt));

  return (
    <main><div className="wrap">
      <div className="head"><div><h1>My sessions</h1><p className="sub">Mark each session as done after you've taught it.</p></div></div>

      <div className="tabs" role="tablist">
        {TABS.map(([key, label, f]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
            {label} <span className="count">{(bookings || []).filter(f).length}</span>
          </button>
        ))}
      </div>
      {error && <p className="err" role="alert">{error}</p>}

      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>When</th><th>Course</th><th>Learner</th><th>Note</th><th className="num">Amount</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {bookings === null && <tr><td colSpan="7" className="empty">Loading…</td></tr>}
            {bookings && list.length === 0 && <tr><td colSpan="7" className="empty">Nothing here yet.</td></tr>}
            {list.map((b) => {
              const started = new Date(b.scheduledAt) <= new Date();
              return (
                <tr key={b._id}>
                  <td>{when(b.scheduledAt)}<div className="note">{b.sessionMinutes} min</div></td>
                  <td><span className="tag">{b.course}</span></td>
                  <td>{b.learner?.name}<div className="note">{b.learner?.phone}</div></td>
                  <td className="note" style={{ maxWidth: 240 }}>{b.note || '—'}</td>
                  <td className="num">{ghs(b.chargedAmount ?? b.amount)}</td>
                  <td><Badge status={b.status} /></td>
                  <td className="num actions">
                    {b.status === 'confirmed' && <Link to={`/room/${b._id}`} className="btn sm">Session room</Link>}
                    {b.status === 'confirmed' && (
                      <button className="btn sm okb" disabled={!started || busy === b._id} title={started ? '' : 'You can mark it done once it has started'} onClick={() => act(b, 'complete')}>Mark done</button>
                    )}
                    {['pending_payment', 'awaiting_confirmation', 'confirmed'].includes(b.status) && (
                      <button className="btn sm line" disabled={busy === b._id} onClick={() => act(b, 'cancel')}>Cancel</button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
