import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { Badge } from './MyBookings.jsx';
import { ghs, when } from './tutorShared.js';

const pad = (n) => String(n).padStart(2, '0');
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};

export default function SessionRoom() {
  const { id } = useParams();
  const { user, setUser } = useAuth();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  const load = () => api(`/sessions/${id}`).then((d) => setS(d.session)).catch((err) => setError(err.message));
  useEffect(() => {
    load();
    const t = setInterval(() => !document.hidden && load(), 10000); // picks up when the other person starts or ends
    return () => clearInterval(t);
  }, [id]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  async function act(action) {
    if (action === 'end' && !window.confirm('End the session now? The cost is worked out from the minutes used.')) return;
    setBusy(true);
    setError('');
    try {
      const d = await api(`/sessions/${id}/${action}`, { method: 'POST' });
      setS(d.session);
      if (action === 'end' && user?.role === 'learner') api('/auth/me').then((m) => setUser(m.user ?? m)).catch(() => {});
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!s) return <main><div className="wrap">{error ? <div className="panel pad"><h1>Session room</h1><p className="err">{error}</p></div> : <p className="sub">Loading…</p>}</div></main>;

  const running = s.startedAt && !s.endedAt;
  const elapsed = s.startedAt ? (s.endedAt ? new Date(s.endedAt) : now) - new Date(s.startedAt) : 0;
  const bookedMs = s.sessionMinutes * 60000;
  const over = running && elapsed > bookedMs;
  const isLearner = user?.role === 'learner';
  const back = isLearner ? '/bookings' : user?.role === 'tutor' ? '/tutor/sessions' : '/admin/bookings';

  return (
    <main><div className="wrap">
      <div className="head">
        <div>
          <h1>Session room</h1>
          <p className="sub"><span className="tag">{s.course}</span> {s.learner?.name} with {s.tutor?.name} · {when(s.scheduledAt)}</p>
        </div>
        <Link to={back} className="btn line sm">Back</Link>
      </div>

      <div className="two">
        <section className="room">
          {s.mode === 'campus' ? <>
            <p className="note">Meet in person</p>
            <p className="room-link"><b>📍 {s.meetPlace || 'On campus'}</b></p>
            <p className="note" style={{ marginTop: 4 }}>Start the timer when you meet. Use chat if you can't find each other.</p>
          </> : <>
            <p className="note">Meeting link</p>
            <a className="mono room-link" href={s.meetingLink} target="_blank" rel="noreferrer">{s.meetingLink.replace('https://', '')}</a>
          </>}
          <p className="note" style={{ marginTop: 18 }}>{s.endedAt ? 'Session ended' : running ? (over ? 'Over the booked time' : 'In session') : 'Not started'}</p>
          <p className={`timer ${over ? 'over' : ''}`}>{clock(elapsed)}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {s.status === 'confirmed' && !s.startedAt && <button className="btn" disabled={busy} onClick={() => act('start')}>Start session</button>}
            {running && <button className="btn" disabled={busy} onClick={() => act('end')}>End session</button>}
            {!s.endedAt && s.mode !== 'campus' && <a className="btn line" href={s.meetingLink} target="_blank" rel="noreferrer">Join video call</a>}
            <Link className="btn line" to={`/messages?with=${isLearner ? s.tutor?._id : s.learner?._id}`}>Open chat</Link>
          </div>
          {error && <p className="err" role="alert">{error}</p>}
        </section>

        <aside className="panel">
          <div className="pad">
            <div className="line-item"><span>Status</span><Badge status={s.status} /></div>
            <div className="line-item"><span>Booked length</span><b>{s.sessionMinutes} min</b></div>
            <div className="line-item"><span>Session price</span><b>{ghs(s.amount)}</b></div>
            <div className="line-item"><span>Rate per minute</span><b>{ghs(s.ratePerMinute)}</b></div>
            {s.endedAt && (
              <>
                <div className="line-item"><span>Minutes used</span><b>{s.minutesUsed} min</b></div>
                <div className="line-item total"><span>Session cost</span><b>{ghs(s.chargedAmount)}</b></div>
                {s.creditReturned > 0 && <div className="line-item"><span>Back to learner as credit</span><b>{ghs(s.creditReturned)}</b></div>}
              </>
            )}
          </div>
          <p className="note pad" style={{ borderTop: '1px solid var(--line)' }}>
            Either of you can start the timer up to 15 minutes before the session time. When it ends, the session costs only the minutes used, up to the booked length. Unused minutes go back to the learner as PTP credit for their next booking.
          </p>
          {s.endedAt && isLearner && <div className="pad" style={{ paddingTop: 0 }}><Link to={`/rate/${s._id}`} className="btn full">Rate this session</Link></div>}
        </aside>
      </div>
    </div></main>
  );
}
