const BASE_URL = 'http://localhost:5000'; // Change this to your backend URL

class ApiService {
  async request(endpoint, options = {}) {
    const url = `${BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Journal Entries
  async getJournalEntries() {
    return this.request('/api/journal-entries');
  }

  async createJournalEntry(entry) {
    return this.request('/api/journal-entries', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  }

  async updateJournalEntry(id, updates) {
    return this.request(`/api/journal-entries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteJournalEntry(id) {
    return this.request(`/api/journal-entries/${id}`, {
      method: 'DELETE',
    });
  }

  // AI Chat
  async getChatMessages(entryId) {
    const query = entryId ? `?entryId=${entryId}` : '';
    return this.request(`/api/chat-messages${query}`);
  }

  async sendChatMessage(message) {
    return this.request('/api/chat-messages', {
      method: 'POST',
      body: JSON.stringify(message),
    });
  }

  // Insights
  async getInsights() {
    return this.request('/api/insights');
  }

  // Daily Prompt
  async getDailyPrompt() {
    return this.request('/api/daily-prompt');
  }
}

export default new ApiService();