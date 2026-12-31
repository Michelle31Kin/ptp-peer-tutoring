import { modesOf, MODE_LABEL } from './tutorShared.js';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';

const stars = (n) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
const ghs = (n) => 'GHS ' + Number(n || 0).toFixed(2);
const day = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

export default function TutorProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tutor, setTutor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [error, setError] = useState('');
  const [canReview, setCanReview] = useState([]); // learner's completed sessions with this tutor, not reviewed yet
  const [rv, setRv] = useState({ bookingId: '', rating: 0, hover: 0, comment: '', busy: false, msg: '', bad: false });

  useEffect(() => {
    api(`/tutors/${id}`)
      .then((d) => setTutor(d.profile))
      .catch((err) => setError(err.message));
    api(`/reviews/tutor/${id}`)
      .then((d) => setReviews(Array.isArray(d) ? d : d.reviews ?? []))
      .catch(() => setReviews([]));
  }, [id]);

  useEffect(() => {
    if (user?.role !== 'learner') return;
    api(`/reviews/can/${id}`).then((d) => {
      setCanReview(d.bookings || []);
      setRv((v) => ({ ...v, bookingId: d.bookings?.[0]?._id || '' }));
    }).catch(() => {});
  }, [id, user]);

  async function sendReview(e) {
    e.preventDefault();
    if (!rv.rating) return setRv({ ...rv, msg: 'Choose from 1 to 5 stars.', bad: true });
    setRv({ ...rv, busy: true, msg: '' });
    try {
      await api('/reviews', { method: 'POST', body: { bookingId: rv.bookingId, rating: rv.rating, comment: rv.comment.trim() } });
      const [d, t] = await Promise.all([api(`/reviews/tutor/${id}`), api(`/tutors/${id}`)]);
      setReviews(d.reviews ?? []);
      setTutor(t.profile);
      const left = canReview.filter((b) => b._id !== rv.bookingId);
      setCanReview(left);
      setRv({ bookingId: left[0]?._id || '', rating: 0, hover: 0, comment: '', busy: false, msg: 'Thanks! Your review is up.', bad: false });
    } catch (err) {
      setRv({ ...rv, busy: false, msg: err.message, bad: true });
    }
  }

  if (error) return (
    <main><div className="wrap">
      <Link to="/tutors" className="btn line sm">← Back to tutors</Link>
      <div className="panel pad" style={{ marginTop: 16 }}><h1>Tutor not found</h1><p className="sub">{error}</p></div>
    </div></main>
  );
  if (!tutor) return <main><div className="wrap"><p className="sub">Loading…</p></div></main>;

  const name = tutor.user?.name || 'Tutor';
  const first = name.split(' ')[0];
  const isLearner = user?.role === 'learner';
  // Guests are asked to log in first; tutors and admins can't book.
  const book = () => (user ? navigate(`/book/${tutor._id}`) : navigate('/login', { state: { from: `/book/${tutor._id}` } }));

  return (
    <main><div className="wrap">
      <Link to="/tutors" className="btn line sm">← Back to tutors</Link>

      <div className="two" style={{ marginTop: 16 }}>
        <div className="panel">
          <div className="pad profile-top">
            <Avatar user={tutor.user} size={72} />
            <div>
              <h1>{name}</h1>
              <p className="sub">
                <span className="badge b-ok">Approved by PTP</span>
                {' · '}
                {tutor.ratingCount ? (
                  <><span className="stars">{stars(tutor.ratingAvg)}</span> {Number(tutor.ratingAvg).toFixed(1)} from {tutor.ratingCount} review{tutor.ratingCount > 1 ? 's' : ''}</>
                ) : 'No reviews yet'}
              </p>
            </div>
          </div>

          {(tutor.bio || tutor.availability) && (
            <div className="pad">
              {tutor.bio && <p>{tutor.bio}</p>}
              {tutor.availability && <p className="note" style={{ marginTop: 8 }}>Available: {tutor.availability}</p>}
            </div>
          )}

          <table>
            <thead><tr><th>Course</th><th>Title</th><th>Grade</th></tr></thead>
            <tbody>
              {(tutor.courses || []).map((c) => (
                <tr key={c.code}><td><span className="tag">{c.code}</span></td><td>{c.title || '—'}</td><td><b>{c.grade || '—'}</b></td></tr>
              ))}
            </tbody>
          </table>

          <div className="pad" style={{ borderTop: '1px solid var(--line)' }}>
            <h2 style={{ marginBottom: 6 }}>Reviews</h2>

            {isLearner && canReview.length > 0 && (
              <form className="review-form" onSubmit={sendReview}>
                <b>Write a review</b>
                {canReview.length > 1 ? (
                  <select aria-label="Which session" value={rv.bookingId} onChange={(e) => setRv({ ...rv, bookingId: e.target.value })}>
                    {canReview.map((b) => <option key={b._id} value={b._id}>{b.course} · {day(b.scheduledAt)}</option>)}
                  </select>
                ) : <p className="note">For your {canReview[0].course} session on {day(canReview[0].scheduledAt)}</p>}
                <div className="star-pick" role="radiogroup" aria-label="Rating" onMouseLeave={() => setRv({ ...rv, hover: 0 })}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={rv.rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
                      className={(rv.hover || rv.rating) >= n ? 'on' : ''}
                      onMouseEnter={() => setRv({ ...rv, hover: n })} onClick={() => setRv({ ...rv, rating: n })}>★</button>
                  ))}
                </div>
                <textarea rows="3" maxLength={1000} placeholder={`How was your session with ${first}?`} value={rv.comment} onChange={(e) => setRv({ ...rv, comment: e.target.value })} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button className="btn sm" disabled={rv.busy}>{rv.busy ? 'Posting…' : 'Post review'}</button>
                </div>
              </form>
            )}
            {rv.msg && <p className={rv.bad ? 'err' : 'ok-msg'} role="status">{rv.msg}</p>}
            {isLearner && canReview.length === 0 && !rv.msg && <p className="note" style={{ marginBottom: 8 }}>You can review {first} after you finish a session together.</p>}
            {reviews.length === 0 && <p className="note">No reviews yet.</p>}
            {reviews.map((r) => (
              <div key={r._id} className="review">
                <span className="stars">{stars(r.rating)}</span>{' '}
                <b>{r.learner?.name || 'Learner'}</b> <span className="note">· {day(r.createdAt)}</span>
                {r.comment && <p style={{ marginTop: 4 }}>{r.comment}</p>}
              </div>
            ))}
          </div>
        </div>

        <aside className="panel pad">
          <p className="note">Price per session</p>
          <p className="price">{ghs(tutor.sessionPrice)}</p>
          <p className="note">{tutor.sessionMinutes || 60} minutes · paid to PTP by MoMo</p>
          <p className="note" style={{ marginTop: 14 }}>How you can meet</p>
          <div className="meet-modes">
            {modesOf(tutor).map((m) => (
              <div key={m} className="meet-mode">
                <b>{m === 'online' ? '💻' : '📍'} {MODE_LABEL[m]}</b>
                <span className="note">{m === 'online' ? 'Video call in the session room' : tutor.campusSpot || 'On campus'}</span>
              </div>
            ))}
          </div>
          {(!user || isLearner) && <button className="btn full" style={{ marginTop: 16 }} onClick={book}>Book a session</button>}
          {isLearner && <Link to={`/messages?with=${tutor.user?._id}`} className="btn line full" style={{ marginTop: 8 }}>Message {first}</Link>}
        </aside>
      </div>
    </div></main>
  );
}
