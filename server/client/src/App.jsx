import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import Tutorial from './components/Tutorial.jsx';
import SideNav from './components/SideNav.jsx';
import { useAuth } from './auth/AuthContext.jsx';
import RequireRole from './components/RequireRole.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';

// Each page downloads only when it's opened, so the first visit is quicker.
const Signup = lazy(() => import('./pages/Signup.jsx'));
const FindTutors = lazy(() => import('./pages/FindTutors.jsx'));
const TutorProfile = lazy(() => import('./pages/TutorProfile.jsx'));
const BookSession = lazy(() => import('./pages/BookSession.jsx'));
const PayMomo = lazy(() => import('./pages/PayMomo.jsx'));
const MyBookings = lazy(() => import('./pages/MyBookings.jsx'));
const LearnerDashboard = lazy(() => import('./pages/LearnerDashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));
const AdminTutors = lazy(() => import('./pages/AdminTutors.jsx'));
const AdminPayments = lazy(() => import('./pages/AdminPayments.jsx'));
const TutorDashboard = lazy(() => import('./pages/TutorDashboard.jsx'));
const TutorProfileEdit = lazy(() => import('./pages/TutorProfileEdit.jsx'));
const TutorSessions = lazy(() => import('./pages/TutorSessions.jsx'));
const TutorEarnings = lazy(() => import('./pages/TutorEarnings.jsx'));
const RateSession = lazy(() => import('./pages/RateSession.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Messages = lazy(() => import('./pages/Messages.jsx'));
const SessionRoom = lazy(() => import('./pages/SessionRoom.jsx'));
const AdminPayouts = lazy(() => import('./pages/AdminPayouts.jsx'));
const AdminBookings = lazy(() => import('./pages/AdminBookings.jsx'));
const AdminUsers = lazy(() => import('./pages/AdminUsers.jsx'));
const Complaints = lazy(() => import('./pages/Complaints.jsx'));
const AdminComplaints = lazy(() => import('./pages/AdminComplaints.jsx'));

export default function App() {
  const { user } = useAuth();
  const pages = (
      <Suspense fallback={<main><div className="wrap"><p className="sub">Loading…</p></div></main>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/tutors" element={<FindTutors />} />
        <Route path="/tutors/:id" element={<TutorProfile />} />
        <Route path="/book/:id" element={<RequireRole role="learner"><BookSession /></RequireRole>} />
        <Route path="/pay/:id" element={<RequireRole role="learner"><PayMomo /></RequireRole>} />
        <Route path="/bookings" element={<RequireRole role="learner"><MyBookings /></RequireRole>} />
        <Route path="/rate/:id" element={<RequireRole role="learner"><RateSession /></RequireRole>} />
        <Route path="/dashboard" element={<RequireRole role="learner"><LearnerDashboard /></RequireRole>} />
        <Route path="/tutor" element={<RequireRole role="tutor"><TutorDashboard /></RequireRole>} />
        <Route path="/tutor/profile" element={<RequireRole role="tutor"><TutorProfileEdit /></RequireRole>} />
        <Route path="/tutor/sessions" element={<RequireRole role="tutor"><TutorSessions /></RequireRole>} />
        <Route path="/tutor/earnings" element={<RequireRole role="tutor"><TutorEarnings /></RequireRole>} />
        <Route path="/admin" element={<RequireRole role="admin"><AdminDashboard /></RequireRole>} />
        <Route path="/admin/tutors" element={<RequireRole role="admin"><AdminTutors /></RequireRole>} />
        <Route path="/admin/payments" element={<RequireRole role="admin"><AdminPayments /></RequireRole>} />
        <Route path="/settings" element={<RequireRole><Settings /></RequireRole>} />
        <Route path="/messages" element={<RequireRole><Messages /></RequireRole>} />
        <Route path="/room/:id" element={<RequireRole><SessionRoom /></RequireRole>} />
        <Route path="/admin/payouts" element={<RequireRole role="admin"><AdminPayouts /></RequireRole>} />
        <Route path="/admin/bookings" element={<RequireRole role="admin"><AdminBookings /></RequireRole>} />
        <Route path="/admin/users" element={<RequireRole role="admin"><AdminUsers /></RequireRole>} />
        <Route path="/complaints" element={<RequireRole><Complaints /></RequireRole>} />
        <Route path="/admin/complaints" element={<RequireRole role="admin"><AdminComplaints /></RequireRole>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
  );

  // Logged in: side menu + page. Logged out: the black top bar.
  if (user) {
    return (
      <div className="shell">
        <SideNav />
        <div className="page">
          <Tutorial />
          {pages}
        </div>
      </div>
    );
  }
  return (
    <>
      <NavBar />
      {pages}
    </>
  );
}
