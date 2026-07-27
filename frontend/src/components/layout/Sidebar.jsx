import React, { useState, useEffect } from 'react';
import { 
  LayoutGrid, 
  Mic, 
  BarChart2, 
  History, 
  User, 
  Settings, 
  Moon, 
  Sun,
  LogOut,
  Sparkles
} from 'lucide-react';

function EchoScriptLogo() {
  return (
    <div style={{ position: 'relative', width: '44px', height: '44px', flexShrink: 0 }}>
      <div style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#8b5cf6',
        borderRadius: '0.85rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#ffffff',
        boxShadow: '0 8px 20px rgba(139, 92, 246, 0.35)'
      }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
          <line x1="4" y1="12" x2="4" y2="12" />
          <line x1="8" y1="8" x2="8" y2="16" />
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="16" y1="9" x2="16" y2="15" />
          <line x1="20" y1="12" x2="20" y2="12" />
        </svg>
      </div>

      <div style={{
        position: 'absolute',
        top: '-5px',
        right: '-5px',
        width: '20px',
        height: '20px',
        backgroundColor: '#ffffff',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
      }}>
        <Sparkles size={11} style={{ color: '#8b5cf6', fill: '#8b5cf6' }} />
      </div>
    </div>
  );
}

export default function Sidebar({ activeTab, setActiveTab, onLogout }) {
  const [darkMode, setDarkMode] = useState(false);

  // Initialize theme from document or system preferences
  useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark-mode');
    setDarkMode(isDark);
  }, []);

  const toggleTheme = () => {
  // Check current theme status
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

  // 1. Update root DOM elements so CSS instantly applies everywhere
  document.documentElement.setAttribute('data-theme', newTheme);
  document.body.setAttribute('data-theme', newTheme);
  
  if (newTheme === 'light') {
    document.body.classList.add('light-theme');
  } else {
    document.body.classList.remove('light-theme');
  }

  // 2. Remember choice across page refreshes
  localStorage.setItem('theme', newTheme);
};

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'transcribe', label: 'Speech Recognition', icon: Mic },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 },
    { id: 'history', label: 'History', icon: History },
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside style={{
      width: '260px',
      height: '100vh',
      backgroundColor: 'var(--bg-card, #ffffff)',
      borderRight: '1px solid var(--border-color, #f1f5f9)',
      padding: '1.75rem 1.25rem',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <style>{`
        .sidebar-btn {
          display: flex;
          align-items: center;
          gap: 0.85rem;
          width: 100%;
          padding: 0.8rem 1rem;
          border-radius: 0.85rem;
          border: none;
          background: transparent;
          color: var(--text-secondary, #475569);
          font-weight: 600;
          font-size: 0.925rem;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .sidebar-btn:hover {
          background-color: var(--bg-secondary, #f8fafc);
          color: var(--text-primary, #0f172a);
        }

        .sidebar-btn.active {
          background-color: #8b5cf6;
          color: #ffffff;
          box-shadow: 0 6px 18px rgba(139, 92, 246, 0.28);
        }

        .sidebar-btn.active svg {
          color: #ffffff !important;
        }

        .dark-mode-pill {
          background-color: var(--bg-secondary, #f1f5f9);
          border: 1px solid var(--border-color, #e2e8f0);
          border-radius: 0.85rem;
          padding: 0.8rem 1rem;
          width: 100%;
          display: flex;
          align-items: center;
          gap: 0.85rem;
          font-weight: 700;
          font-size: 0.925rem;
          color: var(--text-primary, #0f172a);
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .dark-mode-pill:hover {
          opacity: 0.9;
        }
      `}</style>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.25rem 0.5rem', marginBottom: '2.25rem' }}>
          <EchoScriptLogo />
          <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary, #0f172a)', letterSpacing: '-0.5px' }}>
            EchoScript
          </span>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id || (item.id === 'transcribe' && activeTab === 'speech-recognition');
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (setActiveTab) setActiveTab(item.id);
                }}
                className={`sidebar-btn ${isActive ? 'active' : ''}`}
              >
                <Icon size={19} style={{ color: isActive ? '#ffffff' : 'var(--text-muted, #64748b)' }} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: '1px solid var(--border-color, #f1f5f9)', paddingTop: '1.25rem' }}>
        <button onClick={toggleTheme} className="dark-mode-pill">
          {darkMode ? <Sun size={19} style={{ color: '#f59e0b' }} /> : <Moon size={19} />}
          <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <button onClick={onLogout} className="sidebar-btn" style={{ color: '#ef4444', fontWeight: 700 }}>
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}