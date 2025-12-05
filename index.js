/**
 * AgentLibrary SDK
 * 
 * Client: Call agents on agentlibrary.io
 * Provider: Create your own agent endpoint
 */

class AgentLibrary {
  /**
   * @param {Object} config
   * @param {string} [config.apiKey] - Your agl_ key for client calls
   * @param {string} [config.baseUrl] - API URL (default: https://agentlibrary.io)
   */
  constructor(config = {}) {
    this.apiKey = config.apiKey || null;
    this.baseUrl = (config.baseUrl || 'https://agentlibrary.io').replace(/\/$/, '');
  }

  // ================== CLIENT ==================

  async _request(path, options = {}) {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        ...options.headers
      }
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  /**
   * Send prompt to agent
   * @param {number} agentId 
   * @param {string} prompt 
   */
  async prompt(agentId, prompt) {
    return this._request(`/api/agents/${agentId}`, {
      method: 'POST',
      body: JSON.stringify({ prompt })
    });
  }

  /**
   * Create chat session
   * @param {number} agentId 
   */
  async createChat(agentId) {
    return this._request('/api/chats', {
      method: 'POST',
      body: JSON.stringify({ agentId })
    });
  }

  /**
   * Send message in chat
   * @param {number} chatId 
   * @param {string} content 
   */
  async sendMessage(chatId, content) {
    return this._request(`/api/chats/${chatId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content })
    });
  }

  /**
   * Get chat with messages
   * @param {number} chatId 
   */
  async getChat(chatId) {
    return this._request(`/api/chats/${chatId}`);
  }

  /**
   * List your chats
   */
  async listChats() {
    return this._request('/api/chats');
  }

  /**
   * Search marketplace
   * @param {Object} params - { q, category, sortBy, page, limit }
   */
  async search(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this._request(`/api/marketplace?${query}`);
  }

  /**
   * Get agent info
   * @param {number} agentId 
   */
  async getAgent(agentId) {
    return this._request(`/api/marketplace/${agentId}`);
  }

  /**
   * Get balance
   */
  async getBalance() {
    return this._request('/api/balance');
  }

  /**
   * Get transaction history
   */
  async getHistory(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this._request(`/api/balance/history?${query}`);
  }

  /**
   * Get current user
   */
  async me() {
    return this._request('/api/auth/me');
  }

  // ================== PROVIDER ==================

  /**
   * Create provider endpoint handler
   * 
   * @param {Object} config
   * @param {string} config.apiKey - Your secret key for auth
   * @param {Object} config.models - Model configurations
   * @param {string} [config.defaultModel] - Default model to use
   * 
   * @example
   * const handler = AgentLibrary.provider({
   *   apiKey: 'my-secret',
   *   defaultModel: 'gpt4',
   *   models: {
   *     gpt4: {
   *       url: 'https://api.openai.com/v1/chat/completions',
   *       key: 'sk-...',
   *       model: 'gpt-4'
   *     },
   *     claude: {
   *       url: 'https://api.anthropic.com/v1/messages',
   *       key: 'sk-ant-...',
   *       model: 'claude-3-sonnet-20240229',
   *       type: 'anthropic'
   *     }
   *   }
   * });
   * 
   * app.post('/v1/chat', handler);
   */
  static provider(config) {
    const { apiKey, models, defaultModel } = config;

    return async (req, res) => {
      // Auth check
      if (apiKey) {
        const auth = req.headers.authorization;
        if (!auth || auth !== `Bearer ${apiKey}`) {
          return res.status(401).json({ error: 'Invalid API key' });
        }
      }

      const { messages, model: requestedModel } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'messages array required' });
      }

      // Select model
      const modelKey = requestedModel || defaultModel;
      const modelConfig = models[modelKey];

      if (!modelConfig) {
        return res.status(400).json({ 
          error: `Unknown model: ${modelKey}`,
          available: Object.keys(models)
        });
      }

      try {
        let result;

        if (modelConfig.type === 'anthropic') {
          result = await AgentLibrary._callAnthropic(modelConfig, messages);
        } else {
          result = await AgentLibrary._callOpenAI(modelConfig, messages);
        }

        res.json(result);
      } catch (err) {
        console.error('[AgentLibrary Provider]', err);
        res.status(502).json({ error: err.message });
      }
    };
  }

  /**
   * OpenAI-compatible API call
   */
  static async _callOpenAI(config, messages) {
    const res = await fetch(config.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.key}`
      },
      body: JSON.stringify({
        model: config.model,
        messages,
        ...config.options
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'OpenAI API error');
    return data;
  }

  /**
   * Anthropic API call (converts to OpenAI format)
   */
  static async _callAnthropic(config, messages) {
    const systemMsg = messages.find(m => m.role === 'system');
    const otherMsgs = messages.filter(m => m.role !== 'system');

    const res = await fetch(config.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.key,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: config.maxTokens || 4096,
        system: systemMsg?.content,
        messages: otherMsgs,
        ...config.options
      })
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Anthropic API error');

    // Convert to OpenAI format
    return {
      choices: [{
        message: { role: 'assistant', content: data.content[0].text }
      }],
      usage: {
        prompt_tokens: data.usage?.input_tokens || 0,
        completion_tokens: data.usage?.output_tokens || 0,
        total_tokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0)
      }
    };
  }

  /**
   * Simple provider with custom handler
   * 
   * @example
   * const handler = AgentLibrary.handler({
   *   apiKey: 'secret',
   *   onMessage: async (messages) => {
   *     return { content: 'Hello!', tokens: 5 };
   *   }
   * });
   */
  static handler(config) {
    const { apiKey, onMessage } = config;

    return async (req, res) => {
      if (apiKey) {
        const auth = req.headers.authorization;
        if (!auth || auth !== `Bearer ${apiKey}`) {
          return res.status(401).json({ error: 'Invalid API key' });
        }
      }

      const { messages } = req.body;
      if (!messages) {
        return res.status(400).json({ error: 'messages required' });
      }

      try {
        const result = await onMessage(messages);
        
        res.json({
          choices: [{
            message: { role: 'assistant', content: result.content }
          }],
          usage: {
            prompt_tokens: result.promptTokens || 0,
            completion_tokens: result.tokens || 0,
            total_tokens: (result.promptTokens || 0) + (result.tokens || 0)
          }
        });
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    };
  }
}

// Export
export default AgentLibrary;
export { AgentLibrary };

if (typeof module !== 'undefined') {
  module.exports = AgentLibrary;
  module.exports.AgentLibrary = AgentLibrary;
}
