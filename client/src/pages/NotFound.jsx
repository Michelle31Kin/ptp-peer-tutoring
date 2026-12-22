import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main><div className="wrap">
      <div className="panel pad notfound">
        <p className="mono note">404</p>
        <h1>This page doesn't exist.</h1>
        <p className="sub">The link may be wrong, or the page may have moved.</p>
        <div style={{ display: 'flex', gap: 8, marginTop: 18, justifyContent: 'center' }}>
          <Link to="/" className="btn">Go home</Link>
          <Link to="/tutors" className="btn line">Find tutors</Link>
        </div>
      </div>
    </div></main>
  );
}
