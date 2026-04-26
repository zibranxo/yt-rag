/**
 * Main Application
 * Entry point and application initialization
 */

import { ragController } from './services/rag.controller.js';
import { Sidebar } from './components/Sidebar.js';
import { Chat } from './components/Chat.js';
import { ERRORS } from './config/constants.js';

class App {
  constructor() {
    this.sidebar = null;
    this.chat = null;
  }

  /**
   * Initialize application
   */
  async init() {
    console.log('🚀 Initializing YTRAG application...');

    // Initialize RAG controller
    await ragController.init();

    // Initialize UI components
    this.initComponents();

    // Set up event handlers
    this.setupEventHandlers();

    console.log('✅ Application initialized');
  }

  /**
   * Initialize UI components
   */
  initComponents() {
    // Initialize sidebar
    this.sidebar = new Sidebar(document.getElementById('sidebar'));
    this.sidebar.init();

    // Initialize chat
    this.chat = new Chat(
      document.getElementById('chatContainer'),
      document.getElementById('inputArea'),
      document.querySelector('.main')
    );
    this.chat.init();
  }

  /**
   * Set up event handlers
   */
  setupEventHandlers() {
    // Sidebar load button
    this.sidebar.onLoadClick = async () => {
      await this.handleLoadTranscript();
    };

    // Chat send message
    this.chat.onSendMessage = async (question) => {
      await this.handleAskQuestion(question);
    };

    // Status updates from RAG controller
    ragController.setStatusCallback((message, active) => {
      this.chat.updateStatus(message, active);
    });
  }

  /**
   * Handle load transcript
   */
  async handleLoadTranscript() {
    try {
      const config = this.sidebar.getConfig();

      // Validate inputs
      if (!config.videoUrl) {
        this.chat.showError('Please enter a YouTube URL');
        return;
      }

      if (!config.apiKey) {
        this.chat.showError(ERRORS.NO_API_KEY);
        return;
      }

      // Set loading state
      this.sidebar.setLoading(true);
      this.chat.setEnabled(false);

      // Load transcript
      const result = await ragController.loadTranscript(config.videoUrl, config.apiKey);

      // Success
      this.chat.setEnabled(true);
      
      if (result.cached) {
        console.log('📦 Used cached vectors');
      } else {
        console.log('🆕 Generated new vectors');
      }

    } catch (error) {
      console.error('❌ Load failed:', error);
      this.chat.showError(error.message);
    } finally {
      this.sidebar.setLoading(false);
    }
  }

  /**
   * Handle ask question
   */
  async handleAskQuestion(question) {
    try {
      const config = this.sidebar.getConfig();

      // Validate
      if (!ragController.isReady()) {
        this.chat.showError(ERRORS.NO_TRANSCRIPT_LOADED);
        return;
      }

      // Add user message
      this.chat.addMessage('user', question);
      this.sidebar.addHistoryItem(question, (q) => {
        document.getElementById('questionInput').value = q;
        document.getElementById('questionInput').focus();
      });

      // Set loading
      this.chat.setInputLoading(true);

      // Build LLM config
      const llmConfig = config.provider === 'openai'
        ? { apiKey: config.apiKey }
        : { endpoint: config.endpoint, model: config.model };

      // For Ollama, we still need OpenAI key for embeddings
      if (config.provider === 'ollama') {
        llmConfig.apiKey = config.apiKey; // Used for embeddings
      }

      // Get answer
      const result = await ragController.askQuestion(
        question,
        config.provider,
        llmConfig
      );

      // Add assistant message
      this.chat.addMessage(
        'assistant',
        result.answer,
        result.timestamps,
        ragController.getCurrentVideoId()
      );

    } catch (error) {
      console.error('❌ Question failed:', error);
      this.chat.showError(error.message);
      this.chat.addMessage('assistant', `Error: ${error.message}`);
    } finally {
      this.chat.setInputLoading(false);
    }
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
  const app = new App();
  await app.init();
});
