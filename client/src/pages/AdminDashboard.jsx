import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats').then(setS).catch((err) => setError(err.message));
  }, []);

  const n = (k) => (s ? s[k] : '–');

  return (
    <main><div className="wrap">
      <div className="head">
        <div><h1>Welcome, {user?.name?.split(' ')[0]}</h1><p className="sub">PTP Learn admin · what needs your attention today.</p></div>
      </div>
      {error && <p className="err" role="alert">{error}</p>}

      <div className="stats">
        <div><b>{n('paymentsToCheck')}</b><span>payments to check</span></div>
        <div><b>{n('pendingTutors')}</b><span>tutors waiting for approval</span></div>
        <div><b>{n('tutors')}</b><span>approved tutors</span></div>
        <div><b>{n('learners')}</b><span>learners</span></div>
        <div><b>{n('bookings')}</b><span>bookings in total</span></div>
      </div>

      <div className="todo">
        <Link to="/admin/payments" className="panel pad todo-item">
          <div><h3>Payments to confirm</h3><p className="sub">Match each transaction ID with PTP's MoMo messages.</p></div>
          <span className={`pill ${s?.paymentsToCheck ? 'hot' : ''}`}>{n('paymentsToCheck')}</span>
        </Link>
        <Link to="/admin/tutors" className="panel pad todo-item">
          <div><h3>Approve tutors</h3><p className="sub">Check each tutor's transcript and grades.</p></div>
          <span className={`pill ${s?.pendingTutors ? 'hot' : ''}`}>{n('pendingTutors')}</span>
        </Link>
      </div>
    </div></main>
  );
}
