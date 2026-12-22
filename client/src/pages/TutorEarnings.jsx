import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { ghs, day } from './tutorShared.js';

export default function TutorEarnings() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/bookings/mine').then((d) => setBookings(d.bookings ?? [])).catch((err) => setError(err.message));
  }, []);

  const done = (bookings || []).filter((b) => b.status === 'completed').sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt));
  const upcoming = (bookings || []).filter((b) => b.status === 'confirmed');
  const collected = done.reduce((s, b) => s + (b.amount || 0), 0);
  const ahead = upcoming.reduce((s, b) => s + (b.amount || 0), 0);

  return (
    <main><div className="wrap">
      <div className="head"><div><h1>Earnings</h1><p className="sub">What learners have paid PTP for your sessions.</p></div></div>
      {error && <p className="err" role="alert">{error}</p>}

      <div className="stats">
        <div><b>{done.length}</b><span>sessions completed</span></div>
        <div><b>{ghs(collected)}</b><span>collected for completed sessions</span></div>
        <div><b>{ghs(ahead)}</b><span>in confirmed upcoming sessions</span></div>
      </div>

      <div className="panel pad notice">
        <b>How payouts work</b>
        <p className="sub">PTP collects every payment, then pays tutors on MoMo based on completed sessions and, later, ratings. Your payout amounts and dates will show here once PTP sets the payout rules.</p>
      </div>

      <h2 style={{ margin: '22px 0 10px' }}>Completed sessions</h2>
      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>Date</th><th>Course</th><th>Learner</th><th className="num">Paid by learner</th></tr></thead>
          <tbody>
            {bookings === null && <tr><td colSpan="4" className="empty">Loading…</td></tr>}
            {bookings && done.length === 0 && <tr><td colSpan="4" className="empty">No completed sessions yet.</td></tr>}
            {done.map((b) => (
              <tr key={b._id}>
                <td>{day(b.scheduledAt)}</td>
                <td><span className="tag">{b.course}</span></td>
                <td>{b.learner?.name}</td>
                <td className="num">{ghs(b.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
