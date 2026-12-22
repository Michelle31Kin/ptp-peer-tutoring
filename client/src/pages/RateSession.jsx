import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { day } from './tutorShared.js';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

export default function RateSession() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(undefined);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/bookings/mine')
      .then((d) => setBooking((d.bookings ?? []).find((b) => b._id === id) || null))
      .catch((err) => setError(err.message));
  }, [id]);

  if (booking === undefined && !error) return <main><div className="wrap"><p className="sub">Loading…</p></div></main>;
  if (!booking || booking.status !== 'completed') return (
    <main><div className="wrap"><div className="panel pad">
      <h1>Can't rate this session</h1>
      <p className="sub">{error || 'Only completed sessions can be rated.'}</p>
      <Link to="/bookings" className="btn line sm" style={{ marginTop: 14 }}>Back to my bookings</Link>
    </div></div></main>
  );

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!rating) return setError('Choose from 1 to 5 stars.');
    setBusy(true);
    try {
      await api('/reviews', { method: 'POST', body: { bookingId: id, rating, comment: comment.trim() } });
      navigate('/bookings', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const shown = hover || rating;
  return (
    <main><div className="wrap">
      <div className="panel pad" style={{ maxWidth: 560 }}>
        <h1>Rate your session</h1>
        <p className="sub"><span className="tag">{booking.course}</span> with {booking.tutor?.name} · {day(booking.scheduledAt)}</p>
        <form onSubmit={submit} noValidate>
          <p className="lbl">How was it?</p>
          <div className="star-pick" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                className={n <= shown ? 'on' : ''} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)}>★</button>
            ))}
            <span className="note">{LABELS[shown]}</span>
          </div>
          <label htmlFor="comment">Comment <span className="note">(optional, shown on the tutor's profile)</span></label>
          <textarea id="comment" rows="4" maxLength={500} placeholder="What helped? What could be better?" value={comment} onChange={(e) => setComment(e.target.value)} />
          <p className="err" role="alert">{error}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Submit rating'}</button>
            <Link to="/bookings" className="btn line">Cancel</Link>
          </div>
        </form>
      </div>
    </div></main>
  );
}
