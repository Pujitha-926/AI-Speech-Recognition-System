const DEFAULT_API_BASE_URL = 'http://127.0.0.1:8000';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, '');
const BASE_URL = API_BASE_URL;

export const api = {
  getDashboardStats: async () => {
    const response = await fetch(`${BASE_URL}/dashboard-stats`);
    if (!response.ok) throw new Error('Failed to fetch dashboard stats');
    return await response.json();
  },

  transcribeAudio: async (file, language, targetLanguage = 'same') => {
    const formData = new FormData();
    formData.append('file', file);
    
    if (language && language !== 'auto') {
      formData.append('language', language);
    }
    if (targetLanguage && targetLanguage !== 'same') {
      formData.append('target_language', targetLanguage);
    }

    const response = await fetch(`${BASE_URL}/transcribe`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error('Transcription request failed');
    }

    return response.json();
  },

  getAnalytics: async (timeRange = '7d') => {
    const response = await fetch(`${BASE_URL}/analytics?time_range=${timeRange}`);
    if (!response.ok) {
      throw new Error(`Analytics request failed with status: ${response.status}`);
    }
    return await response.json();
  },

  getHistory: async () => {
    const response = await fetch(`${BASE_URL}/history`);
    if (!response.ok) {
      throw new Error(`History request failed with status: ${response.status}`);
    }
    return await response.json();
  },

  deleteHistoryItem: async (itemId) => {
    const response = await fetch(`${BASE_URL}/history/${itemId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error(`Delete history item failed with status: ${response.status}`);
    }
    return await response.json();
  },

  getProfile: async () => {
    const response = await fetch(`${BASE_URL}/profile`);
    if (!response.ok) {
      throw new Error(`Get profile failed with status: ${response.status}`);
    }
    return await response.json();
  },

  updateProfile: async (profileData) => {
    const response = await fetch(`${BASE_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(profileData),
    });
    if (!response.ok) {
      throw new Error(`Update profile failed with status: ${response.status}`);
    }
    return await response.json();
  },

  getSettings: async () => {
    const response = await fetch(`${BASE_URL}/settings`);
    if (!response.ok) throw new Error('Failed to fetch settings');
    return await response.json();
  },

  updateSettings: async (settingsData) => {
    const response = await fetch(`${BASE_URL}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsData),
    });
    if (!response.ok) throw new Error('Failed to update settings');
    return await response.json();
  },

  clearAllHistory: async () => {
    const response = await fetch(`${BASE_URL}/history/clear/all`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to clear history');
    return await response.json();
  },

  forgotPassword: async (email) => {
    const res = await fetch(`${BASE_URL}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Failed to request reset');
    return data;
  },

  resetPassword: async (token, new_password) => {
    const res = await fetch(`${BASE_URL}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, new_password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Failed to reset password');
    return data;
  },
};