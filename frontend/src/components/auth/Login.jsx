import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, LogIn, KeyRound, ArrowLeft, CheckCircle2, X } from 'lucide-react';
import Logo from '../common/Logo';
import { API_BASE_URL } from '../../services/api';

export default function Login({ onSwitchToSignup, onLoginSuccess }) {
  const [formData, setFormData] = useState({ email: '', password: '', rememberMe: false });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');

    try {
      // Normalize email and grab password from formData
      const cleanEmail = formData.email.trim().toLowerCase();
      const cleanPassword = formData.password;

      const response = await fetch(`${API_BASE_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: cleanEmail, 
          password: cleanPassword 
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.detail || 'Incorrect email or password');
        setIsLoading(false);
        return;
      }

      // 1. Save JWT token to localStorage
      if (data.access_token) {
        localStorage.setItem('token', data.access_token);
      }
      
      // 2. Format and save user object
      const userObj = {
        name: data.user?.full_name || data.full_name || cleanEmail.split('@')[0],
        email: data.user?.email || cleanEmail,
        role: data.user?.role || 'User'
      };
      
      localStorage.setItem('user', JSON.stringify(userObj));

      // 3. Trigger App.jsx login success
      if (onLoginSuccess) {
        onLoginSuccess(userObj);
      }
    } catch (err) {
      console.error('Login error:', err);
      setErrorMessage('Cannot connect to backend server. Is FastAPI running?');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    setResetLoading(true);

    // Simulate API request to send reset email
    setTimeout(() => {
      setResetLoading(false);
      setResetSent(true);
    }, 1200);
  };

  const closeResetModal = () => {
    setShowForgotModal(false);
    setResetSent(false);
    setResetEmail('');
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      backgroundColor: 'var(--bg-primary)', padding: '1.5rem', color: 'var(--text-primary)',
      position: 'relative'
    }}>
      <div style={{
        width: '100%', maxWidth: '420px', backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border)', borderRadius: '1.25rem', padding: '2.5rem 2rem',
        boxShadow: 'var(--shadow)'
      }}>
        {/* Brand Header */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '2rem' }}>
          <Logo size="large" showText={true} />
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.75rem 0 0 0' }}>
            Sign in to access your EchoScript workspace
          </p>
        </div>

        {/* Error Message Banner */}
        {errorMessage && (
          <div style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: '#ef4444',
            padding: '0.75rem 1rem',
            borderRadius: '0.6rem',
            fontSize: '0.85rem',
            marginBottom: '1.25rem',
            textAlign: 'center'
          }}>
            {errorMessage}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Email */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight: 500 }}>
              Email Address
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type="email"
                required
                placeholder="alex.dev@echoscript.ai"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                style={{
                  width: '100%', padding: '0.65rem 1rem 0.65rem 2.6rem',
                  backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)',
                  borderRadius: '0.6rem', color: 'var(--text-primary)', fontSize: '0.875rem', outline: 'none'
                }}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight :500 }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                style={{
                  width: '100%', padding: '0.65rem 2.6rem 0.65rem 2.6rem',
                  backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)',
                  borderRadius: '0.6rem', color: 'var(--text-primary)', fontSize: '0.875rem', outline: 'none'
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Utilities */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formData.rememberMe}
                onChange={(e) => setFormData({ ...formData, rememberMe: e.target.checked })}
                style={{ accentColor: 'var(--primary)', cursor: 'pointer' }}
              />
              <span>Remember me</span>
            </label>
            <button 
              type="button" 
              onClick={() => { setResetEmail(formData.email); setShowForgotModal(true); }}
              style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontWeight: 500, cursor: 'pointer', padding: 0 }}
            >
              Forgot password?
            </button>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
              width: '100%', padding: '0.75rem', backgroundColor: 'var(--primary)', color: '#ffffff',
              border: 'none', borderRadius: '0.6rem', fontWeight: 600, fontSize: '0.9rem',
              cursor: isLoading ? 'not-allowed' : 'pointer', marginTop: '0.5rem',
              boxShadow: '0 4px 14px rgba(124, 58, 237, 0.35)', opacity: isLoading ? 0.7 : 1
            }}
          >
            {isLoading ? <span>Signing in...</span> : (
              <>
                <span>Sign In</span>
                <LogIn size={18} />
              </>
            )}
          </button>
        </form>

        {/* Footer Link */}
        <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.85rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)', paddingTop: '1.25rem' }}>
          <span>Don't have an account? </span>
          <button
            onClick={onSwitchToSignup}
            style={{ background: 'transparent', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', padding: 0 }}
          >
            Create one
          </button>
        </div>
      </div>

      {/* ================= FORGOT PASSWORD MODAL ================= */}
      {showForgotModal && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '1.5rem', zIndex: 1000
        }}>
          <div style={{
            width: '100%', maxWidth: '400px', backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border)', borderRadius: '1.25rem', padding: '2rem',
            boxShadow: 'var(--shadow)', position: 'relative'
          }}>
            {/* Close Icon Button */}
            <button
              onClick={closeResetModal}
              style={{
                position: 'absolute', right: '1.25rem', top: '1.25rem',
                background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>

            {!resetSent ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                  <div style={{
                    width: '48px', height: '48px', borderRadius: '12px',
                    backgroundColor: 'rgba(124, 58, 237, 0.1)', color: 'var(--primary)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto'
                  }}>
                    <KeyRound size={24} />
                  </div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.25rem 0' }}>Reset Password</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
                    Enter your email and we'll send you a link to reset your password.
                  </p>
                </div>

                <form onSubmit={handleResetSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.4rem', fontWeight: 500 }}>
                      Account Email
                    </label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="email"
                        required
                        placeholder="alex.dev@echoscript.ai"
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        style={{
                          width: '100%', padding: '0.65rem 1rem 0.65rem 2.6rem',
                          backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border)',
                          borderRadius: '0.6rem', color: 'var(--text-primary)', fontSize: '0.875rem', outline: 'none'
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={resetLoading}
                    style={{
                      width: '100%', padding: '0.7rem', backgroundColor: 'var(--primary)', color: '#ffffff',
                      border: 'none', borderRadius: '0.6rem', fontWeight: 600, fontSize: '0.875rem',
                      cursor: resetLoading ? 'not-allowed' : 'pointer', marginTop: '0.5rem',
                      boxShadow: '0 4px 14px rgba(124, 58, 237, 0.35)', opacity: resetLoading ? 0.7 : 1
                    }}
                  >
                    {resetLoading ? 'Sending Link...' : 'Send Reset Link'}
                  </button>
                </form>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '0.5rem 0' }}>
                <div style={{
                  width: '52px', height: '52px', borderRadius: '50%',
                  backgroundColor: 'rgba(34, 197, 94, 0.1)', color: '#22c55e',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto'
                }}>
                  <CheckCircle2 size={28} />
                </div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.5rem 0' }}>Check Your Email</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.5, margin: '0 0 1.5rem 0' }}>
                  We sent a recovery link to <strong style={{ color: 'var(--text-primary)' }}>{resetEmail}</strong>. Please check your inbox or spam folder.
                </p>
                <button
                  onClick={closeResetModal}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                    background: 'transparent', border: '1px solid var(--border)', color: 'var(--text-primary)',
                    padding: '0.6rem 1.2rem', borderRadius: '0.6rem', fontSize: '0.85rem', fontWeight: 500,
                    cursor: 'pointer'
                  }}
                >
                  <ArrowLeft size={16} />
                  <span>Back to Sign In</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}