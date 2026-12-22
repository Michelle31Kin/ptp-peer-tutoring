import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import Avatar from './Avatar.jsx';

const LINKS = {
  guest: [['/', 'Home'], ['/tutors', 'Find tutors']],
  learner: [['/dashboard', 'Dashboard'], ['/tutors', 'Find tutors'], ['/bookings', 'My bookings'], ['/messages', 'Messages']],
  tutor: [['/tutor', 'Dashboard'], ['/tutor/sessions', 'Sessions'], ['/tutor/earnings', 'Earnings'], ['/messages', 'Messages'], ['/tutor/profile', 'Profile']],
  admin: [['/admin', 'Overview'], ['/admin/tutors', 'Tutors'], ['/admin/payments', 'Payments'], ['/admin/bookings', 'Bookings'], ['/admin/users', 'Users'], ['/admin/payouts', 'Payouts']],
};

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
                <Avatar user={user} size={28} />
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
