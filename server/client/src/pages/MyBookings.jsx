import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import NotifyCard from '../components/NotifyCard.jsx';
import Avatar from '../components/Avatar.jsx';

const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
const ref = (id) => 'PTP-' + String(id).slice(-6).toUpperCase();
const dayNum = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric' });
const month = (d) => new Date(d).toLocaleDateString('en-GB', { month: 'short' });
const time = (d) => new Date(d).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
const when = (d) =>
  new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const STATUS = {
  pending_payment: ['Awaiting payment', 'b-pay'],
  awaiting_confirmation: ['Payment being checked', 'b-chk'],
  confirmed: ['Confirmed', 'b-ok'],
  completed: ['Completed', 'b-done'],
  cancelled: ['Cancelled', 'b-x'],
};
export const Badge = ({ status }) => {
  const [text, cls] = STATUS[status] || [status, 'b-done'];
  return <span className={`badge ${cls}`}>{text}</span>;
};

const TABS = [
  ['upcoming', 'Upcoming', (b) => ['pending_payment', 'awaiting_confirmation', 'confirmed'].includes(b.status)],
  ['past', 'Past', (b) => ['completed', 'cancelled'].includes(b.status)],
  ['all', 'All', () => true],
];

export default function MyBookings() {
  const [params] = useSearchParams();
  const [bookings, setBookings] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [openId, setOpenId] = useState('');
  const [error, setError] = useState('');

  const load = () =>
    api('/bookings/mine')
      .then((d) => setBookings(d.bookings ?? []))
      .catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  async function cancel(b) {
    const paid = (b.creditUsed || 0) + (b.status === 'confirmed' ? (b.amountDue ?? b.amount) : 0);
    const early = Date.now() - new Date(b.createdAt) <= 24 * 60 * 60 * 1000;
    const money = paid <= 0 ? '' : early
      ? `\n\nGHS ${paid.toFixed(2)} will come back to you as PTP credit.`
      : `\n\nYou booked this more than 24 hours ago, so the GHS ${paid.toFixed(2)} you paid will NOT be refunded.`;
    if (!window.confirm(`Cancel ${b.course} with ${b.tutor?.name} on ${when(b.scheduledAt)}?${money}`)) return;
    setError('');
    try {
      await api(`/bookings/${b._id}/cancel`, { method: 'PATCH' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const filter = TABS.find((t) => t[0] === tab)[2];
  const list = (bookings || []).filter(filter).sort((a, b) =>
    tab === 'past' ? new Date(b.scheduledAt) - new Date(a.scheduledAt) : new Date(a.scheduledAt) - new Date(b.scheduledAt));

  const paidByCredit = params.get('paid') === 'credit';

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>My bookings</h1><p className="sub">Tap a booking to see its details.</p></div>
        <Link to="/tutors" className="btn sm">Book a session</Link>
      </div>

      {paidByCredit && <p className="ok-msg" role="status" style={{ fontSize: 15, margin: '0 0 14px' }}>✓ Paid with your PTP credit. Your session is confirmed.</p>}

      <NotifyCard compact />

      <div className="tabs" role="tablist">
        {TABS.map(([key, label, fn]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => { setTab(key); setOpenId(''); }}>
            {label} <span className="count">{(bookings || []).filter(fn).length}</span>
          </button>
        ))}
      </div>

      {error && <p className="err" role="alert">{error}</p>}
      {bookings === null && <p className="sub">Loading…</p>}
      {bookings && list.length === 0 && (
        <div className="panel empty">{tab === 'upcoming' ? <>No upcoming sessions. <Link to="/tutors">Find a tutor</Link></> : 'Nothing here yet.'}</div>
      )}

      <div className="session-list">
        {list.map((b) => {
          const open = openId === b._id;
          const paid = b.chargedAmount ?? b.amountDue ?? b.amount;
          return (
            <article key={b._id} className={`session-card panel ${open ? 'open' : ''}`}>
              <button type="button" className="session-row" aria-expanded={open} onClick={() => setOpenId(open ? '' : b._id)}>
                <span className="date-chip"><b>{dayNum(b.scheduledAt)}</b><span>{month(b.scheduledAt)}</span></span>
                <span className="session-main">
                  <span className="session-title">{b.tutor?.name} <span className="tag">{b.course}</span>{b.isExtra && <span className="tag extra">Extra time</span>}</span>
                  <span className="session-meta"><span className="note">{time(b.scheduledAt)}</span><Badge status={b.status} /></span>
                </span>
                <svg className="chev" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </button>

              {open && (
                <div className="session-details">
                  <div className="detail-grid">
                    <div className="learner-line"><Avatar user={b.tutor} size={36} /><div><b>{b.tutor?.name}</b><div className="note">Your tutor</div></div></div>
                    <div><span className="note">When</span><p>{when(b.scheduledAt)}</p></div>
                    <div><span className="note">Where</span><p>{b.mode === 'campus' ? `📍 ${b.meetPlace || 'On campus'}` : '💻 Online'}</p></div>
                    <div><span className="note">Length</span><p>{b.minutesUsed ? `${b.minutesUsed} of ${b.sessionMinutes} min used` : `${b.sessionMinutes} min`}</p></div>
                    <div><span className="note">{b.status === 'pending_payment' ? 'To pay' : 'Paid'}</span><p>{ghs(paid)}{b.creditUsed > 0 && <span className="note"> + {ghs(b.creditUsed)} credit</span>}</p></div>
                    <div><span className="note">Reference</span><p className="mono">{ref(b._id)}</p></div>
                  </div>
                  <div className="pad card-actions">
                    {b.status === 'pending_payment' && <Link to={`/pay/${b._id}`} className="btn sm amber">Pay now</Link>}
                    {b.status === 'confirmed' && <Link to={`/room/${b._id}`} className="btn sm">Session room</Link>}
                    {b.status === 'completed' && <Link to={`/rate/${b._id}`} className="btn sm line">Rate</Link>}
                    <Link to={`/messages?with=${b.tutor?._id}`} className="btn sm line">Message</Link>
                    <span style={{ flex: 1 }} />
                    {!b.isExtra && new Date(b.scheduledAt) > new Date() && ['pending_payment', 'awaiting_confirmation', 'confirmed'].includes(b.status) && (
                      <button className="btn sm badb" onClick={() => cancel(b)}>Cancel</button>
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
