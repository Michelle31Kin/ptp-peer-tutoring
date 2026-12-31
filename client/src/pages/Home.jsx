import { Link, Navigate, useNavigate } from 'react-router-dom';
import { play } from '../components/Transitions.jsx';
import { homeFor, useAuth } from '../auth/AuthContext.jsx';

export default function Home() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  // Cap toss on the way to sign up / log in.
  const go = (to) => async (e) => { e.preventDefault(); await play('toss'); navigate(to); };
  // Logged-in people go straight to their own dashboard.
  if (loading) return null;
  if (user) return <Navigate to={homeFor(user)} replace />;

  return (
    <>
      {/* Photo goes in client/public/hero.jpg */}
      <section className="hero-photo">
        <div className="wrap">
          <h1>Learn it from someone<br />who just passed it.</h1>
          <p>Book a student tutor who got an A or B+ in your course. Pay by MoMo. Meet on campus or online.</p>
          <div className="hero-actions">
            <Link to="/signup" className="btn" onClick={go('/signup')}>Get started</Link>
            <Link to="/login" className="btn ghost-light" onClick={go('/login')}>Log in</Link>
          </div>
          <p className="hero-foot">University of Ghana · Computer Science Department</p>
        </div>
      </section>

      <main><div className="wrap">
        <section className="how">
          <div><b>01</b><h3>Find a tutor</h3><p className="sub">Search by course code. See grades, price and reviews.</p></div>
          <div><b>02</b><h3>Book and pay</h3><p className="sub">Pick a time, send the amount to PTP by MoMo, enter the transaction ID.</p></div>
          <div><b>03</b><h3>Learn and rate</h3><p className="sub">Meet your tutor, then rate the session to help other students.</p></div>
        </section>

        <div className="cta panel pad">
          <div><h2>Got an A or B+? Tutor others.</h2><p className="sub">Set your own price per session. PTP handles payments and pays you on MoMo.</p></div>
          <Link to="/signup" className="btn" onClick={go('/signup')}>Become a tutor</Link>
        </div>
      </div></main>
    </>
  );
}
