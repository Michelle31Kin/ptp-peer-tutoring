import { Route, Routes } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import RequireRole from './components/RequireRole.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import FindTutors from './pages/FindTutors.jsx';
import TutorProfile from './pages/TutorProfile.jsx';
import BookSession from './pages/BookSession.jsx';
import PayMomo from './pages/PayMomo.jsx';
import MyBookings from './pages/MyBookings.jsx';
import LearnerDashboard from './pages/LearnerDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminTutors from './pages/AdminTutors.jsx';
import AdminPayments from './pages/AdminPayments.jsx';
import TutorDashboard from './pages/TutorDashboard.jsx';
import TutorProfileEdit from './pages/TutorProfileEdit.jsx';
import TutorSessions from './pages/TutorSessions.jsx';
import TutorEarnings from './pages/TutorEarnings.jsx';
import RateSession from './pages/RateSession.jsx';
import Settings from './pages/Settings.jsx';
import Home from './pages/Home.jsx';
import NotFound from './pages/NotFound.jsx';

export default function App() {
  return (
    <>
      <NavBar />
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
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
