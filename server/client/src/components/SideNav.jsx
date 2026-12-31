import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import Logo from './Logo.jsx';
import { currentTheme, setTheme } from '../theme.js';
import { play } from './Transitions.jsx';
import PaidAlert from './PaidAlert.jsx';

// Side menu for logged-in people (Notion / YouTube style). On phones it becomes a top bar + menu.
const ICONS = {
  home: <path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  money: <><path d="M17.5 7.5a6.5 6.5 0 1 0 0 9" /><path d="M12 3.5v17" /></>, // cedi sign
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  check: <path d="M4 12l5 5L20 6" />,
  card: <><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /></>,
  people: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .7 3.2 2.3 3.5 5" /></>,
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  send: <path d="M4 12 20 4l-4 16-4-7z" />,
  flag: <path d="M5 21V4h11l-1.5 4L16 12H5" />,
};
const LINKS = {
  learner: [['/dashboard', 'Home', 'home'], ['/tutors', 'Find tutors', 'search'], ['/bookings', 'Bookings', 'calendar'], ['/messages', 'Messages', 'chat'], ['/complaints', 'Complaints', 'flag']],
  tutor: [['/tutor', 'Home', 'home'], ['/tutor/sessions', 'Sessions', 'calendar'], ['/tutor/earnings', 'Earnings', 'money'], ['/messages', 'Messages', 'chat'], ['/tutor/profile', 'Profile', 'user'], ['/complaints', 'Complaints', 'flag']],
  admin: [['/admin', 'Overview', 'home'], ['/admin/tutors', 'Approve tutors', 'check'], ['/admin/payments', 'Payments', 'card'], ['/admin/bookings', 'Bookings', 'list'], ['/admin/users', 'Users', 'people'], ['/admin/payouts', 'Payouts', 'send'], ['/admin/complaints', 'Complaints', 'flag'], ['/messages', 'Messages', 'chat']],
};
const Icon = ({ name }) => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>
);

export default function SideNav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [theme, setThemeState] = useState(currentTheme());
  // Desktop: the menu can shrink to icons only. Remembered on this device.
  const [collapsed, setCollapsed] = useState(() => { try { return localStorage.getItem('ptp_side') === 'mini'; } catch { return false; } });
  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { localStorage.setItem('ptp_side', next ? 'mini' : 'full'); } catch { /* ignore */ }
  };
  const links = LINKS[user?.role] || [];

  useEffect(() => setOpen(false), [location.pathname]);
  // Phone menu: Escape closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  // Unread messages, checked every minute while the tab is open.
  useEffect(() => {
    const check = () => api('/messages/unread').then((d) => setUnread(d.count || 0)).catch(() => {});
    check();
    const t = setInterval(() => !document.hidden && check(), 60000);
    return () => clearInterval(t);
  }, [location.pathname]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setThemeState(next);
  };

  return (
    <>
      <PaidAlert user={user} />
      <div className="mobile-bar">
        <Link to="/" aria-label="PTP Learn home"><Logo /></Link>
        <button type="button" className="menu-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="side-menu" onClick={() => setOpen(!open)}>
          {unread > 0 && !open && <span className="menu-dot" />}
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

 {open && <div className="side-backdrop" onClick={() => setOpen(false)} aria-hidden="true" />}
      <aside id="side-menu" className={`side ${open ? 'open' : ''} ${collapsed ? 'mini' : ''}`}>
        <div className="side-top">
          <button type="button" className="side-btn icon collapse-btn" onClick={toggleCollapsed} aria-label={collapsed ? 'Open the menu' : 'Close the menu'} aria-expanded={!collapsed} title={collapsed ? 'Open the menu' : 'Close the menu'}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <Link to="/" className="brand" aria-label="PTP Learn home"><Logo /></Link>
        </div>
        <nav aria-label="Main" style={{ display: 'grid', gap: 2 }}>
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end title={collapsed ? label : undefined} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <Icon name={icon} /><span className="side-label">{label}</span>
              {to === '/messages' && unread > 0 && <span className="nav-badge">{unread}</span>}
            </NavLink>
          ))}
          <hr />
          <NavLink to="/settings" title={collapsed ? 'Settings' : undefined} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2" /></svg>
            <span className="side-label">Settings</span>
          </NavLink>
        </nav>

        <div className="side-foot">
          <div className="side-user" title={collapsed ? user?.name : undefined}><Avatar user={user} size={30} /><span className="side-label">{user?.name}</span></div>
          <div className="side-actions">
            <button type="button" className="side-btn icon" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
              {theme === 'dark'
                ? <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
                : <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>}
            </button>
            <button type="button" className="side-btn logout" onClick={async () => { await play('wipe'); logout(); navigate('/'); }} aria-label="Log out" title={collapsed ? 'Log out' : undefined}>
              <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" /></svg>
              <span className="side-label">Log out</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
