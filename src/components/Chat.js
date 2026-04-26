/**
 * Chat Component
 * Handles chat interface and message display
 * Redesigned with minimal, content-first approach
 */

import { youtubeService } from '../services/youtube.service.js';

export class Chat {
  constructor(container, inputContainer, statusContainer) {
    this.container = container;
    this.inputContainer = inputContainer;
    this.statusContainer = statusContainer;
    this.onSendMessage = null;
    this.isEnabled = false;
  }

  /**
   * Initialize chat
   */
  init() {
    this.renderInput();
    this.renderStatus();
    this.showEmptyState();
    this.attachKeyboardShortcuts();
  }

  /**
   * Attach global keyboard shortcuts
   */
  attachKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      // Cmd/Ctrl + K to focus input
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        const input = document.getElementById('questionInput');
        if (input && !input.disabled) {
          e.preventDefault();
          input.focus();
          input.select();
        }
      }

      // Escape to blur
      if (e.key === 'Escape') {
        const input = document.getElementById('questionInput');
        if (input) {
          input.blur();
        }
      }
    });
  }

  /**
   * Render input area
   */
  renderInput() {
    this.inputContainer.innerHTML = `
      <div class="input-wrapper">
        <input
          type="text"
          id="questionInput"
          placeholder="Ask a question... (⌘K to focus)"
          disabled
          autocomplete="off"
        />
        <button class="btn btn-secondary" id="askBtn" disabled>
          <span>Ask</span>
        </button>
      </div>
    `;

    const questionInput = document.getElementById('questionInput');
    const askBtn = document.getElementById('askBtn');

    askBtn.addEventListener('click', () => this.handleSend());

    questionInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter' && !questionInput.disabled) {
        this.handleSend();
      }
    });
  }

  /**
   * Render status indicator
   */
  renderStatus() {
    this.statusContainer.innerHTML = `
      <div class="status-bar">
        <div class="status-indicator" id="statusIndicator"></div>
        <div class="status-text" id="statusText">Awaiting transcript</div>
      </div>
    `;
  }

  /**
   * Handle send message
   */
  handleSend() {
    const input = document.getElementById('questionInput');
    const question = input?.value.trim();

    if (!question || !this.isEnabled) return;

    if (this.onSendMessage) {
      this.onSendMessage(question);
    }

    input.value = '';
  }

  /**
   * Show empty state
   */
  showEmptyState() {
    this.container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607zM10.5 7.5v6m3-3h-3" />
          </svg>
        </div>
        <h2>Ask anything about this video</h2>
        <p class="hint">
          Load a YouTube video to start asking questions. The AI will search through the transcript and provide answers with timestamp references.
        </p>
        <p class="hint">
          Try: <kbd>"What are the main points?"</kbd> or <kbd>"When does the speaker discuss X?"</kbd>
        </p>
      </div>
    `;
  }

  /**
   * Add message to chat
   */
  addMessage(role, content, timestamps = [], videoId = null) {
    // Remove empty state if exists
    const emptyState = this.container.querySelector('.empty-state');
    if (emptyState) {
      emptyState.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;

    if (role === 'user') {
      // User message - compact bubble
      messageDiv.innerHTML = `
        <div class="message-bubble">${this.escapeHTML(content)}</div>
      `;
    } else {
      // Assistant message - full width with structured content
      let timestampHTML = '';
      if (timestamps.length > 0 && videoId) {
        timestampHTML = `
          <div class="timestamp-row">
            ${timestamps.map(t => `
              <a href="${youtubeService.getTimestampUrl(videoId, t)}"
                 target="_blank"
                 rel="noopener noreferrer"
                 class="timestamp-chip">
                ${youtubeService.formatTime(t)}
              </a>
            `).join('')}
          </div>
        `;
      }

      messageDiv.innerHTML = `
        <div class="answer-content">
          <p>${this.escapeHTML(content).replace(/\n/g, '</p><p>')}</p>
          ${timestampHTML}
        </div>
      `;
    }

    this.container.appendChild(messageDiv);
    this.scrollToBottom();
  }

  /**
   * Update status
   */
  updateStatus(text, active = false) {
    const statusText = document.getElementById('statusText');
    const statusIndicator = document.getElementById('statusIndicator');

    if (statusText) {
      statusText.textContent = text;
      statusText.classList.toggle('active', active);
    }

    if (statusIndicator) {
      statusIndicator.classList.toggle('active', active);
    }
  }

  /**
   * Set enabled state
   */
  setEnabled(enabled) {
    this.isEnabled = enabled;
    const questionInput = document.getElementById('questionInput');
    const askBtn = document.getElementById('askBtn');

    if (questionInput) questionInput.disabled = !enabled;
    if (askBtn) askBtn.disabled = !enabled;

    if (enabled && questionInput) {
      questionInput.focus();
    }
  }

  /**
   * Set loading state for input
   */
  setInputLoading(loading) {
    const questionInput = document.getElementById('questionInput');
    const askBtn = document.getElementById('askBtn');

    if (questionInput) questionInput.disabled = loading;
    if (askBtn) {
      askBtn.disabled = loading;
      askBtn.innerHTML = loading
        ? '<span class="loading"></span>'
        : '<span>Ask</span>';
    }
  }

  /**
   * Scroll to bottom
   */
  scrollToBottom() {
    this.container.scrollTop = this.container.scrollHeight;
  }

  /**
   * Clear chat
   */
  clear() {
    this.showEmptyState();
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Show error message
   */
  showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>${this.escapeHTML(message)}</span>
    `;

    this.container.insertBefore(errorDiv, this.container.firstChild);

    setTimeout(() => {
      errorDiv.remove();
    }, 5000);
  }
}
