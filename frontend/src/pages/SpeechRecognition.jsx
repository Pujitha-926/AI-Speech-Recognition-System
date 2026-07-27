import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Mic,
  Square,
  FileAudio,
  Copy,
  Check,
  Loader2,
  Sparkles,
  FileText,
  Download,
  Languages,
  Cpu,
  Volume2,
} from 'lucide-react';
import { api } from '../services/api';

export default function SpeechRecognition() {
  const [activeTab, setActiveTab] = useState('upload');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileAudioUrl, setFileAudioUrl] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [recordingAudioUrl, setRecordingAudioUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transcriptResult, setTranscriptResult] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('auto');
  const [targetLanguage, setTargetLanguage] = useState('same');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);

  const transcript = typeof transcriptResult === 'string'
    ? transcriptResult
    : transcriptResult?.text || transcriptResult?.transcript || '';

  const languageLabelMap = {
    auto: 'Auto Detect',
    same: 'Same as Audio',
    en: 'English',
    de: 'German',
    fr: 'French',
    es: 'Spanish',
    it: 'Italian',
    hi: 'Hindi',
  };

  const getLanguageLabel = (langCode) => {
    if (!langCode) return 'Auto Detect';
    const lower = langCode.toLowerCase().trim();
    return languageLabelMap[lower] || langCode.toUpperCase();
  };

  const detectedLanguage = transcriptResult?.language || (selectedLanguage !== 'auto' ? selectedLanguage : 'Auto Detect');
  const detectedLanguageText = getLanguageLabel(detectedLanguage);

  // Active preview audio URL depending on tab (Upload vs Record)
  const currentAudioPreviewUrl = activeTab === 'upload' ? fileAudioUrl : recordingAudioUrl;

  useEffect(() => {
    const mode = localStorage.getItem('speechRecognitionMode');
    if (mode === 'record') {
      setActiveTab('record');
      localStorage.removeItem('speechRecognitionMode');
    }
  }, []);

  const handleFileSelect = (file) => {
    if (file) {
      setSelectedFile(file);
      setFileAudioUrl(URL.createObjectURL(file));
      setErrorMsg('');
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 16000 },
      });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      mediaRecorderRef.current = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlobObj = new Blob(audioChunksRef.current, { type: mimeType });
        setAudioBlob(audioBlobObj);
        setRecordingAudioUrl(URL.createObjectURL(audioBlobObj));
      };

      mediaRecorderRef.current.start(250);
      setIsRecording(true);
      setRecordingTime(0);
      setErrorMsg('');

      timerRef.current = setInterval(() => setRecordingTime((p) => p + 1), 1000);
    } catch (err) {
      setErrorMsg('Microphone permission denied or device not found.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const handleTranscribe = async () => {
    const fileToUpload = activeTab === 'upload'
      ? selectedFile
      : new File([audioBlob], `recording_${Date.now()}.webm`, { type: audioBlob?.type });

    if (!fileToUpload) {
      setErrorMsg('Please select or record audio first.');
      return;
    }

    setLoading(true);
    setErrorMsg('');
    try {
      const langParam = selectedLanguage === 'auto' ? null : selectedLanguage;
      const res = await api.transcribeAudio(fileToUpload, langParam, targetLanguage);
      setTranscriptResult(res);

      const activity = {
        filename: fileToUpload.name,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now(),
      };

      localStorage.setItem('lastTranscription', JSON.stringify(activity));
      window.dispatchEvent(new CustomEvent('transcription-complete', { detail: activity }));
    } catch (err) {
      setErrorMsg('Failed to process audio.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!transcript) return;

    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      setErrorMsg('Unable to copy transcription.');
    }
  };

  const handleDownload = () => {
    if (!transcript) return;

    const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'transcript.txt';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ padding: '2rem 2.5rem', maxWidth: '1080px', margin: '0 auto', color: 'var(--text-primary)' }}>
      {/* Hidden File Picker Input */}
      <input 
        id="sr-audio-file-picker" 
        type="file" 
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac" 
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFileSelect(e.target.files[0]);
          }
        }} 
        style={{ display: 'none' }} 
      />

      <style>{`
        .sr-card {
          transition: transform 0.28s ease, box-shadow 0.28s ease, border-color 0.28s ease;
          animation: sr-fade-in 0.45s ease;
        }
        .sr-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.18), 0 14px 34px rgba(139, 92, 246, 0.15);
        }

        /* Soundwave animation keyframes */
        @keyframes soundwave {
          0%, 100% { height: 8px; }
          50% { height: 36px; }
        }

        .wave-bar {
          width: 5px;
          background: linear-gradient(180deg, #8b5cf6 0%, #c084fc 100%);
          border-radius: 99px;
          animation: soundwave 1.2s ease-in-out infinite;
        }

        .wave-bar:nth-child(1) { animation-delay: 0.1s; }
        .wave-bar:nth-child(2) { animation-delay: 0.3s; }
        .wave-bar:nth-child(3) { animation-delay: 0.5s; }
        .wave-bar:nth-child(4) { animation-delay: 0.2s; }
        .wave-bar:nth-child(5) { animation-delay: 0.4s; }
        .wave-bar:nth-child(6) { animation-delay: 0.6s; }
        .wave-bar:nth-child(7) { animation-delay: 0.15s; }

        @keyframes sr-fade-in {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, margin: '0 0 0.4rem 0', color: 'var(--text-primary)' }}>Speech Recognition</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: 0 }}>Convert audio files or live speech into text using Whisper AI.</p>
      </div>

      {/* Upload vs Record Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {['upload', 'record'].map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab);
              setErrorMsg('');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.65rem 1.25rem',
              borderRadius: '0.75rem',
              border: activeTab === tab ? '1px solid var(--accent-purple, #8b5cf6)' : '1px solid var(--border-color, #e2e8f0)',
              backgroundColor: activeTab === tab ? 'var(--accent-light, #f3e8ff)' : 'var(--bg-card, #ffffff)',
              color: activeTab === tab ? 'var(--accent-purple, #8b5cf6)' : 'var(--text-secondary, #64748b)',
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
            }}
          >
            {tab === 'upload' ? <Upload size={18} /> : <Mic size={18} />}
            {tab === 'upload' ? 'Upload Audio' : 'Record Live Audio'}
          </button>
        ))}
      </div>

      {/* Language Selectors */}
      <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <label style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Audio Language</label>
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '0.75rem',
              padding: '0.5rem 0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <option value="auto">Auto Detect</option>
            <option value="hi">Hindi</option>
            <option value="de">German</option>
            <option value="en">English</option>
            <option value="fr">French</option>
            <option value="es">Spanish</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <Languages size={18} style={{ color: 'var(--accent-purple, #8b5cf6)' }} />
          <label style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--text-secondary)' }}>Translate To</label>
          <select
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            style={{
              backgroundColor: 'var(--bg-card)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '0.75rem',
              padding: '0.5rem 0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <option value="same">Same as Audio (No Translation)</option>
            <option value="en">English</option>
            <option value="de">German</option>
            <option value="fr">French</option>
            <option value="es">Spanish</option>
            <option value="it">Italian</option>
            <option value="hi">Hindi</option>
          </select>
        </div>
      </div>

      {/* Upload Dropzone */}
      {activeTab === 'upload' && (
        <div 
          className="sr-card" 
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
              handleFileSelect(e.dataTransfer.files[0]);
            }
          }}
          style={{ backgroundColor: 'var(--bg-card)', border: '2px dashed var(--border-color)', borderRadius: '1.25rem', padding: '3rem 2rem', textAlign: 'center', marginBottom: '1.5rem' }}
        >
          <div style={{ width: '56px', height: '56px', borderRadius: '1rem', backgroundColor: 'var(--accent-light, #f3e8ff)', color: 'var(--accent-purple, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem auto' }}>
            <FileAudio size={28} />
          </div>
          {selectedFile ? (
            <div>
              <p style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)', margin: '0 0 0.5rem 0' }}>{selectedFile.name}</p>
              <label htmlFor="sr-audio-file-picker" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', padding: '0.4rem 0.85rem', borderRadius: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.8rem', cursor: 'pointer', fontWeight: 600, display: 'inline-block' }}>
                Change File
              </label>
            </div>
          ) : (
            <div>
              <p style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)', margin: '0 0 0.4rem 0' }}>Drag & drop your audio file here</p>
              <label 
                htmlFor="sr-audio-file-picker" 
                style={{ 
                  backgroundColor: '#8b5cf6', 
                  color: '#ffffff', 
                  padding: '0.65rem 1.4rem', 
                  borderRadius: '0.6rem', 
                  fontWeight: 600, 
                  fontSize: '0.875rem', 
                  cursor: 'pointer', 
                  display: 'inline-block', 
                  marginTop: '0.5rem' 
                }}
              >
                Browse Files
              </label>
            </div>
          )}
        </div>
      )}

      {/* Record Tab */}
      {activeTab === 'record' && (
        <div className="sr-card" style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '1.25rem', padding: '2.5rem 2rem', textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '2.5rem', fontWeight: 800, color: isRecording ? '#ef4444' : 'var(--text-primary)', marginBottom: '1.25rem', fontFamily: 'monospace' }}>
            {`${Math.floor(recordingTime / 60).toString().padStart(2, '0')}:${(recordingTime % 60).toString().padStart(2, '0')}`}
          </div>
          {!isRecording ? (
            <button onClick={startRecording} style={{ backgroundColor: '#ef4444', color: '#ffffff', border: 'none', padding: '0.85rem 1.75rem', borderRadius: '2rem', fontWeight: 700, cursor: 'pointer' }}>
              <Mic size={20} /> Start Recording
            </button>
          ) : (
            <button onClick={stopRecording} style={{ backgroundColor: 'var(--text-primary)', color: 'var(--bg-card)', border: 'none', padding: '0.85rem 1.75rem', borderRadius: '2rem', fontWeight: 700, cursor: 'pointer' }}>
              <Square size={18} /> Stop Recording
            </button>
          )}
        </div>
      )}

      {/* NEW: Audio Preview Player Card */}
      {currentAudioPreviewUrl && (
        <div className="sr-card" style={{
          backgroundColor: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-color, #e2e8f0)',
          borderRadius: '1.25rem',
          padding: '1.25rem 1.75rem',
          marginBottom: '1.5rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1.25rem',
          flexWrap: 'wrap'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 700, color: '#8b5cf6', fontSize: '0.95rem' }}>
            <Volume2 size={20} />
            <span>Audio Preview</span>
          </div>

          <audio 
            controls 
            key={currentAudioPreviewUrl} 
            style={{ 
              flex: 1, 
              minWidth: '240px', 
              height: '42px', 
              borderRadius: '0.5rem',
              outline: 'none' 
            }}
          >
            <source src={currentAudioPreviewUrl} />
            Your browser does not support the audio element.
          </audio>
        </div>
      )}

      {/* Submit Button */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2rem' }}>
        <button 
          onClick={handleTranscribe} 
          disabled={loading} 
          style={{ 
            backgroundColor: loading ? '#a78bfa' : '#8b5cf6', 
            color: '#ffffff', 
            border: 'none', 
            padding: '0.85rem 2rem', 
            borderRadius: '0.75rem', 
            fontWeight: 600, 
            cursor: loading ? 'not-allowed' : 'pointer', 
            display: 'flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            boxShadow: '0 4px 14px rgba(139, 92, 246, 0.3)'
          }}
        >
          {loading ? <Loader2 size={20} className="animate-spin" /> : <Sparkles size={20} />} 
          {loading ? 'Processing...' : 'Run Speech Recognition'}
        </button>
      </div>

      {/* Transcription Output Card with Waves & Message */}
      <div className="sr-card" style={{
        backgroundColor: 'var(--bg-card, #ffffff)',
        border: '1px solid var(--border-color, #e2e8f0)',
        borderRadius: '1.25rem',
        padding: '1.75rem',
        boxShadow: '0 4px 14px rgba(0,0,0,0.03)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color, #e2e8f0)', paddingBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 700 }}>
            <FileText size={18} style={{ color: '#8b5cf6' }} />
            <span>Transcription Result</span>
            <span style={{
              backgroundColor: 'var(--accent-light, #f3e8ff)',
              color: '#8b5cf6',
              fontSize: '0.75rem',
              fontWeight: 700,
              padding: '0.28rem 0.65rem',
              borderRadius: '999px',
              border: '1px solid rgba(139, 92, 246, 0.25)'
            }}>
              Detected: {detectedLanguageText}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              onClick={handleCopy}
              disabled={!transcript}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: 'var(--bg-secondary, #f8fafc)',
                border: '1px solid var(--border-color, #e2e8f0)',
                color: 'var(--text-primary, #0f172a)',
                padding: '0.5rem 0.9rem',
                borderRadius: '0.6rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: transcript ? 'pointer' : 'not-allowed',
                opacity: transcript ? 1 : 0.6
              }}
            >
              {copied ? <Check size={16} style={{ color: '#22c55e' }} /> : <Copy size={16} />}
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>

            <button
              onClick={handleDownload}
              disabled={!transcript}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: '#8b5cf6',
                border: 'none',
                color: '#ffffff',
                padding: '0.5rem 0.9rem',
                borderRadius: '0.6rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: transcript ? 'pointer' : 'not-allowed',
                opacity: transcript ? 1 : 0.6
              }}
            >
              <Download size={16} />
              <span>Download .txt</span>
            </button>
          </div>
        </div>

        {/* Content Box with Soundwave Loader */}
        <div style={{
          backgroundColor: 'var(--bg-secondary, #f8fafc)',
          border: '1px solid var(--border-color, #e2e8f0)',
          borderRadius: '0.85rem',
          padding: '1.25rem',
          minHeight: '220px',
          fontSize: '0.95rem',
          lineHeight: 1.6,
          color: 'var(--text-primary, #0f172a)',
          whiteSpace: 'pre-wrap',
          display: 'flex',
          flexDirection: 'column',
          alignItems: loading ? 'center' : 'flex-start',
          justifyContent: loading ? 'center' : 'flex-start'
        }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem 0' }}>
              {/* Soundwaves Animation */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', height: '40px', marginBottom: '1.25rem' }}>
                <div className="wave-bar"></div>
                <div className="wave-bar"></div>
                <div className="wave-bar"></div>
                <div className="wave-bar"></div>
                <div className="wave-bar"></div>
                <div className="wave-bar"></div>
                <div className="wave-bar"></div>
              </div>

              {/* Status Message */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: 700, color: '#8b5cf6', fontSize: '1.05rem', marginBottom: '0.3rem' }}>
                <Cpu size={20} className="animate-pulse" />
                <span>Transcribing audio with Whisper AI...</span>
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #64748b)', margin: 0 }}>
                {targetLanguage !== 'same' ? 'Transcribing & translating your audio...' : 'Processing audio speech into text...'}
              </p>
            </div>
          ) : (
            transcript || errorMsg || 'Your transcription will appear here.'
          )}
        </div>
      </div>
    </div>
  );
}