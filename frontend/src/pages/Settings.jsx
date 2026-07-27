import React, { useState, useEffect } from 'react';
import { Cpu, Sliders, Download, Trash2, Save, Check, Loader2, Sparkles, FileText } from 'lucide-react';
import { api } from '../services/api';

export default function Settings() {
  const [settings, setSettings] = useState({
    model_size: 'base',
    custom_prompt: '',
    noise_suppression: true,
    silence_trimming: true,
    export_format: 'txt',
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearMessage, setClearMessage] = useState('');

  useEffect(() => {
    api.getSettings()
      .then((data) => {
        setSettings(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);

    try {
      await api.updateSettings(settings);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm('Are you sure you want to delete ALL transcription history? This action cannot be undone.')) {
      return;
    }

    setClearing(true);
    try {
      await api.clearAllHistory();
      setClearMessage('All transcription records deleted.');
      setTimeout(() => setClearMessage(''), 3000);
    } catch (err) {
      alert('Failed to clear history');
    } finally {
      setClearing(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <Loader2 size={32} className="animate-spin" style={{ margin: '0 auto 1rem auto' }} />
        <p style={{ fontWeight: 600 }}>Loading settings...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem 2.5rem', maxWidth: '800px', margin: '0 auto', color: 'var(--text-primary)' }}>
      <style>{`
        .settings-card,
        .settings-danger-card {
          box-shadow: 0 8px 20px rgba(139, 92, 246, 0.10), 0 1px 3px rgba(0, 0, 0, 0.05);
          transition: transform 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease, background-color 0.28s ease;
          animation: settings-fade-in 0.45s ease;
        }
        .settings-card:hover,
        .settings-danger-card:hover {
          transform: translateY(-3px) scale(1.01);
          box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.22), 0 18px 40px rgba(139, 92, 246, 0.26);
        }
        .settings-button,
        .settings-danger-button {
          transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease, background-color 0.18s ease;
        }
        .settings-button:hover,
        .settings-danger-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(139, 92, 246, 0.28);
        }
        .settings-button:active,
        .settings-danger-button:active {
          transform: translateY(0);
        }
        @keyframes settings-fade-in {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0 0 0.4rem 0' }}>
          System Settings
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
          Configure Whisper model parameters, audio processing filters, and database maintenance.
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Whisper Model Configuration */}
        <div className="settings-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.75rem', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 1.25rem 0', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Cpu size={20} style={{ color: 'var(--accent-purple)' }} />
            Whisper Model Settings
          </h3>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Model Size
            </label>
            <select
              name="model_size"
              value={settings.model_size}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '0.65rem 1rem',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '0.6rem',
                color: 'var(--text-primary)',
                outline: 'none',
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              <option value="tiny">Tiny (Ultra Fast, lowest accuracy)</option>
              <option value="base">Base (Balanced - Recommended)</option>
              <option value="small">Small (High Accuracy, moderate speed)</option>
              <option value="medium">Medium (Very High Accuracy, resource heavy)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight :700, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Custom Prompt / Vocabulary Context
            </label>
            <input
              type="text"
              name="custom_prompt"
              value={settings.custom_prompt}
              onChange={handleChange}
              placeholder="e.g. FastAPI, PyTorch, React, SQLite, Medical terms..."
              style={{
                width: '100%',
                padding: '0.65rem 1rem',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '0.6rem',
                color: 'var(--text-primary)',
                outline: 'none',
                fontSize: '0.9rem',
                boxSizing: 'border-box'
              }}
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
              Guides Whisper on specialized jargon and formatting preferences.
            </p>
          </div>
        </div>

        {/* Audio Filters & Export Settings */}
        <div className="settings-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.75rem', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, margin: '0 0 1.25rem 0', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sliders size={20} style={{ color: 'var(--accent-purple)' }} />
            Audio & Export Preferences
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Noise Suppression</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Filters ambient background noise prior to audio inference</div>
              </div>
              <input
                type="checkbox"
                name="noise_suppression"
                checked={settings.noise_suppression}
                onChange={handleChange}
                style={{ width: '20px', height: '20px', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Silence Trimming</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Automatically trims extended dead space at start/end of recordings</div>
              </div>
              <input
                type="checkbox"
                name="silence_trimming"
                checked={settings.silence_trimming}
                onChange={handleChange}
                style={{ width: '20px', height: '20px', accentColor: 'var(--accent-purple)', cursor: 'pointer' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem' }}>
              Default Export Format
            </label>
            <select
              name="export_format"
              value={settings.export_format}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '0.65rem 1rem',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '0.6rem',
                color: 'var(--text-primary)',
                outline: 'none',
                fontSize: '0.9rem',
                cursor: 'pointer'
              }}
            >
              <option value="txt">Plain Text (.txt)</option>
              <option value="json">JSON Metadata (.json)</option>
              <option value="srt">Subtitles (.srt)</option>
            </select>
          </div>
        </div>

        {/* Status Message */}
        {success && (
          <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534', padding: '0.85rem 1rem', borderRadius: '0.75rem', fontSize: '0.875rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Check size={18} /> System settings updated successfully!
          </div>
        )}

        {/* Save Button */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
          <button
            className="settings-button"
            type="submit"
            disabled={saving}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              backgroundColor: 'var(--accent-purple)',
              color: '#ffffff',
              border: 'none',
              padding: '0.75rem 1.75rem',
              borderRadius: '0.75rem',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: saving ? 'not-allowed' : 'pointer',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.25)'
            }}
          >
            {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Danger Zone / Data Management */}
      <div className="settings-danger-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid #fecaca', borderRadius: '1.25rem', padding: '1.75rem' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#dc2626', margin: '0 0 0.5rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Trash2 size={20} /> Danger Zone
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          Permanently remove all recorded speech items and transcriptions from your local database.
        </p>

        {clearMessage && (
          <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '0.75rem 1rem', borderRadius: '0.5rem', fontSize: '0.85rem', marginBottom: '1rem' }}>
            {clearMessage}
          </div>
        )}

        <button
          className="settings-danger-button"
          type="button"
          onClick={handleClearHistory}
          disabled={clearing}
          style={{
            backgroundColor: '#dc2626',
            color: '#ffffff',
            border: 'none',
            padding: '0.65rem 1.25rem',
            borderRadius: '0.6rem',
            fontWeight: 700,
            fontSize: '0.875rem',
            cursor: clearing ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem'
          }}
        >
          {clearing ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
          {clearing ? 'Clearing...' : 'Clear All Transcription Data'}
        </button>
      </div>
    </div>
  );
}