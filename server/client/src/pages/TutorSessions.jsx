import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import NotifyCard from '../components/NotifyCard.jsx';
import Avatar from '../components/Avatar.jsx';
import { Badge } from './MyBookings.jsx';
import { ghs } from './tutorShared.js';

const TABS = [
  ['upcoming', 'Upcoming', (b) => b.status === 'confirmed'],
  ['waiting', 'Waiting for payment', (b) => ['pending_payment', 'awaiting_confirmation'].includes(b.status)],
  ['past', 'Past', (b) => ['completed', 'cancelled'].includes(b.status)],
];
const ref = (id) => 'PTP-' + String(id).slice(-6).toUpperCase();
const dayNum = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric' });
const month = (d) => new Date(d).toLocaleDateString('en-GB', { month: 'short' });
const weekdayTime = (d) => new Date(d).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
const fullDate = (d) => new Date(d).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export default function TutorSessions() {
  const [bookings, setBookings] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [openId, setOpenId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');

  const load = () => api('/bookings/mine').then((d) => setBookings(d.bookings ?? [])).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  async function act(b, action) {
    const q = action === 'complete'
      ? `Mark ${b.course} with ${b.learner?.name} as done? The learner will then be able to rate you.`
      : `Cancel ${b.course} with ${b.learner?.name} on ${fullDate(b.scheduledAt)}?`;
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
      <div className="head"><div><h1>My sessions</h1><p className="sub">Tap a session to see its details.</p></div></div>

      <NotifyCard compact />


      <div className="tabs" role="tablist">
        {TABS.map(([key, label, f]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => { setTab(key); setOpenId(''); }}>
            {label} <span className="count">{(bookings || []).filter(f).length}</span>
          </button>
        ))}
      </div>
      {error && <p className="err" role="alert">{error}</p>}

      {bookings === null && <p className="sub">Loading…</p>}
      {bookings && list.length === 0 && <div className="panel empty">Nothing here yet.</div>}

      <div className="session-list">
        {list.map((b) => {
          const open = openId === b._id;
          const started = new Date(b.scheduledAt) <= new Date();
          return (
            <article key={b._id} className={`session-card panel ${open ? 'open' : ''}`}>
              <button type="button" className="session-row" aria-expanded={open} onClick={() => setOpenId(open ? '' : b._id)}>
                <span className="date-chip"><b>{dayNum(b.scheduledAt)}</b><span>{month(b.scheduledAt)}</span></span>
                <span className="session-main">
                  <span className="session-title">{b.learner?.name} <span className="tag">{b.course}</span></span>
                  <span className="session-meta"><span className="note">{weekdayTime(b.scheduledAt)} · {b.sessionMinutes} min</span><Badge status={b.status} /></span>
                </span>
                <svg className="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </button>

              {open && (
                <div className="session-details">
                  <div className="detail-grid">
                    <div className="learner-line"><Avatar user={b.learner} size={36} /><div><b>{b.learner?.name}</b><div className="note mono">{b.learner?.phone || 'No phone'}</div></div></div>
                    <div><span className="note">When</span><p>{fullDate(b.scheduledAt)}</p></div>
                    <div><span className="note">Course</span><p>{b.course}</p></div>
                    <div><span className="note">Where</span><p>{b.mode === 'campus' ? `📍 ${b.meetPlace || 'On campus'}` : '💻 Online'}</p></div>
                    <div><span className="note">Length</span><p>{b.minutesUsed ? `${b.minutesUsed} of ${b.sessionMinutes} min used` : `${b.sessionMinutes} min booked`}</p></div>
                    <div><span className="note">Session price</span><p>{ghs(b.chargedAmount ?? b.amount)}</p></div>
                    <div><span className="note">Reference</span><p className="mono">{ref(b._id)}</p></div>
                  </div>
                  <div className="learner-note">
                    <span className="note">What they need help with</span>
                    <p>{b.note || 'No note.'}</p>
                  </div>
                  <div className="pad card-actions">
                    {b.status === 'confirmed' && <Link to={`/room/${b._id}`} className="btn sm">Session room</Link>}
                    <Link to={`/messages?with=${b.learner?._id}`} className="btn sm line">Message {b.learner?.name?.split(' ')[0]}</Link>
                    <span style={{ flex: 1 }} />
                    {b.status === 'confirmed' && (
                      <button className="btn sm okb" disabled={!started || busy === b._id} title={started ? '' : 'You can mark it done once it has started'} onClick={() => act(b, 'complete')}>Mark done</button>
                    )}
                    {['pending_payment', 'awaiting_confirmation', 'confirmed'].includes(b.status) && (
                      <button className="btn sm badb" disabled={busy === b._id} onClick={() => act(b, 'cancel')}>Cancel</button>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div></main>
  );
}
