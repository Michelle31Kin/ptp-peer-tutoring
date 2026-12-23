import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Badge, STATUS } from './MyBookings.jsx';
import { ghs, when } from './tutorShared.js';

const ref = (id) => 'PTP-' + String(id).slice(-6).toUpperCase();

export default function AdminBookings() {
  const [list, setList] = useState(null);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setList(null);
    api('/admin/bookings' + (status ? `?status=${status}` : ''))
      .then((d) => setList(d.bookings ?? []))
      .catch((err) => setError(err.message));
  }, [status]);

  const needle = q.trim().toLowerCase();
  const shown = (list || []).filter((b) => !needle ||
    [ref(b._id), b.course, b.learner?.name, b.tutor?.name, b.momo?.transactionId].some((x) => String(x || '').toLowerCase().includes(needle)));

  return (
    <main><div className="wrap">
      <div className="head"><div><h1>All bookings</h1><p className="sub">{list ? `${shown.length} shown` : 'Loading…'}</p></div></div>
      <div className="filters">
        <div><label htmlFor="q">Search</label><input id="q" placeholder="Ref, course, name or transaction ID" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div style={{ flex: '0 1 240px' }}>
          <label htmlFor="st">Status</label>
          <select id="st" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(STATUS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </div>
      </div>
      {error && <p className="err" role="alert">{error}</p>}

      <div className="panel scroll">
        <table className="stack">
          <thead><tr><th>Ref</th><th>When</th><th>Course</th><th>Learner</th><th>Tutor</th><th className="num">Paid</th><th>Minutes</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {list && shown.length === 0 && <tr><td colSpan="9" className="empty">No bookings found.</td></tr>}
            {shown.map((b) => (
              <tr key={b._id}>
                <td><span className="mono">{ref(b._id)}</span></td>
                <td>{when(b.scheduledAt)}</td>
                <td><span className="tag">{b.course}</span></td>
                <td>{b.learner?.name}<div className="note">{b.learner?.phone}</div></td>
                <td>{b.tutor?.name}</td>
                <td className="num">{ghs(b.amountDue ?? b.amount)}{b.creditUsed > 0 && <div className="note">+{ghs(b.creditUsed)} credit</div>}</td>
                <td>{b.minutesUsed ? `${b.minutesUsed}/${b.sessionMinutes}` : `–/${b.sessionMinutes}`}</td>
                <td><Badge status={b.status} /></td>
                <td className="num">{b.status === 'confirmed' && <Link to={`/room/${b._id}`} className="btn sm line">Room</Link>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div></main>
  );
}
