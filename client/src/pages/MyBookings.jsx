import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
const ref = (id) => 'PTP-' + String(id).slice(-6).toUpperCase();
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
  const [bookings, setBookings] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [error, setError] = useState('');

  const load = () =>
    api('/bookings/mine')
      .then((d) => setBookings(d.bookings ?? []))
      .catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  async function cancel(b) {
    if (!window.confirm(`Cancel ${b.course} with ${b.tutor?.name} on ${when(b.scheduledAt)}?`)) return;
    try {
      await api(`/bookings/${b._id}/cancel`, { method: 'PATCH' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const filter = TABS.find((t) => t[0] === tab)[2];
  const list = (bookings || []).filter(filter);

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>My bookings</h1><p className="sub">Your sessions and where each payment stands.</p></div>
        <Link to="/tutors" className="btn sm">Book a new session</Link>
      </div>

      <div className="tabs" role="tablist">
        {TABS.map(([key, label, fn]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
            {label} <span className="count">{(bookings || []).filter(fn).length}</span>
          </button>
        ))}
      </div>

      {error && <p className="err" role="alert">{error}</p>}

      <div className="panel scroll">
        <table className="stack">
          <thead>
            <tr><th>Ref</th><th>When</th><th>Course</th><th>Tutor</th><th className="num">Amount</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {bookings === null && <tr><td colSpan="7" className="empty">Loading…</td></tr>}
            {bookings && list.length === 0 && (
              <tr><td colSpan="7" className="empty">
                {tab === 'upcoming' ? <>No upcoming sessions. <Link to="/tutors">Find a tutor</Link></> : 'Nothing here yet.'}
              </td></tr>
            )}
            {list.map((b) => (
              <tr key={b._id}>
                <td><span className="mono">{ref(b._id)}</span></td>
                <td>{when(b.scheduledAt)}<div className="note">{b.sessionMinutes} min</div></td>
                <td><span className="tag">{b.course}</span></td>
                <td>{b.tutor?.name}</td>
                <td className="num">{ghs(b.chargedAmount ?? b.amountDue ?? b.amount)}{b.creditUsed > 0 && <div className="note">+{ghs(b.creditUsed)} credit</div>}</td>
                <td><Badge status={b.status} /></td>
                <td className="num actions">
                  {b.status === 'pending_payment' && <Link to={`/pay/${b._id}`} className="btn sm amber">Pay now</Link>}
                  {b.status === 'confirmed' && <Link to={`/room/${b._id}`} className="btn sm">Session room</Link>}
                  {b.status === 'completed' && <Link to={`/rate/${b._id}`} className="btn sm line">Rate</Link>}
                  {['pending_payment', 'awaiting_confirmation', 'confirmed'].includes(b.status) && (
                    <button className="btn sm line" onClick={() => cancel(b)}>Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
