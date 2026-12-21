import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const LINKS = {
  guest: [['/', 'Home'], ['/tutors', 'Find tutors']],
  learner: [['/dashboard', 'Dashboard'], ['/tutors', 'Find tutors'], ['/bookings', 'My bookings'], ['/messages', 'Messages']],
  tutor: [['/tutor', 'Dashboard'], ['/tutor/sessions', 'Sessions'], ['/tutor/earnings', 'Earnings'], ['/messages', 'Messages'], ['/tutor/profile', 'Profile']],
  admin: [['/admin', 'Overview'], ['/admin/tutors', 'Tutors'], ['/admin/payments', 'Payments'], ['/admin/bookings', 'Bookings'], ['/admin/users', 'Users'], ['/admin/payouts', 'Payouts']],
};

const initials = (name = '') => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = LINKS[user?.role || 'guest'];

  return (
    <header className="nav">
      <div className="wrap">
        <Link to="/" className="brand"><i />PTP Learn</Link>
        <nav className="links">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end>{label}</NavLink>
          ))}
        </nav>
        <div className="right">
          {user ? (
            <>
              <span className="who">
                <span className="av" style={{ width: 28, height: 28, fontSize: 11, background: user.role === 'admin' ? 'var(--blue)' : 'var(--char)' }}>
                  {initials(user.name)}
                </span>
                {user.name}
              </span>
              <Link to="/settings" className="ghost">Settings</Link>
              <button className="ghost" onClick={() => { logout(); navigate('/'); }}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/login" className="ghost">Log in</Link>
              <Link to="/signup" className="solid">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
