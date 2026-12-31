import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import Logo from './Logo.jsx';
import { currentTheme, setTheme } from '../theme.js';
import { play } from './Transitions.jsx';

const LINKS = {
  guest: [['/', 'Home'], ['/tutors', 'Find tutors']],
  learner: [['/dashboard', 'Dashboard'], ['/tutors', 'Find tutors'], ['/bookings', 'My bookings'], ['/messages', 'Messages']],
  tutor: [['/tutor', 'Dashboard'], ['/tutor/sessions', 'Sessions'], ['/tutor/earnings', 'Earnings'], ['/messages', 'Messages'], ['/tutor/profile', 'Profile']],
  admin: [['/admin', 'Overview'], ['/admin/tutors', 'Tutors'], ['/admin/payments', 'Payments'], ['/admin/bookings', 'Bookings'], ['/admin/users', 'Users'], ['/admin/payouts', 'Payouts'], ['/messages', 'Messages']],
};

export default function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = LINKS[user?.role || 'guest'];
  const location = useLocation();
  const [unread, setUnread] = useState(0);
  const [theme, setThemeState] = useState(currentTheme());
  const [open, setOpen] = useState(false); // phone menu

  // Close the phone menu whenever the page changes.
  useEffect(() => setOpen(false), [location.pathname]);
  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setThemeState(next);
  };

  // Unread message count for the badge, checked every minute while the tab is open.
  useEffect(() => {
    if (!user) return setUnread(0);
    const check = () => api('/messages/unread').then((d) => setUnread(d.count || 0)).catch(() => {});
    check();
    const t = setInterval(() => !document.hidden && check(), 60000);
    return () => clearInterval(t);
  }, [user, location.pathname]);

  return (
    <header className="nav">
      <div className="wrap">
        <Link to="/" className="brand" aria-label="PTP Learn home"><Logo /></Link>
        <button type="button" className="menu-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="nav-menu" onClick={() => setOpen(!open)}>
          {unread > 0 && !open && <span className="menu-dot" />}
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
        <div id="nav-menu" className={`nav-menu ${open ? 'open' : ''}`}>
        <nav className="links">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end>
              {label}{to === '/messages' && unread > 0 && <span className="nav-badge">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="right">
          <button type="button" className="theme-btn" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
            {theme === 'dark' ? (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
            )}
          </button>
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
              <Link to="/login" className="ghost" onClick={async (e) => { if (location.pathname !== '/') return; e.preventDefault(); await play('toss'); navigate('/login'); }}>Log in</Link>
              <Link to="/signup" className="solid" onClick={async (e) => { if (location.pathname !== '/') return; e.preventDefault(); await play('toss'); navigate('/signup'); }}>Sign up</Link>
            </>
          )}
        </div>
        </div>
      </div>
    </header>
  );
}
