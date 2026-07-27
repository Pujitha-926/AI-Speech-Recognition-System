import { useState, useEffect } from "react";
import { BrowserRouter } from 'react-router-dom';
import Layout from "./components/layout/Layout";
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import ResetPassword from './components/auth/ResetPassword';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Dashboard from "./pages/Dashboard";
import SpeechRecognition from "./pages/SpeechRecognition";
import Analytics from "./pages/Analytics";
import History from "./pages/History";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";
import './styles/theme.css';
import Toast from './components/common/Toast';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authView, setAuthView] = useState('login');
  const [resetToken, setResetToken] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  // Active User State
  const [currentUser, setCurrentUser] = useState({
    name: '',
    email: ''
  });

  // 1. Restore theme preference on mount & check URL for reset token
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    document.body.setAttribute('data-theme', savedTheme);
    if (savedTheme === 'light') {
      document.body.classList.add('light-theme');
    }

    // Check URL parameters for password reset token
    const urlParams = new URLSearchParams(window.location.search);
    const tokenFromUrl = urlParams.get('token');
    if (tokenFromUrl) {
      setResetToken(tokenFromUrl);
      setAuthView('reset-password');
    }
  }, []);

  // 2. Restore user session from localStorage on app load / refresh
  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setCurrentUser({
          name: parsedUser.full_name || parsedUser.name || 'User',
          email: parsedUser.email || ''
        });
        setIsAuthenticated(true);
      } catch (err) {
        console.error("Error restoring auth session:", err);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    setIsLoadingSession(false);
  }, []);

  // 3. Handle Login & Signup Success
  const handleLoginSuccess = (data) => {
    const rawUser = data?.user || data;
    const formattedUser = {
      name: rawUser?.full_name || rawUser?.name || 'User',
      email: rawUser?.email || ''
    };

    if (data?.access_token) {
      localStorage.setItem('token', data.access_token);
    }
    
    localStorage.setItem('user', JSON.stringify(formattedUser));
    
    setCurrentUser(formattedUser);
    setIsAuthenticated(true);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setAuthView('login');
  };

  const handleResetComplete = () => {
    // Clear URL reset token parameter without page refresh
    window.history.replaceState({}, document.title, window.location.pathname);
    setResetToken(null);
    setAuthView('login');
    showToast('Password reset successfully. Please log in.', 'success');
  };

  // Prevent flash of login screen while checking session
  if (isLoadingSession) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-primary)'
      }}>
        Loading EchoScript workspace...
      </div>
    );
  }

  // --- Authentication Views ---
  if (!isAuthenticated) {
    if (authView === 'reset-password' && resetToken) {
      return (
        <ResetPassword 
          token={resetToken} 
          onComplete={handleResetComplete} 
        />
      );
    }

    if (authView === 'signup') {
      return (
        <Signup 
          onSwitchToLogin={() => setAuthView('login')} 
          onSignupSuccess={handleLoginSuccess} 
        />
      );
    }

    return (
      <Login 
        onSwitchToSignup={() => setAuthView('signup')} 
        onLoginSuccess={handleLoginSuccess} 
      />
    );
  }

  // --- Authenticated App Layout ---
  return (
    <BrowserRouter>
      <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: 'var(--bg-primary)' }}>
        <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={handleLogout} />
        
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <Header 
            user={currentUser} 
            onTabChange={setActiveTab} 
            onLogout={handleLogout} 
          />
        
          <main style={{ flex: 1, padding: '2rem', overflowY: 'auto' }}>
            {activeTab === 'dashboard' && <Dashboard setActiveTab={setActiveTab} user={currentUser}/>}
            {(activeTab === 'transcribe' || activeTab === 'speech-recognition') && (
              <SpeechRecognition user={currentUser} />
            )}
            {activeTab === 'analytics' && <Analytics />}
            {activeTab === 'history' && <History />}
            {activeTab === 'profile' && <Profile user={currentUser} setCurrentUser={setCurrentUser} />}
            {activeTab === 'settings' && <Settings user={currentUser} setCurrentUser={setCurrentUser} />}
          </main>
        </div>
      </div>

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </BrowserRouter>
  );
}