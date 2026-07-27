import React, { useState, useEffect } from 'react';
import { Search, FileText, Trash2, Copy, Download, Check, Eye, X, Loader2, Filter } from 'lucide-react';
import { api } from '../services/api';

export default function History() {
  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [selectedItem, setSelectedItem] = useState(null);
  const [copiedModal, setCopiedModal] = useState(false);

  useEffect(() => {
    api.getHistory().then((res) => {
      setHistoryItems(res);
      setLoading(false);
    }).catch(err => {
      console.error("Failed to fetch history:", err);
      setLoading(false);
    });
  }, []);

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to delete this transcription?")) return;
    try {
      await api.deleteHistoryItem(id);
      setHistoryItems(prev => prev.filter(item => item.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      console.error("Failed to delete item:", err);
    }
  };

  const handlePreview = (item, e) => {
    e.stopPropagation();
    setSelectedItem(item);
  };

  const handleCopyModalText = () => {
    if (selectedItem?.text) {
      navigator.clipboard.writeText(selectedItem.text);
      setCopiedModal(true);
      setTimeout(() => setCopiedModal(false), 2000);
    }
  };

  const filteredItems = historyItems.filter(item => {
    const matchesSearch = item.filename.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.text.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLang = selectedLanguage === 'All' || item.language.toLowerCase() === selectedLanguage.toLowerCase();
    return matchesSearch && matchesLang;
  });

  return (
    <div style={{ padding: '2rem 2.5rem', maxWidth: '1280px', margin: '0 auto', color: 'var(--text-primary)' }}>
      <style>{`
        .history-card,
        .history-preview-card {
          box-shadow: 0 8px 20px rgba(139, 92, 246, 0.10), 0 1px 3px rgba(0, 0, 0, 0.05);
          transition: transform 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease, background-color 0.28s ease;
          animation: history-fade-in 0.45s ease;
        }
        .history-card:hover,
        .history-preview-card:hover {
          transform: translateY(-3px) scale(1.01);
          box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.22), 0 18px 40px rgba(139, 92, 246, 0.26);
        }
        .history-action-button,
        .history-primary-button,
        .history-filter-button {
          transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease, background-color 0.18s ease;
        }
        .history-action-button:hover,
        .history-primary-button:hover,
        .history-filter-button:hover {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px rgba(139, 92, 246, 0.28);
        }
        .history-action-button:active,
        .history-primary-button:active,
        .history-filter-button:active {
          transform: translateY(0);
        }
        @keyframes history-fade-in {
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
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0 0 0.4rem 0', color: 'var(--text-primary)', letterSpacing: '-0.025em' }}>
          Transcription History
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>
          Access, preview, and manage your previously generated speech transcriptions.
        </p>
      </div>

      {/* Search and Language Filter */}
      <div className="history-card" style={{ display: 'flex', gap: '1rem', backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: '1rem', border: '1px solid var(--border-color)', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '240px' }}>
          <Search size={18} style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search transcriptions by keyword or filename..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '0.6rem', color: 'var(--text-primary)', outline: 'none', fontSize: '0.875rem' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={16} style={{ color: 'var(--text-muted)' }} />
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            style={{ padding: '0.6rem 1rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '0.6rem', color: 'var(--text-primary)', outline: 'none', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}
          >
            <option value="All">All Languages</option>
            <option value="English">English</option>
            <option value="Spanish">Spanish</option>
            <option value="French">French</option>
            <option value="German">German</option>
          </select>
        </div>
      </div>

      {/* History Table */}
      <div className="history-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', overflow: 'hidden', boxShadow: '0 8px 20px rgba(139, 92, 246, 0.10), 0 1px 3px rgba(0,0,0,0.04)' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
            <Loader2 size={24} className="animate-spin" style={{ margin: '0 auto 0.5rem auto' }} />
            Loading transcription records...
          </div>
        ) : filteredItems.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No transcriptions found matching your search.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                <th style={{ padding: '1rem 1.25rem' }}>File Name</th>
                <th style={{ padding: '1rem 1.25rem' }}>Date</th>
                <th style={{ padding: '1rem 1.25rem' }}>Duration</th>
                <th style={{ padding: '1rem 1.25rem' }}>Words</th>
                <th style={{ padding: '1rem 1.25rem' }}>Language</th>
                <th style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.map((item) => (
                <tr 
                  key={item.id} 
                  style={{ borderBottom: '1px solid var(--border-color)', transition: 'background-color 0.15s ease' }}
                >
                  <td style={{ padding: '1rem 1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <FileText size={16} style={{ color: 'var(--accent-purple)' }} />
                      {item.filename}
                    </div>
                  </td>
                  <td style={{ padding: '1rem 1.25rem', color: 'var(--text-secondary)' }}>{item.date}</td>
                  <td style={{ padding: '1rem 1.25rem', color: 'var(--text-secondary)' }}>{item.duration}</td>
                  <td style={{ padding: '1rem 1.25rem', color: 'var(--text-secondary)' }}>{item.words || 0}</td>
                  <td style={{ padding: '1rem 1.25rem' }}>
                    <span style={{ backgroundColor: 'var(--accent-light)', color: 'var(--accent-purple)', padding: '0.2rem 0.6rem', borderRadius: '0.4rem', fontSize: '0.75rem', fontWeight: 700 }}>
                      {item.language}
                    </span>
                  </td>
                  <td style={{ padding: '1rem 1.25rem', textAlign: 'right' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                      {/* Preview Eye Button */}
                      <button
                        className="history-action-button"
                        onClick={(e) => handlePreview(item, e)}
                        title="Preview Transcription"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0.45rem',
                          borderRadius: '0.5rem',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <Eye size={16} />
                      </button>

                      {/* Delete Button */}
                      <button
                        className="history-action-button"
                        onClick={(e) => handleDelete(item.id, e)}
                        title="Delete Entry"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0.45rem',
                          borderRadius: '0.5rem',
                          border: '1px solid #fecaca',
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                          color: '#ef4444',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Preview Modal Drawer */}
      {selectedItem && (
        <div 
          onClick={() => setSelectedItem(null)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0, 0, 0, 0.65)', backdropFilter: 'blur(3px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '1.5rem' }}
        >
          <div 
            className="history-preview-card"
            onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: 'var(--bg-card)', borderRadius: '1.25rem', width: '100%', maxWidth: '650px', padding: '1.75rem', border: '1px solid var(--border-color)', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 0.25rem 0' }}>
                  {selectedItem.filename}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', margin: 0 }}>
                  Recorded on {selectedItem.date} • {selectedItem.duration} • {selectedItem.language}
                </p>
              </div>

              <button 
                onClick={() => setSelectedItem(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: '0.25rem' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '1.25rem', borderRadius: '0.75rem', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.95rem', lineHeight: 1.65, maxHeight: '360px', overflowY: 'auto', whiteSpace: 'pre-wrap', marginBottom: '1.25rem' }}>
              {selectedItem.text || "No transcript text recorded for this item."}
            </div>

            {/* Modal Footer */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                className="history-primary-button"
                onClick={handleCopyModalText}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.6rem 1.25rem', backgroundColor: 'var(--accent-purple)', color: '#ffffff', border: 'none', borderRadius: '0.6rem', fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer' }}
              >
                {copiedModal ? <Check size={16} /> : <Copy size={16} />}
                {copiedModal ? 'Copied!' : 'Copy Transcription'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}