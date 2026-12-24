import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { Badge } from './MyBookings.jsx';

const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
const when = (d) =>
  new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const ACTIVE = ['pending_payment', 'awaiting_confirmation', 'confirmed'];

export default function LearnerDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    api('/bookings/mine').then((d) => setBookings(d.bookings ?? [])).catch((err) => setError(err.message));
  }, []);

  const all = bookings || [];
  const now = new Date();
  const upcoming = all.filter((b) => ACTIVE.includes(b.status)).sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  const next = upcoming.find((b) => b.status === 'confirmed' && new Date(b.scheduledAt) >= now);
  const toPay = all.filter((b) => b.status === 'pending_payment');
  const done = all.filter((b) => b.status === 'completed');
  const first = user?.name?.split(' ')[0] || '';

  const search = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/tutors?course=${encodeURIComponent(q.trim())}` : '/tutors');
  };

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>Hi {first}</h1><p className="sub">Here's where your sessions stand.</p></div>
        <form className="quick-search" onSubmit={search}>
          <input aria-label="Course code" placeholder="Find a tutor, e.g. DCIT 201" value={q} onChange={(e) => setQ(e.target.value)} />
          <button className="btn">Search</button>
        </form>
      </div>

      {error && <p className="err" role="alert">{error}</p>}

      <div className="stats">
        <div><b>{upcoming.length}</b><span>upcoming sessions</span></div>
        <div><b>{toPay.length}</b><span>waiting for payment</span></div>
        <div><b>{done.length}</b><span>sessions completed</span></div>
        <div><b>{ghs(user?.credit || 0)}</b><span>PTP credit for your next booking</span></div>
      </div>

      <div className="two">
        <section>
          <div className="head sm"><h2>Upcoming</h2><Link to="/bookings">All bookings</Link></div>
          <div className="panel scroll">
            <table className="stack">
              <thead><tr><th>When</th><th>Course</th><th>Tutor</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {bookings === null && <tr><td colSpan="5" className="empty">Loading…</td></tr>}
                {bookings && upcoming.length === 0 && (
                  <tr><td colSpan="5" className="empty">No upcoming sessions. <Link to="/tutors">Find a tutor</Link></td></tr>
                )}
                {upcoming.slice(0, 5).map((b) => (
                  <tr key={b._id}>
                    <td>{when(b.scheduledAt)}</td>
                    <td><span className="tag">{b.course}</span></td>
                    <td>{b.tutor?.name}</td>
                    <td><Badge status={b.status} /></td>
                    <td className="num">
                      {b.status === 'pending_payment' && <Link to={`/pay/${b._id}`} className="btn sm amber">Pay now</Link>}
                      {b.status === 'confirmed' && <Link to={`/room/${b._id}`} className="btn sm line">Room</Link>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside style={{ display: 'grid', gap: 16 }}>
          <div className="next-card">
            <p className="note">Next session</p>
            {next ? (
              <>
                <p className="next-when">{when(next.scheduledAt)}</p>
                <p><span className="tag dark">{next.course}</span> with <b>{next.tutor?.name}</b></p>
                <p className="note" style={{ marginTop: 6 }}>{next.sessionMinutes} minutes</p>
                <Link to={`/room/${next._id}`} className="btn sm ink" style={{ marginTop: 12 }}>Open session room</Link>
              </>
            ) : <p style={{ marginTop: 6 }}>No confirmed session yet.</p>}
          </div>

          {toPay.length > 0 && (
            <div className="panel pad">
              <h3>Payment needed</h3>
              <p className="sub">Your booking isn't confirmed until PTP receives your MoMo payment.</p>
              {toPay.map((b) => (
                <div key={b._id} className="line-item">
                  <span>{b.course} · {b.tutor?.name}</span>
                  <Link to={`/pay/${b._id}`}>Pay {ghs(b.amount)}</Link>
                </div>
              ))}
            </div>
          )}

          {done.length > 0 && (
            <div className="panel pad">
              <h3>Rate your tutors</h3>
              <p className="sub">Ratings help other students choose.</p>
              {done.slice(0, 3).map((b) => (
                <div key={b._id} className="line-item">
                  <span>{b.course} · {b.tutor?.name}</span>
                  <Link to={`/rate/${b._id}`}>Rate</Link>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div></main>
  );
}
