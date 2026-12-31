import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext.jsx';
import App from './App.jsx';
import { Splash, TransitionLayer } from './components/Transitions.jsx';
import './index.css';
import { applyTheme, currentTheme } from './theme.js';
import { applySeason } from './seasons.js';
import { registerSW } from './push.js';
import SeasonGreeting from './components/Season.jsx';

applyTheme(currentTheme()); // before the first paint, so there's no flash
applySeason(); // Christmas, New Year, Independence Day... (see seasons.js)
registerSW(); // lets phones show PTP notifications (public/sw.js)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <SeasonGreeting />
        <TransitionLayer />
        <Splash />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
