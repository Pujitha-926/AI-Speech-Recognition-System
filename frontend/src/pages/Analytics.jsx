import React, { useState, useEffect } from 'react';
import { FileText, Clock, TrendingUp, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

export default function Analytics() {
  const [timeRange, setTimeRange] = useState('7d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    api.getAnalytics(timeRange)
      .then((res) => {
        if (isMounted) {
          setData(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('Failed to load analytics:', err);
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [timeRange]);

  const stats = data?.stats;
  const volumeChart = data?.volume_chart || [];
  const languages = data?.languages || [];
  const latencyChart = data?.latency_chart || [];

  // ==========================================
  // 1. DYNAMIC VOLUME CHART CALCULATION
  // ==========================================
  const volumeMax = Math.max(...volumeChart.map((item) => Number(item.value) || 0), 1);
  const volumePoints = volumeChart.map((item, index) => {
    const value = Number(item.value) || 0;
    const x = volumeChart.length <= 1 ? 250 : (index / (volumeChart.length - 1)) * 500;
    const y = 150 - (value / volumeMax) * 120; // Maps value to Y-axis range [30, 150]
    return { x, y, value, day: item.day };
  });

  const volumeLinePoints = volumePoints.length > 0
    ? volumePoints.map((point) => `${point.x},${point.y}`).join(' ')
    : '0,150 500,150';

  const volumeAreaPoints = `${volumeLinePoints} 500,180 0,180`;

  // ==========================================
  // 2. DYNAMIC DONUT CHART SEGMENTS
  // ==========================================
  // Circle circumference for r=15.915 is ~100
  let cumulativePercent = 0;
  const languageSegments = languages.map((lang) => {
    const percent = Number(lang.percentage) || 0;
    const strokeDasharray = `${percent} ${100 - percent}`;
    const strokeDashoffset = 25 - cumulativePercent; // Start at top (12 o'clock)
    cumulativePercent += percent;
    return {
      ...lang,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  // ==========================================
  // 3. DYNAMIC LATENCY BAR CALCULATION
  // ==========================================
  const maxLatency = Math.max(...latencyChart.map((item) => Number(item.val) || 0), 1);

  return (
    <div style={{ padding: '2rem 2.5rem', maxWidth: '1280px', margin: '0 auto', color: 'var(--text-primary)' }}>
      <style>{`
        .analytics-card {
          box-shadow: 0 8px 20px rgba(139, 92, 246, 0.10), 0 1px 3px rgba(0, 0, 0, 0.05);
          transition: transform 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease, background-color 0.28s ease;
          animation: analytics-fade-in 0.45s ease;
        }
        .analytics-card:hover {
          transform: translateY(-3px) scale(1.01);
          box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.22), 0 18px 40px rgba(139, 92, 246, 0.26);
        }
        .analytics-pill-button {
          transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease, background-color 0.18s ease;
        }
        .analytics-pill-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(139, 92, 246, 0.28);
        }
        @keyframes analytics-fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      
      {/* Header + Time Filter Pills */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0 0 0.4rem 0', color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
            Analytics Overview
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
            Track usage metrics, transcription volume, and model processing speed.
          </p>
        </div>

        <div style={{ display: 'flex', backgroundColor: 'var(--bg-secondary)', padding: '0.25rem', borderRadius: '0.75rem', border: '1px solid var(--border-color)' }}>
          {[
            { label: 'Last 7 Days', value: '7d' },
            { label: '30 Days', value: '30d' },
            { label: '3 Months', value: '90d' },
          ].map((item) => (
            <button
              className="analytics-pill-button"
              key={item.value}
              onClick={() => setTimeRange(item.value)}
              style={{
                padding: '0.45rem 1.1rem',
                borderRadius: '0.6rem',
                border: 'none',
                backgroundColor: timeRange === item.value ? 'var(--accent-purple, #8b5cf6)' : 'transparent',
                color: timeRange === item.value ? '#ffffff' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '0.85rem',
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 Stat Cards Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        {[
          { label: 'Total Transcriptions', val: stats?.total_transcriptions, change: stats?.transcriptions_change, Icon: FileText },
          { label: 'Total Audio Duration', val: stats?.total_duration, change: stats?.duration_change, Icon: Clock },
          { label: 'Avg Processing Time', val: stats?.avg_processing_time, change: stats?.processing_change, Icon: TrendingUp },
          { label: 'Success Rate', val: stats?.success_rate, change: stats?.success_change, Icon: CheckCircle2 },
        ].map((item, idx) => (
          <div className="analytics-card" key={idx} style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1rem', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <span style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{item.label}</span>
              <div style={{ padding: '0.5rem', backgroundColor: 'var(--accent-light, #f3e8ff)', color: 'var(--accent-purple, #8b5cf6)', borderRadius: '0.5rem' }}>
                <item.Icon size={16} />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: '1.85rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                {loading ? '...' : (item.val ?? '0')}
              </span>
              {item.change && (
                <span style={{ fontSize: '0.75rem', color: '#16a34a', backgroundColor: 'rgba(22, 163, 74, 0.15)', padding: '0.2rem 0.55rem', borderRadius: '1rem', fontWeight: 700 }}>
                  {item.change}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Middle Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: '2.3fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
        
        {/* Dynamic Transcription Volume Chart */}
        <div className="analytics-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.15rem', margin: '0 0 0.25rem 0', fontWeight: 700, color: 'var(--text-primary)' }}>Transcription Volume</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 1.5rem 0' }}>Total audio files processed daily</p>

          <div style={{ width: '100%', height: '180px', position: 'relative' }}>
            <svg width="100%" height="100%" viewBox="0 0 500 180" preserveAspectRatio="none">
              <defs>
                <linearGradient id="purpleGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-purple, #8b5cf6)" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="var(--accent-purple, #8b5cf6)" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line x1="0" y1="30" x2="500" y2="30" stroke="var(--border-color)" strokeDasharray="4 4" />
              <line x1="0" y1="90" x2="500" y2="90" stroke="var(--border-color)" strokeDasharray="4 4" />
              <line x1="0" y1="150" x2="500" y2="150" stroke="var(--border-color)" strokeDasharray="4 4" />

              <polygon points={volumeAreaPoints} fill="url(#purpleGradient)" />
              <polyline
                points={volumeLinePoints}
                fill="none"
                stroke="var(--accent-purple, #8b5cf6)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.5rem' }}>
              {volumeChart.map((item, idx) => (
                <span key={idx}>{item.day}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Dynamic Languages Donut Chart */}
        <div className="analytics-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.15rem', margin: '0 0 0.25rem 0', fontWeight: 700, color: 'var(--text-primary)' }}>Languages Detected</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 1.25rem 0' }}>Distribution ratio</p>

          <div style={{ display: 'flex', justifyContent: 'center', margin: '1rem 0' }}>
            <svg width="140" height="140" viewBox="0 0 42 42">
              <circle cx="21" cy="21" r="15.915" fill="transparent" stroke="var(--border-color)" strokeWidth="4.5" />
              {languageSegments.map((lang, idx) => (
                <circle
                  key={idx}
                  cx="21"
                  cy="21"
                  r="15.915"
                  fill="transparent"
                  stroke={lang.color || 'var(--accent-purple, #8b5cf6)'}
                  strokeWidth="4.5"
                  strokeDasharray={lang.strokeDasharray}
                  strokeDashoffset={lang.strokeDashoffset}
                />
              ))}
            </svg>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.8rem', borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            {languages.map((lang, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: lang.color || '#8b5cf6' }}></span>
                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{lang.name} ({lang.percentage}%)</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Dynamic Latency Section */}
      <div className="analytics-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '1.15rem', margin: '0 0 0.25rem 0', fontWeight: 700, color: 'var(--text-primary)' }}>Whisper Inference Latency</h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', margin: '0 0 1.5rem 0' }}>Processing time per request batch (seconds)</p>

        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'flex-end', height: '120px', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
          {latencyChart.map((item, idx) => {
            const rawVal = Number(item.val) || 0;
            const barHeightPercent = Math.min((rawVal / maxLatency) * 100, 100);

            return (
              <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.2rem' }}>
                  {rawVal}s
                </span>
                <div 
                  style={{ 
                    width: '100%', 
                    maxWidth: '48px', 
                    height: `${barHeightPercent}%`, 
                    backgroundColor: 'var(--accent-purple, #8b5cf6)', 
                    borderRadius: '0.4rem 0.4rem 0 0',
                    transition: 'height 0.4s ease'
                  }} 
                />
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}