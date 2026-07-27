import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function Toast({ message, type = 'success', onClose, duration = 3000 }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [onClose, duration]);

  const getIcon = () => {
    switch (type) {
      case 'error':
        return <AlertCircle size={18} style={{ color: '#ef4444' }} />;
      case 'info':
        return <Info size={18} style={{ color: '#3b82f6' }} />;
      default:
        return <CheckCircle2 size={18} style={{ color: '#22c55e' }} />;
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'error': return '#ef4444';
      case 'info': return '#3b82f6';
      default: return '#22c55e';
    }
  };

  return (
    <div style={{
      position: 'fixed',
      bottom: '2rem',
      right: '2rem',
      display: 'flex',
      alignItems: 'center',
      gap: '0.75rem',
      backgroundColor: 'var(--bg-card, #1e293b)',
      color: 'var(--text-primary, #ffffff)',
      borderLeft: `4px solid ${getBorderColor()}`,
      padding: '0.85rem 1.25rem',
      borderRadius: '0.6rem',
      boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
      zIndex: 9999,
      animation: 'slideIn 0.3s ease-out'
    }}>
      {getIcon()}
      <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{message}</span>
      <button 
        onClick={onClose}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--text-muted, #94a3b8)',
          cursor: 'pointer',
          padding: '0 0 0 0.5rem'
        }}
      >
        <X size={16} />
      </button>
    </div>
  );
}