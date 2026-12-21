// Black panel on the left, form on the right. Used by Log in and Sign up.
export default function AuthLayout({ children }) {
  return (
    <div className="auth">
      <aside className="auth-side">
        <div>
          <h2>Your courses.<br /><span>Your peer tutors.</span></h2>
          <ul>
            <li><b>01</b>Find a student who got an A or B+ in your course.</li>
            <li><b>02</b>Book a session and pay PTP by MoMo.</li>
            <li><b>03</b>Meet, learn, then rate your tutor.</li>
          </ul>
        </div>
        <p className="note">University of Ghana · Computer Science Department</p>
      </aside>
      <div className="auth-main">
        <div className="auth-form">{children}</div>
      </div>
    </div>
  );
}
