import React from 'react';
import { AudioLines, Sparkles } from 'lucide-react';

export default function Logo({ size = 'medium', showText = true }) {
  // Predefined scale mapping
  const config = {
    small:  { box: '32px', icon: 16, spark: 10, text: '1rem',    gap: '0.5rem' },
    medium: { box: '42px', icon: 20, spark: 12, text: '1.25rem', gap: '0.75rem' },
    large:  { box: '56px', icon: 28, spark: 16, text: '1.6rem',  gap: '0.85rem' }
  }[size] || { box: '42px', icon: 20, spark: 12, text: '1.25rem', gap: '0.75rem' };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: config.gap, userSelect: 'none' }}>
      {/* Visual Logo Mark Container */}
      <div style={{
        position: 'relative',
        width: config.box,
        height: config.box,
        borderRadius: '12px',
        background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#ffffff',
        boxShadow: '0 6px 16px rgba(124, 58, 237, 0.35)',
        flexShrink: 0
      }}>
        {/* Primary Audio Waveform Icon */}
        <AudioLines size={config.icon} strokeWidth={2.2} />

        {/* AI Sparkle Overlay */}
        <div style={{
          position: 'absolute',
          top: '-4px',
          right: '-4px',
          backgroundColor: 'var(--bg-card)',
          borderRadius: '50%',
          padding: '2px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
        }}>
          <Sparkles size={config.spark} style={{ color: 'var(--primary)', fill: 'var(--primary)' }} />
        </div>
      </div>

      {/* Brand Typography */}
      {showText && (
        <span style={{
          fontSize: config.text,
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: 'var(--text-primary)',
          lineHeight: 1
        }}>
          Echo<span style={{ color: 'var(--primary)' }}>Script</span>
        </span>
      )}
    </div>
  );
}