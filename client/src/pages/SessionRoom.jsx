import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { Badge } from './MyBookings.jsx';
import { ghs, when } from './tutorShared.js';
import { coinSound } from '../components/Transitions.jsx';
import NotifyCard from '../components/NotifyCard.jsx';

const pad = (n) => String(n).padStart(2, '0');
const clock = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
};
const countdown = (ms) => {
  const m = Math.max(0, Math.ceil(ms / 60000));
  if (m >= 1440) return `${Math.floor(m / 1440)} day${m >= 2880 ? 's' : ''}`;
  if (m >= 60) return `${Math.floor(m / 60)} h ${m % 60} min`;
  return `${m} min`;
};

// The session runs by the clock: it starts at the booked time and ends after the booked length.
// Nobody presses Start or End; the price agreed when booking is what it costs.
export default function SessionRoom() {
  const { id } = useParams();
  const { user } = useAuth();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [skew, setSkew] = useState(0); // difference between this device's clock and the server's
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [extra, setExtra] = useState(null); // the extra time just added, to remind about paying
  const [asked, setAsked] = useState(false);

  const load = () => api(`/sessions/${id}`).then((d) => {
    setS(d.session);
    if (d.session.now) setSkew(new Date(d.session.now) - Date.now());
  }).catch((err) => setError(err.message));
  useEffect(() => {
    load();
    const t = setInterval(() => !document.hidden && load(), 30000);
    return () => clearInterval(t);
  }, [id]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  async function endNow(early) {
    if (!window.confirm(early ? 'End the session now? The price agreed when booking still applies.' : 'End the session now?')) return;
    setBusy(true); setError('');
    try { const d = await api(`/sessions/${id}/end`, { method: 'POST' }); setS(d.session); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function addTime(minutes) {
    setBusy(true); setError('');
    try {
      const d = await api(`/sessions/${id}/extend`, { method: 'POST', body: { minutes } });
      setS(d.session); setExtra(d.extra);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  if (!s) return <main><div className="wrap">{error ? <div className="panel pad"><h1>Session room</h1><p className="err">{error}</p></div> : <p className="sub">Loading…</p>}</div></main>;

  const t = now + skew;
  const start = new Date(s.startsAt || s.scheduledAt).getTime();
  const end = s.endsAt ? new Date(s.endsAt).getTime() : start + s.sessionMinutes * 60000;
  const cancelled = s.status === 'cancelled';
  const waiting = !cancelled && s.status !== 'completed' && t < start;
  const answerEnd = end + (s.answerMinutes || 5) * 60000;
  const live = !cancelled && s.status === 'confirmed' && t >= start && t < end;
  const timeUp = !cancelled && s.status === 'confirmed' && t >= end && t < answerEnd; // waiting for the extra-time answer
  const done = s.status === 'completed' || (!cancelled && t >= answerEnd);
  if (timeUp && !asked) { setAsked(true); coinSound(); } // a little chime when time is up
  if ((live && end - t < 1000) || (timeUp && answerEnd - t < 1000)) setTimeout(load, 1500); // pick up "completed" right after it ends

  const isLearner = user?.role === 'learner';
  const back = isLearner ? '/bookings' : user?.role === 'tutor' ? '/tutor/sessions' : '/admin/bookings';
  const unpaid = ['pending_payment', 'awaiting_confirmation'].includes(s.status);

  return (
    <main><div className="wrap">
      <div className="head">
        <div>
          <h1>Session room</h1>
          <p className="sub"><span className="tag">{s.course}</span> {s.learner?.name} with {s.tutor?.name} · {when(s.scheduledAt)}</p>
        </div>
        <Link to={back} className="btn line sm">Back</Link>
      </div>

      {!done && !cancelled && <NotifyCard compact />}

      <div className="two">
        <section className="room">
          {s.mode === 'campus' ? <>
            <p className="note">Meet in person</p>
            <p className="room-link"><b>📍 {s.meetPlace || 'On campus'}</b></p>
          </> : <>
            <p className="note">Meeting link</p>
            <a className="mono room-link" href={s.meetingLink} target="_blank" rel="noreferrer">{s.meetingLink.replace('https://', '')}</a>
          </>}

          <p className="note" style={{ marginTop: 18 }}>
            {cancelled ? 'Cancelled' : unpaid ? 'Waiting for payment' : waiting ? 'Starts in' : live ? 'In session · time left' : timeUp ? 'Time is up' : 'Session finished'}
          </p>
          <p className="timer">
            {cancelled || unpaid ? '—' : waiting ? countdown(start - t) : live ? clock(end - t) : timeUp ? '00:00:00' : clock((s.minutesUsed || s.sessionMinutes + (s.extendedMinutes || 0)) * 60000)}
          </p>
          {live && <div className="room-progress" aria-hidden="true"><span style={{ width: `${((t - start) / (end - start)) * 100}%` }} /></div>}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {!done && !cancelled && s.mode !== 'campus' && <a className={`btn${live ? '' : ' line'}`} href={s.meetingLink} target="_blank" rel="noreferrer">Join video call</a>}
            <Link className="btn line" to={`/messages?with=${isLearner ? s.tutor?._id : s.learner?._id}`}>Open chat</Link>
            {live && <button type="button" className="btn line" disabled={busy} onClick={() => endNow(true)}>End session early</button>}
          </div>
          {(s.extendedMinutes > 0) && !done && <p className="note" style={{ marginTop: 10 }}>Includes {s.extendedMinutes} min extra time.</p>}
          {extra && isLearner && <p className="ok-msg" style={{ marginTop: 10 }}>Extra {extra.minutes} min added: {ghs(extra.price)}. Pay it from <Link to="/bookings">My bookings</Link>.</p>}
          {error && <p className="err" role="alert">{error}</p>}
        </section>

        {timeUp && (
          <div className="tour-backdrop" role="dialog" aria-modal="true" aria-labelledby="timeup-title">
            <div className="tour-card" style={{ textAlign: 'center' }}>
              <h2 id="timeup-title">Time has been used up, should the session go into extra time?</h2>
              {isLearner ? <>
                <p className="sub" style={{ margin: '8px 0 16px' }}>Extra time costs {ghs(s.ratePerMinute)} a minute, the same rate as your session. You pay it by MoMo afterwards.</p>
                <div style={{ display: 'grid', gap: 8 }}>
                  <button className="btn" disabled={busy} onClick={() => addTime(15)}>Yes, 15 more minutes · {ghs(s.ratePerMinute * 15)}</button>
                  <button className="btn line" disabled={busy} onClick={() => addTime(30)}>Yes, 30 more minutes · {ghs(s.ratePerMinute * 30)}</button>
                  <button className="btn line" disabled={busy} onClick={() => endNow(false)}>No, end the session</button>
                </div>
              </> : <>
                <p className="sub" style={{ margin: '8px 0 16px' }}>Waiting for {s.learner?.name?.split(' ')[0] || 'the learner'} to choose. Agree it together first.</p>
                <button className="btn line" disabled={busy} onClick={() => endNow(false)}>End the session</button>
              </>}
              <p className="note" style={{ marginTop: 12 }}>If nobody chooses, the session ends in {countdown(answerEnd - t)}.</p>
              {error && <p className="err" role="alert">{error}</p>}
            </div>
          </div>
        )}

        <aside className="panel">
          <div className="pad">
            <div className="line-item"><span>Status</span><Badge status={s.status} /></div>
            <div className="line-item"><span>Starts</span><b>{new Date(start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</b></div>
            <div className="line-item"><span>Ends</span><b>{new Date(end).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</b></div>
            <div className="line-item"><span>Length</span><b>{s.sessionMinutes} min</b></div>
            <div className="line-item total"><span>Price</span><b>{ghs(s.amount)}</b></div>
          </div>
          <p className="note pad" style={{ borderTop: '1px solid var(--line)' }}>
            The session starts and ends by itself at the booked time. You can end it early. When the time is up, the learner can add extra time at the same rate per minute.
            {s.mode === 'campus' ? ' Use chat if you can’t find each other.' : ' Join the video call at the start time.'}
          </p>
          {done && isLearner && <div className="pad" style={{ paddingTop: 0 }}><Link to={`/rate/${s._id}`} className="btn full">Rate this session</Link></div>}
        </aside>
      </div>
    </div></main>
  );
}
