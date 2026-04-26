/**
 * Sidebar Component
 * Handles configuration and chat history UI
 * Redesigned with minimal, content-first approach
 */

import { CONFIG } from '../config/constants.js';

export class Sidebar {
  constructor(container) {
    this.container = container;
    this.historyItems = [];
    this.onProviderChange = null;
    this.onLoadClick = null;
    this.isConfigOpen = false;
  }

  /**
   * Initialize sidebar
   */
  init() {
    this.render();
    this.attachEventListeners();
  }

  /**
   * Render sidebar HTML
   */
  render() {
    this.container.innerHTML = `
      <!-- Logo -->
      <div class="logo">
        <h1>YTRAG</h1>
        <p>Transcript Intelligence</p>
      </div>

      <!-- Video Loader - Primary Action (moved to top) -->
      <div class="video-loader">
        <label for="videoUrl">YouTube Video</label>
        <div class="input-row">
          <input
            type="text"
            id="videoUrl"
            placeholder="Paste YouTube URL"
            autocomplete="off"
          />
          <button class="btn" id="loadBtn">
            <span>Load</span>
          </button>
        </div>
      </div>

      <!-- Collapsible Configuration -->
      <div class="config-section">
        <button class="config-toggle" id="configToggle">
          <span>Configuration</span>
        </button>
        <div class="config-content" id="configContent">
          <!-- Provider Selection - Segmented Control -->
          <div class="segmented-control">
            <button class="active" data-provider="openai">OpenAI</button>
            <button data-provider="ollama">Ollama</button>
          </div>

          <!-- OpenAI Key -->
          <div class="input-group" id="openaiKeyGroup">
            <label for="openaiKey">API Key</label>
            <input
              type="password"
              id="openaiKey"
              placeholder="sk-..."
              autocomplete="off"
            />
          </div>

          <!-- Ollama Fields (hidden by default) -->
          <div id="ollamaFields" style="display: none;">
            <div class="input-group">
              <label for="ollamaEndpoint">Endpoint</label>
              <input
                type="text"
                id="ollamaEndpoint"
                placeholder="http://localhost:11434"
                value="${CONFIG.LLM.OLLAMA.DEFAULT_ENDPOINT}"
              />
            </div>
            <div class="input-group">
              <label for="ollamaModel">Model</label>
              <input
                type="text"
                id="ollamaModel"
                placeholder="llama2"
                value="${CONFIG.LLM.OLLAMA.DEFAULT_MODEL}"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Recent Queries (formerly Chat History) -->
      <div class="chat-history">
        <h3>Recent</h3>
        <div class="recent-queries" id="historyList">
          <p class="empty-hint">Your questions will appear here</p>
        </div>
      </div>
    `;
  }

  /**
   * Attach event listeners
   */
  attachEventListeners() {
    // Config toggle
    const configToggle = document.getElementById('configToggle');
    const configContent = document.getElementById('configContent');

    configToggle.addEventListener('click', () => {
      this.isConfigOpen = !this.isConfigOpen;
      configToggle.classList.toggle('active', this.isConfigOpen);
      configContent.classList.toggle('visible', this.isConfigOpen);
    });

    // Provider selection
    const providerButtons = document.querySelectorAll('.segmented-control button');
    providerButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        providerButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.toggleProviderFields(btn.dataset.provider);
        if (this.onProviderChange) {
          this.onProviderChange(btn.dataset.provider);
        }
      });
    });

    // Load button
    const loadBtn = document.getElementById('loadBtn');
    loadBtn.addEventListener('click', () => {
      if (this.onLoadClick) {
        this.onLoadClick();
      }
    });

    // Video URL input - Enter to load
    const videoUrl = document.getElementById('videoUrl');
    videoUrl.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && videoUrl.value.trim()) {
        loadBtn.click();
      }
    });
  }

  /**
   * Toggle provider-specific fields
   */
  toggleProviderFields(provider) {
    const openaiGroup = document.getElementById('openaiKeyGroup');
    const ollamaFields = document.getElementById('ollamaFields');

    if (provider === 'openai') {
      openaiGroup.style.display = 'block';
      ollamaFields.style.display = 'none';
    } else {
      openaiGroup.style.display = 'none';
      ollamaFields.style.display = 'block';
    }
  }

  /**
   * Get current configuration
   */
  getConfig() {
    const activeProvider = document.querySelector('.segmented-control button.active');
    const provider = activeProvider?.dataset.provider || 'openai';
    const videoUrl = document.getElementById('videoUrl').value.trim();

    if (provider === 'openai') {
      return {
        provider,
        videoUrl,
        apiKey: document.getElementById('openaiKey').value.trim()
      };
    } else {
      return {
        provider,
        videoUrl,
        endpoint: document.getElementById('ollamaEndpoint').value.trim() || CONFIG.LLM.OLLAMA.DEFAULT_ENDPOINT,
        model: document.getElementById('ollamaModel').value.trim() || CONFIG.LLM.OLLAMA.DEFAULT_MODEL,
        apiKey: document.getElementById('openaiKey').value.trim() // Still needed for embeddings
      };
    }
  }

  /**
   * Set loading state
   */
  setLoading(loading) {
    const loadBtn = document.getElementById('loadBtn');
    const videoUrl = document.getElementById('videoUrl');

    if (loadBtn) {
      loadBtn.disabled = loading;
      loadBtn.innerHTML = loading
        ? '<span class="loading"></span>'
        : '<span>Load</span>';
    }

    if (videoUrl) {
      videoUrl.disabled = loading;
    }
  }

  /**
   * Add item to history
   */
  addHistoryItem(question, onClick) {
    // Remove from existing if already present
    this.historyItems = this.historyItems.filter(item => item !== question);

    // Add to front
    this.historyItems.unshift(question);

    // Limit history
    if (this.historyItems.length > CONFIG.UI.MAX_HISTORY_ITEMS) {
      this.historyItems.pop();
    }

    this.renderHistory(onClick);
  }

  /**
   * Render history list
   */
  renderHistory(onClick) {
    const historyList = document.getElementById('historyList');

    if (this.historyItems.length === 0) {
      historyList.innerHTML = '<p class="empty-hint">Your questions will appear here</p>';
      return;
    }

    historyList.innerHTML = this.historyItems.map((question, index) => {
      const truncated = question.length > 50 ? question.substring(0, 50) + '…' : question;
      return `
        <button class="query-chip" data-index="${index}" title="${this.escapeHTML(question)}">
          <span class="chip-icon">↩</span>
          <span class="chip-text">${this.escapeHTML(truncated)}</span>
        </button>
      `;
    }).join('');

    // Attach click handlers
    historyList.querySelectorAll('.query-chip').forEach(item => {
      item.addEventListener('click', () => {
        const index = parseInt(item.dataset.index);
        const question = this.historyItems[index];
        if (onClick) {
          onClick(question);
        }
      });
    });
  }

  /**
   * Clear history
   */
  clearHistory() {
    this.historyItems = [];
    this.renderHistory();
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}
