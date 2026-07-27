import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Briefcase, 
  Globe, 
  Save, 
  CheckCircle, 
  Camera, 
  ShieldCheck, 
  Clock, 
  Sliders, 
  Loader2,
  ChevronDown
} from 'lucide-react';

// Optional import check: wrapped safely in case services/api.js is missing
let api = {};
try {
  const apiModule = await import('../services/api');
  api = apiModule.api || apiModule.default || {};
} catch (e) {
  console.warn("API module loading deferred or not found:", e);
}

export default function Profile({ user, setCurrentUser }) {
  // 1. Properly declare all missing state variables to prevent render crashes
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 2. Safe initializers from user prop or local storage fallback
  const getInitialUser = () => {
    try {
      const stored = JSON.parse(localStorage.getItem('user'));
      if (stored) {
        return {
          name: stored.full_name || stored.name || user?.name || user?.full_name || 'Pujitha',
          email: stored.email || user?.email || ''
        };
      }
    } catch (e) {}
    return {
      name: user?.name || user?.full_name || 'Pujitha',
      email: user?.email || ''
    };
  };

  const initial = getInitialUser();
  const [fullName, setFullName] = useState(initial.name);
  const [email, setEmail] = useState(initial.email);
  const [role, setRole] = useState(user?.role || 'Audio Engineer');
  const [defaultLanguage, setDefaultLanguage] = useState(user?.default_language || 'auto');
  const [autoSave, setAutoSave] = useState(user?.auto_save ?? true);

  // 3. Keep state in sync whenever user prop changes
  // 1. Sync immediately whenever the session 'user' prop updates
useEffect(() => {
  if (user) {
    const activeName = user.name || user.full_name || user.username;
    if (activeName) setFullName(activeName);
    if (user.email) setEmail(user.email);
    if (user.role) setRole(user.role);
  }
}, [user]);

// 2. Fetch backend preferences WITHOUT touching name/email if user is already logged in
useEffect(() => {
  async function loadProfile() {
    try {
      const data = await api?.getProfile?.();
      if (data) {
        // ONLY update name/email from backend if current state is empty
        setFullName((prev) => prev || data.full_name || data.name);
        setEmail((prev) => prev || data.email);
        
        // Update auxiliary preferences from backend
        if (data.role) setRole(data.role);
        if (data.default_language) setDefaultLanguage(data.default_language);
        if (typeof data.auto_save === 'boolean') setAutoSave(data.auto_save);
      }
    } catch (err) {
      console.warn('Backend profile endpoint unreachable; using local session:', err);
    }
  }
  loadProfile();
}, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');

    const payload = {
      full_name: fullName,
      email: email,
      role: role,
      default_language: defaultLanguage,
      auto_save: autoSave,
    };

    try {
      // 1. Send update to FastAPI backend if API endpoint exists
      if (api?.updateProfile) {
        await api.updateProfile(payload);
      }
      
      // 2. Update global React state in App.jsx
      if (setCurrentUser) {
        setCurrentUser({
          ...user,
          name: fullName,
          full_name: fullName,
          email: email,
          role: role,
        });
      }

      // 3. Persist updated details into localStorage
      const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
      localStorage.setItem('user', JSON.stringify({
        ...storedUser,
        name: fullName,
        full_name: fullName,
        email: email,
        role: role
      }));

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setErrorMsg('Failed to update profile settings.');
    } finally {
      setSaving(false);
    }
  };

  // Helper for Avatar Initials
  const getInitials = (nameStr) => {
    if (!nameStr) return 'PU';
    const parts = nameStr.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return nameStr.substring(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '350px' }}>
        <Loader2 size={32} className="animate-spin" style={{ color: 'var(--accent-purple, #8b5cf6)' }} />
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '1rem', color: 'var(--text-primary)' }}>
      <style>{`
        .profile-card {
          transition: transform 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease, background-color 0.28s ease;
          animation: profile-fade-in 0.45s ease;
          box-shadow: 0 8px 20px rgba(139, 92, 246, 0.08), 0 1px 3px rgba(0, 0, 0, 0.05);
        }
        .profile-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.22), 0 16px 36px rgba(139, 92, 246, 0.20);
        }
        .profile-save-button {
          transition: transform 0.18s ease, box-shadow 0.18s ease;
        }
        .profile-save-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 22px rgba(139, 92, 246, 0.35);
        }
        .profile-save-button:active {
          transform: translateY(0);
        }
        .toggle-switch {
          width: 44px;
          height: 24px;
          border-radius: 12px;
          background-color: var(--border-color, #cbd5e1);
          position: relative;
          cursor: pointer;
          transition: background-color 0.2s ease;
        }
        .toggle-switch.active {
          background-color: var(--accent-purple, #8b5cf6);
        }
        .toggle-knob {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background-color: #ffffff;
          position: absolute;
          top: 3px;
          left: 3px;
          transition: transform 0.2s ease;
        }
        .toggle-switch.active .toggle-knob {
          transform: translateX(20px);
        }
        @keyframes profile-fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '2.1rem', fontWeight: 800, margin: '0 0 0.4rem 0' }}>Profile & Account</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
          Manage your personal details, workspace preferences, and application defaults.
        </p>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        
        {/* User Identity Header Card */}
        <div className="profile-card" style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '1.25rem',
          padding: '1.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1.5rem',
          flexWrap: 'wrap'
        }}>
          <div style={{ position: 'relative' }}>
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-purple, #8b5cf6)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.6rem',
              fontWeight: 800,
              boxShadow: '0 4px 14px rgba(139, 92, 246, 0.3)'
            }}>
              {getInitials(fullName)}
            </div>
            <button
              type="button"
              title="Change Photo"
              style={{
                position: 'absolute',
                bottom: '-2px',
                right: '-2px',
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
              }}
            >
              <Camera size={13} />
            </button>
          </div>

          <div style={{ flex: 1, minWidth: '200px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.2rem 0' }}>{fullName}</h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', margin: '0 0 0.6rem 0' }}>{email}</p>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                backgroundColor: 'rgba(139, 92, 246, 0.1)',
                color: 'var(--accent-purple, #8b5cf6)',
                padding: '0.2rem 0.6rem',
                borderRadius: '0.4rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}>
                <ShieldCheck size={12} /> Pro Member
              </span>
              <span style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-secondary)',
                padding: '0.2rem 0.6rem',
                borderRadius: '0.4rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}>
                <Clock size={12} /> Active Plan
              </span>
            </div>
          </div>
        </div>

        {/* Personal Details Card */}
        <div className="profile-card" style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '1.25rem',
          padding: '1.75rem'
        }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 1.25rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={18} style={{ color: 'var(--accent-purple, #8b5cf6)' }} /> Personal Information
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>
            {/* Full Name */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Full Name
              </label>
              <div style={{ position: 'relative' }}>
                <User size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.65rem 1rem 0.65rem 2.6rem',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '0.6rem',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Email Address
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '0.65rem 1rem 0.65rem 2.6rem',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '0.6rem',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            {/* Role / Job Title */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Job Title / Role
              </label>
              <div style={{ position: 'relative' }}>
                <Briefcase size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 1rem 0.65rem 2.6rem',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '0.6rem',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    outline: 'none',
                    boxSizing: 'border-box'
                  }}
                />
              </div>
            </div>

            {/* Default Language Selection */}
            <div>
              <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
                Default Transcription Language
              </label>
              <div style={{ position: 'relative' }}>
                <Globe 
                  size={18} 
                  style={{ 
                    position: 'absolute', 
                    left: '0.85rem', 
                    top: '50%', 
                    transform: 'translateY(-50%)', 
                    color: 'var(--text-secondary)',
                    pointerEvents: 'none',
                    zIndex: 1
                  }} 
                />
                <select
                  value={defaultLanguage}
                  onChange={(e) => setDefaultLanguage(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem 2.2rem 0.65rem 2.8rem',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '0.6rem',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    outline: 'none',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                    WebkitAppearance: 'none',
                    MozAppearance: 'none',
                    appearance: 'none',
                  }}
                >
                  <option value="auto">Auto Detect</option>
                  <option value="de">German</option>
                  <option value="en">English</option>
                  <option value="fr">French</option>
                  <option value="es">Spanish</option>
                </select>
                <ChevronDown 
                  size={16} 
                  style={{ 
                    position: 'absolute', 
                    right: '0.85rem', 
                    top: '50%', 
                    transform: 'translateY(-50%)', 
                    color: 'var(--text-secondary)',
                    pointerEvents: 'none'
                  }} 
                />
              </div>
            </div>
          </div>
        </div>

        {/* Application Preferences Card */}
        <div className="profile-card" style={{
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '1.25rem',
          padding: '1.75rem'
        }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 1.25rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sliders size={18} style={{ color: 'var(--accent-purple, #8b5cf6)' }} /> Preferences & Behavior
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Auto Save Toggle */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
              <div>
                <p style={{ fontWeight: 600, fontSize: '0.9rem', margin: '0 0 0.15rem 0' }}>Auto-Save Transcriptions</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>Automatically record finished transcripts to SQLite database history.</p>
              </div>
              <div className={`toggle-switch ${autoSave ? 'active' : ''}`} onClick={() => setAutoSave(!autoSave)}>
                <div className="toggle-knob" />
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {errorMsg && (
          <p style={{ color: '#ef4444', fontSize: '0.85rem', fontWeight: 600, margin: 0 }}>{errorMsg}</p>
        )}

        {/* Save Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className="profile-save-button"
            type="submit"
            disabled={saving}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: 'var(--accent-purple, #8b5cf6)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '0.75rem',
              padding: '0.8rem 2rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(139, 92, 246, 0.3)'
            }}
          >
            {saving ? (
              <Loader2 size={18} className="animate-spin" />
            ) : saved ? (
              <CheckCircle size={18} style={{ color: '#22c55e' }} />
            ) : (
              <Save size={18} />
            )}
            {saving ? 'Saving...' : saved ? 'Saved Successfully!' : 'Save Profile Changes'}
          </button>
        </div>

      </form>
    </div>
  );
}