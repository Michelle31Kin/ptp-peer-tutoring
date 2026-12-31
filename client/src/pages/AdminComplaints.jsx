import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

// Admin: read complaints, reply, and mark them resolved.
export default function AdminComplaints() {
  const [status, setStatus] = useState('open');
  const [list, setList] = useState(null);
  const [replies, setReplies] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = () => api('/complaints' + (status ? `?status=${status}` : '')).then((d) => setList(d.complaints ?? [])).catch((err) => setError(err.message));
  useEffect(() => { setList(null); load(); }, [status]);

  async function save(c, next) {
    setBusy(c._id); setError('');
    try {
      await api(`/complaints/${c._id}`, { method: 'PATCH', body: { reply: replies[c._id] ?? c.reply ?? '', status: next } });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy('');
    }
  }

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>Complaints</h1><p className="sub">From learners and tutors. Your reply shows on their Complaints page.</p></div>
      </div>
      <div className="tabs" role="tablist">
        {[['open', 'Open'], ['resolved', 'Resolved'], ['', 'All']].map(([k, l]) => (
          <button key={l} role="tab" aria-selected={status === k} className={status === k ? 'on' : ''} onClick={() => setStatus(k)}>{l}</button>
        ))}
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {list === null && <p className="sub">Loading…</p>}
      {list?.length === 0 && <div className="panel pad"><p className="sub">No {status || ''} complaints.</p></div>}
      <div style={{ display: 'grid', gap: 12 }}>
        {list?.map((c) => (
          <div key={c._id} className="panel pad">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <b>{c.subject}</b>
                <p className="note">{c.category} · {day(c.createdAt)} · from {c.from?.name || 'removed user'} ({c.from?.role}{c.from?.phone ? `, ${c.from.phone}` : ''})</p>
                {c.booking && <p className="note">Session: {c.booking.course} · {c.booking.learner?.name} with {c.booking.tutor?.name} · {day(c.booking.scheduledAt)}</p>}
              </div>
              <span className={`badge ${c.status === 'resolved' ? 'b-ok' : 'b-chk'}`}>{c.status === 'resolved' ? 'Resolved' : 'Open'}</span>
            </div>
            <p style={{ marginTop: 10, whiteSpace: 'pre-wrap' }}>{c.details}</p>
            <label htmlFor={`r-${c._id}`}>Reply</label>
            <textarea id={`r-${c._id}`} rows="3" maxLength={2000} placeholder="What PTP did or will do about it" value={replies[c._id] ?? c.reply ?? ''} onChange={(e) => setReplies({ ...replies, [c._id]: e.target.value })} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              <button className="btn sm" disabled={busy === c._id} onClick={() => save(c, 'resolved')}>{c.status === 'resolved' ? 'Update reply' : 'Reply and resolve'}</button>
              {c.status === 'resolved' && <button className="btn sm line" disabled={busy === c._id} onClick={() => save(c, 'open')}>Reopen</button>}
              {c.from && <Link to={`/messages?with=${c.from._id}`} className="btn sm line">Message {c.from.name?.split(' ')[0]}</Link>}
            </div>
          </div>
        ))}
      </div>
    </div></main>
  );
}
