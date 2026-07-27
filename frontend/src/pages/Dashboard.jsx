import React, { useState, useEffect, useRef } from 'react';
import { 
  Upload, 
  Mic, 
  Square, 
  FileText, 
  Clock, 
  Zap, 
  TrendingUp, 
  ArrowRight, 
  Loader2,
  X,
  Copy,
  Check
} from 'lucide-react';
import { api } from '../services/api';

export default function Dashboard({ setActiveTab, user }) {
  const [data, setData] = useState({
    user_name: user?.name || 'John',
    total_transcriptions: 0,
    audio_processed_hrs: 0,
    avg_speed: '0s',
    recent_transcriptions: []
  });

  const [loading, setLoading] = useState(true);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);

  // Modal State for Viewing Single Record
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  const fetchStats = async () => {
    try {
      if (api && api.getDashboardStats) {
        const stats = await api.getDashboardStats();
        setData((prev) => ({ 
          ...prev, 
          ...stats,
          recent_transcriptions: stats.recent_transcriptions || stats.recentTranscriptions || []
        }));
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const startRecording = async () => {
    audioChunksRef.current = [];
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const recordedFile = new File([audioBlob], `recording_${Date.now()}.webm`, { type: 'audio/webm' });
        
        try {
          if (api && api.transcribeAudio) {
            await api.transcribeAudio(recordedFile);
            const activity = {
              filename: recordedFile.name,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              timestamp: Date.now(),
            };
            localStorage.setItem('lastTranscription', JSON.stringify(activity));
            window.dispatchEvent(new CustomEvent('transcription-complete', { detail: activity }));
            await fetchStats();
          }
        } catch (err) {
          alert('Recording transcription failed: ' + err.message);
        }
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      alert('Microphone permission denied.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getFirstName = () => {
    const fullName = user?.name || data.user_name || 'User';
    return fullName.trim().split(' ')[0];
  };

  const handleCopy = (text) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const recentList = data.recent_transcriptions || [];

  return (
    <div className="dashboard-container" style={{ backgroundColor: 'var(--bg-main)',padding: '0.5rem', maxWidth: '1280px', margin: '0 auto', color: 'var(--text-primary)', position: 'relative' }}>
      
      {/* Dynamic CSS Styles for Hover Effects, Animations, and Layout */}
      <style>{`
        @keyframes fadeInScale {
          from { opacity: 0; transform: translateY(12px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .dashboard-card {
          transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.28s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.28s ease;
          animation: fadeInScale 0.45s ease-out forwards;
        }

        .dashboard-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 24px -6px rgba(124, 58, 237, 0.12), 0 4px 10px -2px rgba(0,0,0,0.04);
          border-color: rgba(124, 58, 237, 0.35) !important;
        }

        .recent-item-card {
          transition: all 0.2s ease;
        }

        .recent-item-card:hover {
          transform: translateX(4px);
          background-color: var(--bg-card) !important;
          border-color: #7c3aed !important;
        }

        .btn-hover-effect {
          transition: all 0.2s ease;
        }

        .btn-hover-effect:hover {
          transform: translateY(-1px);
          filter: brightness(1.08);
        }

        .btn-hover-effect:active {
          transform: translateY(0);
        }
      `}</style>

      {/* Top Banner with Dynamic Welcome & Dynamic Notifications */}
      <div className="dashboard-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '2.25rem 2.5rem', marginBottom: '1.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.02)', position: 'relative' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
            <span style={{ backgroundColor: '#f3e8ff', color: '#7c3aed', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.75rem', borderRadius: '1rem' }}>
              ✨ EchoScript v1.0
            </span>
            <span style={{ backgroundColor: '#dcfce7', color: '#166534', fontSize: '0.75rem', fontWeight: 700, padding: '0.25rem 0.75rem', borderRadius: '1rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#22c55e' }}></span> Engine Online
            </span>
          </div>
          
          <h1 style={{ fontSize: '2.1rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            Welcome Back, {getFirstName()} 👋
          </h1>
          
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0, maxWidth: '520px', lineHeight: 1.5 }}>
            What would you like to transcribe today? Upload audio files or start recording live speech.
          </p>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          {/* ✅ Redirects to Speech Recognition Tab */}
          <button
            className="btn-hover-effect"
            onClick={() => setActiveTab && setActiveTab('transcribe')}
            style={{
              backgroundColor: '#7c3aed',
              color: '#ffffff',
              border: 'none',
              borderRadius: '0.75rem',
              padding: '0.85rem 1.4rem',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              boxShadow: '0 4px 14px rgba(124, 58, 237, 0.3)'
            }}
          >
            <Upload size={18} />
            Upload File
          </button>

          {!isRecording ? (
            <button
              className="btn-hover-effect"
              onClick={() => {
                localStorage.setItem('speechRecognitionMode', 'record');
                setActiveTab && setActiveTab('transcribe');
              }}
              style={{
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-color)',
                borderRadius: '0.75rem',
                padding: '0.85rem 1.4rem',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <Mic size={18} style={{ color: '#7c3aed' }} /> Live Record
            </button>
          ) : (
            <button
              className="btn-hover-effect"
              onClick={stopRecording}
              style={{
                backgroundColor: '#ef4444',
                color: '#ffffff',
                border: 'none',
                borderRadius: '0.75rem',
                padding: '0.85rem 1.4rem',
                fontWeight: 700,
                fontSize: '0.9rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <Square size={18} /> {formatTimer(recordingTime)} (Stop)
            </button>
          )}
        </div>
      </div>

      {/* 4 Animated Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.25rem', marginBottom: '1.75rem' }}>
        
        <div className="dashboard-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.4rem 1.5rem', animationDelay: '0.05s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Transcriptions</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '0.6rem', backgroundColor: '#f3e8ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {data.total_transcriptions}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>Active history</div>
        </div>

        <div className="dashboard-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.4rem 1.5rem', animationDelay: '0.1s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Audio Processed</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '0.6rem', backgroundColor: '#e0f2fe', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Clock size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {data.audio_processed_hrs} hrs
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {(50 - (data.audio_processed_hrs || 0)).toFixed(1)} hrs remaining
          </div>
        </div>

        <div className="dashboard-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.4rem 1.5rem', animationDelay: '0.15s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Avg Speed</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '0.6rem', backgroundColor: '#fef3c7', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            {data.avg_speed || '2.1s'}
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Faster than 92% models</div>
        </div>

        <div className="dashboard-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.4rem 1.5rem', animationDelay: '0.2s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.825rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Model Accuracy</span>
            <div style={{ width: '36px', height: '36px', borderRadius: '0.6rem', backgroundColor: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <TrendingUp size={18} />
            </div>
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
            99.2%
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Whisper Engine active</div>
        </div>
      </div>

      {/* Main Content Split: Plan Usage & Recent Transcriptions */}
      <div style={{ backgroundColor: 'var(--bg-main)',display: 'grid', gridTemplateColumns: '380px 1fr', gap: '1.5rem' }}>
        
        {/* Plan Usage Card */}
        <div className="dashboard-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.75rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', animationDelay: '0.25s' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Plan Usage</h3>
              <span style={{ backgroundColor: '#f3e8ff', color: '#7c3aed', fontSize: '0.75rem', fontWeight: 700, padding: '0.2rem 0.65rem', borderRadius: '0.5rem' }}>
                Pro Tier
              </span>
            </div>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', margin: '0 0 1.5rem 0' }}>
              Monthly Whisper AI processing allowance.
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Processed Hours</span>
              <span>{data.audio_processed_hrs || 0} / 50.0 hrs</span>
            </div>

            <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-secondary)', borderRadius: '1rem', overflow: 'hidden', marginBottom: '2rem' }}>
              <div style={{ width: `${Math.min(((data.audio_processed_hrs || 0) / 50) * 100, 100)}%`, height: '100%', backgroundColor: '#7c3aed', borderRadius: '1rem', transition: 'width 0.8s ease' }}></div>
            </div>
          </div>

          <button className="btn-hover-effect" onClick={() => setActiveTab && setActiveTab('settings')} style={{ width: '100%', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '0.75rem', borderRadius: '0.75rem', fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
            Manage Subscription <ArrowRight size={16} />
          </button>
        </div>

        {/* Recent Transcriptions Section */}
        <div className="dashboard-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.75rem', animationDelay: '0.3s' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>Recent Transcriptions</h3>
            <button
              type="button"
              className="btn-hover-effect"
              onClick={() => setActiveTab && setActiveTab('history')}
              style={{
                background: 'none',
                border: 'none',
                color: '#7c3aed',
                fontSize: '0.85rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem'
              }}
            >
              View All <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {recentList.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                No recent transcriptions found. Upload an audio file to get started!
              </div>
            ) : (
              recentList.slice(0, 5).map((item, idx) => {
                const title = item.title || item.name || item.filename || `Transcription #${item.id || idx + 1}`;
                const date = item.date || item.created_at || item.time || 'Recently';
                const duration = item.duration || item.dur || '--:--';
                const transcriptText = item.transcript || item.text || item.content || 'No text content available.';

                return (
                  <div key={item.id || idx} className="recent-item-card" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '0.85rem', padding: '1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '0.6rem', backgroundColor: '#f3e8ff', color: '#7c3aed', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <FileText size={20} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)', marginBottom: '0.2rem' }}>
                          {title}
                        </div>
                        <div style={{ fontSize: '0.775rem', color: 'var(--text-secondary)' }}>
                          {date}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                      <span style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 600 }}>{duration}</span>
                      <button 
                        className="btn-hover-effect"
                        onClick={() => setSelectedRecord({ name: title, dur: duration, time: date, transcript: transcriptText })} 
                        style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '0.4rem 0.85rem', borderRadius: '0.5rem', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        View
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Modal Popup for Single Transcription View */}
      {selectedRecord && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1.5rem',
          animation: 'fadeInScale 0.2s ease-out'
        }}>
          <div style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '1.25rem',
            width: '100%',
            maxWidth: '600px',
            padding: '2rem',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 0.25rem 0', color: 'var(--text-primary)' }}>
                  {selectedRecord.name}
                </h3>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Duration: {selectedRecord.dur} • {selectedRecord.time}
                </span>
              </div>
              <button
                onClick={() => setSelectedRecord(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{
              backgroundColor: 'var(--bg-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '0.75rem',
              padding: '1.25rem',
              fontSize: '0.9rem',
              lineHeight: 1.6,
              color: 'var(--text-primary)',
              maxHeight: '260px',
              overflowY: 'auto',
              marginBottom: '1.5rem'
            }}>
              {selectedRecord.transcript}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                className="btn-hover-effect"
                onClick={() => handleCopy(selectedRecord.transcript)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  padding: '0.6rem 1.2rem',
                  borderRadius: '0.6rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {copied ? <Check size={16} style={{ color: '#22c55e' }} /> : <Copy size={16} />}
                <span>{copied ? 'Copied!' : 'Copy Transcript'}</span>
              </button>
              
              <button
                className="btn-hover-effect"
                onClick={() => setSelectedRecord(null)}
                style={{
                  backgroundColor: '#7c3aed',
                  color: '#ffffff',
                  border: 'none',
                  padding: '0.6rem 1.2rem',
                  borderRadius: '0.6rem',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}