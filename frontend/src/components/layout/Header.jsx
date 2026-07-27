import React, { useState, useEffect, useRef } from 'react';
import { Bell, User, LogOut, Settings as SettingsIcon, Check, X } from 'lucide-react';

export default function Header({ user, onTabChange, onLogout }) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationsRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const audioContextRef = useRef(null);

  const unlockAudioContext = async () => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }
    } catch (err) {
      console.warn('Audio context could not be unlocked:', err);
    }
  };

  const playNotificationSound = async () => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      const oscillator = audioContextRef.current.createOscillator();
      const gainNode = audioContextRef.current.createGain();

      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(520, audioContextRef.current.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(440, audioContextRef.current.currentTime + 0.2);

      gainNode.gain.setValueAtTime(0.0001, audioContextRef.current.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.012, audioContextRef.current.currentTime + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContextRef.current.currentTime + 0.24);

      oscillator.connect(gainNode);
      gainNode.connect(audioContextRef.current.destination);

      oscillator.start();
      oscillator.stop(audioContextRef.current.currentTime + 0.24);
    } catch (err) {
      console.warn('Notification sound could not be played:', err);
    }
  };

  const getTranscriptionNotification = (parsed) => ({
    id: parsed?.timestamp || `${parsed?.filename || 'audio'}-${parsed?.time || Date.now()}`,
    title: 'Latest Transcription Ready',
    desc: `${parsed?.filename || 'Audio file'} was processed successfully at ${parsed?.time || 'recently'}.`,
    time: parsed?.time || 'Recently',
    unread: true,
  });

  const refreshNotifications = () => {
    const items = [];
    const lastTranscription = localStorage.getItem('lastTranscription');
    const speechMode = localStorage.getItem('speechRecognitionMode');

    if (lastTranscription) {
      try {
        const parsed = JSON.parse(lastTranscription);
        items.push(getTranscriptionNotification(parsed));
      } catch (err) {
        console.error('Failed to parse lastTranscription:', err);
      }
    }

    if (speechMode === 'record') {
      items.push({
        id: 2,
        title: 'Live Recording Mode',
        desc: 'The Speech Recognition page is ready to capture live audio from your microphone.',
        time: 'Ready',
        unread: false,
      });
    }

    if (items.length === 0) {
      items.push({
        id: 1,
        title: 'Workspace Ready',
        desc: user?.name
          ? `${user.name}, you can upload audio or start live recording from the Speech Recognition page.`
          : 'You can upload audio or start live recording from the Speech Recognition page.',
        time: 'Just now',
        unread: false,
      });
    }

    setNotifications(items);
  };

  // Helper function to extract initials from name dynamically
  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const unreadCount = notifications.filter((n) => n.unread).length;
  const hasUnreadNotifications = unreadCount > 0;

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  };

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  useEffect(() => {
    refreshNotifications();

    const unlockOnInteraction = () => {
      unlockAudioContext();
    };

    const handleStorageUpdate = () => refreshNotifications();
    const handleTranscriptionComplete = (event) => {
      const activity = event?.detail || JSON.parse(localStorage.getItem('lastTranscription') || 'null');
      if (!activity) return;

      playNotificationSound();
      setNotifications((prev) => {
        const next = getTranscriptionNotification(activity);
        const alreadyExists = prev.some((n) => n.id === next.id);
        if (alreadyExists) return prev;
        return [next, ...prev];
      });
    };
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    window.addEventListener('pointerdown', unlockOnInteraction, { once: true });
    window.addEventListener('storage', handleStorageUpdate);
    window.addEventListener('transcription-complete', handleTranscriptionComplete);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('pointerdown', unlockOnInteraction);
      window.removeEventListener('storage', handleStorageUpdate);
      window.removeEventListener('transcription-complete', handleTranscriptionComplete);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [user?.name]);

  return (
    <>
      <style>{`
        @keyframes bellPulse {
          0% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.36);
          }
          60% {
            transform: scale(1.05);
            box-shadow: 0 0 0 10px rgba(124, 58, 237, 0);
          }
          100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(124, 58, 237, 0);
          }
        }

        @keyframes unreadDotPulse {
          0% { transform: scale(1); }
          40% { transform: scale(1.18); }
          100% { transform: scale(1); }
        }
      `}</style>
    <header style={{
      height: '70px',
      borderBottom: '1px solid var(--border-color)',
      backgroundColor: 'var(--bg-card)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 2rem',
      position: 'relative',
      zIndex: 50
    }}>
      {/* Title / Breadcrumb */}
      <div>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>
          Workspace
        </h2>
      </div>

      {/* Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', position: 'relative' }}>
        
        {/* ================= NOTIFICATIONS BUTTON ================= */}
        <div ref={notificationsRef} style={{ position: 'relative' }}>
          <button
            onClick={() => {
              refreshNotifications();
              setShowNotifications((prev) => !prev);
              setShowProfileMenu(false);
            }}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-primary)',
              position: 'relative',
              transition: 'transform 0.18s ease, box-shadow 0.18s ease',
              boxShadow: showNotifications ? '0 8px 20px rgba(124, 58, 237, 0.22)' : 'none',
              animation: hasUnreadNotifications ? 'bellPulse 1.8s infinite' : 'none',
            }}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                backgroundColor: '#ef4444',
                color: '#fff',
                fontSize: '0.65rem',
                fontWeight: 700,
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: hasUnreadNotifications ? 'unreadDotPulse 1.2s infinite' : 'none'
              }}>
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: '50px',
              width: '320px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '0.85rem',
              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
              padding: '1rem',
              zIndex: 100
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border-color)' }}>
                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Notifications</span>
                {unreadCount > 0 && (
                  <button onClick={markAllAsRead} style={{ background: 'none', border: 'none', color: '#7c3aed', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>
                    Mark all read
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', maxHeight: '280px', overflowY: 'auto' }}>
                {notifications.length > 0 ? (
                  notifications.map((n) => (
                    <div key={n.id} style={{
                      padding: '0.65rem',
                      borderRadius: '0.5rem',
                      backgroundColor: n.unread ? 'rgba(124, 58, 237, 0.06)' : 'var(--bg-secondary)',
                      position: 'relative'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-primary)' }}>{n.title}</span>
                        <button onClick={() => removeNotification(n.id)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}>
                          <X size={14} />
                        </button>
                      </div>
                      <p style={{ fontSize: '0.775rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0.4rem 0' }}>{n.desc}</p>
                      <span style={{ fontSize: '0.675rem', color: 'var(--text-muted)' }}>{n.time}</span>
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', textAlign: 'center', margin: '1rem 0' }}>No notifications</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ================= PROFILE MENU ================= */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              background: 'none',
              border: 'none',
              cursor: 'pointer'
            }}
          >
            {/* Dynamic Avatar Circle */}
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: '50%',
              backgroundColor: '#7c3aed',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.9rem',
              boxShadow: '0 2px 8px rgba(124, 58, 237, 0.3)'
            }}>
              {getInitials(user.name)}
            </div>
          </button>

          {/* Profile Dropdown */}
          {showProfileMenu && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: '50px',
              width: '220px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '0.85rem',
              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
              padding: '0.5rem',
              zIndex: 100
            }}>
              <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border-color)', marginBottom: '0.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                  {user.name}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.email}
                </div>
              </div>

              <button
                onClick={() => {
                  onTabChange('profile');
                  setShowProfileMenu(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <User size={16} /> Profile
              </button>

              <button
                onClick={() => {
                  onTabChange('settings');
                  setShowProfileMenu(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <SettingsIcon size={16} /> Settings
              </button>

              <div style={{ borderTop: '1px solid var(--border-color)', margin: '0.25rem 0' }} />

              <button
                onClick={() => {
                  setShowProfileMenu(false);
                  if (onLogout) onLogout();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  width: '100%',
                  padding: '0.6rem 0.75rem',
                  backgroundColor: 'transparent',
                  border: 'none',
                  color: '#ef4444',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  cursor: 'pointer'
                }}
              >
                <LogOut size={16} /> Log Out
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
    </>
  );
}

