/**
 * Application Configuration
 * Centralized configuration for the RAG chatbot
 */

export const CONFIG = {
  // Embedding settings
  EMBEDDING: {
    MODEL: 'text-embedding-3-small',
    DIMENSIONS: 1536,
    BATCH_SIZE: 100
  },

  // Chunking settings
  CHUNKING: {
    TARGET_TOKENS: 1000,
    CHARS_PER_TOKEN: 4,
    OVERLAP: 100 // characters overlap between chunks
  },

  // Vector search settings
  SEARCH: {
    TOP_K: 3,
    SIMILARITY_THRESHOLD: 0.5
  },

  // LLM settings
  LLM: {
    OPENAI: {
      MODEL: 'gpt-4o-mini',
      MAX_TOKENS: 1500,
      TEMPERATURE: 0.7
    },
    OLLAMA: {
      DEFAULT_MODEL: 'llama2',
      DEFAULT_ENDPOINT: 'http://localhost:11434',
      TIMEOUT: 30000
    }
  },

  // Storage settings
  STORAGE: {
    DB_NAME: 'ytrag_db',
    DB_VERSION: 1,
    STORES: {
      VECTORS: 'vectors',
      METADATA: 'metadata',
      CHAT_HISTORY: 'chat_history'
    }
  },

  // API endpoints
  API: {
    TRANSCRIPT: 'https://deserving-growth-production.up.railway.app/transcript',
    OPENAI_EMBEDDINGS: 'https://api.openai.com/v1/embeddings',
    OPENAI_CHAT: 'https://api.openai.com/v1/chat/completions'
  },

  // UI settings
  UI: {
    MAX_HISTORY_ITEMS: 20,
    MAX_CONVERSATION_TURNS: 10,
    ANIMATION_DURATION: 300
  }
};

export const ERRORS = {
  INVALID_URL: 'Invalid YouTube URL',
  NO_API_KEY: 'Please enter your OpenAI API key',
  TRANSCRIPT_FAILED: 'Failed to fetch transcript',
  EMBEDDING_FAILED: 'Failed to generate embeddings',
  LLM_FAILED: 'Failed to get response from LLM',
  STORAGE_FAILED: 'Failed to access local storage',
  NO_TRANSCRIPT_LOADED: 'Please load a transcript first'
};

export const MESSAGES = {
  READY: 'Ready to answer questions',
  LOADING_TRANSCRIPT: 'Fetching transcript...',
  CHUNKING: 'Chunking transcript...',
  GENERATING_EMBEDDINGS: 'Generating embeddings...',
  SAVING: 'Saving to cache...',
  SEARCHING: 'Searching transcript...',
  GENERATING_ANSWER: 'Generating answer...'
};
