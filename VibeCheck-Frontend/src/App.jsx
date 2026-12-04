import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import Home from './components/Home';
import Dashboard from './components/Dashboard';

const Profile = lazy(() => import('./components/Profile'));
const Messages = lazy(() => import('./components/Messages'));

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const RouteLoader = () => (
  <div
    style={{
      minHeight: '100vh',
      background: '#040408',
      color: '#ff85a2',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      fontSize: '13px',
      fontWeight: '900',
      letterSpacing: '2.5px'
    }}
  >
    LOADING VIBE PORTAL...
  </div>
);

const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'radial-gradient(circle at 50% 35%, rgba(255, 46, 147, 0.16), #040408 65%)',
        color: '#fafafa',
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        style={{
          maxWidth: '420px',
          width: '100%',
          textAlign: 'center',
          background: 'rgba(10, 10, 18, 0.78)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '26px',
          padding: '32px 24px',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.7)'
        }}
      >
        <div
          style={{
            fontSize: '42px',
            fontWeight: '900',
            background: 'linear-gradient(45deg, #ff2e93, #f09433)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px'
          }}
        >
          404
        </div>
        <h2 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: '800' }}>
          Lost in the Cyber Void 🌌
        </h2>
        <p style={{ margin: '0 0 22px 0', fontSize: '13px', color: '#a1a1aa', lineHeight: '1.5' }}>
          Ye route exist nahi karta ya link purana ho chuka hai.
        </p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate('/dashboard')}
            style={{
              padding: '11px 20px',
              borderRadius: '999px',
              border: 'none',
              background: 'linear-gradient(45deg, #f09433, #bc1888)',
              color: '#fff',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer'
            }}
          >
            Go to Portal Hub
          </button>
          <button
            onClick={() => navigate('/')}
            style={{
              padding: '11px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              background: 'rgba(255, 255, 255, 0.06)',
              color: '#fff',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer'
            }}
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
};

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <Router>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/messages/:targetUsername" element={<Messages />} />
            <Route path="/profile/:username" element={<Profile />} />
            <Route path="/:username" element={<Profile />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </Router>
    </GoogleOAuthProvider>
  );
}

export default App;