/**
 * IndexedDB Service
 * Handles all persistent storage operations
 */

import { CONFIG, ERRORS } from '../config/constants.js';

class StorageService {
  constructor() {
    this.db = null;
    this.initialized = false;
  }

  /**
   * Initialize the IndexedDB database
   */
  async init() {
    if (this.initialized) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(CONFIG.STORAGE.DB_NAME, CONFIG.STORAGE.DB_VERSION);

      request.onerror = () => reject(new Error(ERRORS.STORAGE_FAILED));
      
      request.onsuccess = () => {
        this.db = request.result;
        this.initialized = true;
        console.log('📦 IndexedDB initialized successfully');
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Vectors store
        if (!db.objectStoreNames.contains(CONFIG.STORAGE.STORES.VECTORS)) {
          db.createObjectStore(CONFIG.STORAGE.STORES.VECTORS, {
            keyPath: 'id',
            autoIncrement: true
          });
        }

        // Metadata store
        if (!db.objectStoreNames.contains(CONFIG.STORAGE.STORES.METADATA)) {
          db.createObjectStore(CONFIG.STORAGE.STORES.METADATA, {
            keyPath: 'key'
          });
        }

        // Chat history store
        if (!db.objectStoreNames.contains(CONFIG.STORAGE.STORES.CHAT_HISTORY)) {
          const chatStore = db.createObjectStore(CONFIG.STORAGE.STORES.CHAT_HISTORY, {
            keyPath: 'id',
            autoIncrement: true
          });
          chatStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
    });
  }

  /**
   * Save vector embeddings to IndexedDB
   */
  async saveVectors(videoId, chunks, embeddings) {
    if (!this.initialized) await this.init();

    const tx = this.db.transaction(
      [CONFIG.STORAGE.STORES.VECTORS, CONFIG.STORAGE.STORES.METADATA],
      'readwrite'
    );

    try {
      // Clear existing vectors
      await tx.objectStore(CONFIG.STORAGE.STORES.VECTORS).clear();
      await tx.objectStore(CONFIG.STORAGE.STORES.METADATA).clear();

      // Save vectors
      const vectorStore = tx.objectStore(CONFIG.STORAGE.STORES.VECTORS);
      for (let i = 0; i < chunks.length; i++) {
        await vectorStore.add({
          chunk: chunks[i],
          embedding: Array.from(embeddings[i])
        });
      }

      // Save metadata
      await tx.objectStore(CONFIG.STORAGE.STORES.METADATA).add({
        key: 'currentVideo',
        videoId: videoId,
        timestamp: Date.now(),
        chunkCount: chunks.length
      });

      await tx.complete;
      console.log(`✅ Saved ${chunks.length} vectors for video ${videoId}`);
      return true;
    } catch (error) {
      console.error('❌ Error saving vectors:', error);
      throw new Error(ERRORS.STORAGE_FAILED);
    }
  }

  /**
   * Load vectors from IndexedDB
   */
  async loadVectors(videoId) {
    if (!this.initialized) await this.init();

    try {
      const tx = this.db.transaction(
        [CONFIG.STORAGE.STORES.VECTORS, CONFIG.STORAGE.STORES.METADATA],
        'readonly'
      );

      // Check metadata
      const metadata = await tx.objectStore(CONFIG.STORAGE.STORES.METADATA).get('currentVideo');
      
      if (!metadata || metadata.videoId !== videoId) {
        console.log('📭 No cached vectors found for this video');
        return null;
      }

      // Load vectors
      const vectors = await tx.objectStore(CONFIG.STORAGE.STORES.VECTORS).getAll();

      if (vectors.length === 0) return null;

      console.log(`📦 Loaded ${vectors.length} cached vectors`);

      return {
        chunks: vectors.map(v => v.chunk),
        embeddings: vectors.map(v => new Float32Array(v.embedding))
      };
    } catch (error) {
      console.error('❌ Error loading vectors:', error);
      return null;
    }
  }

  /**
   * Save chat message to history
   */
  async saveChatMessage(videoId, role, content, timestamps = []) {
    if (!this.initialized) await this.init();

    try {
      const tx = this.db.transaction(CONFIG.STORAGE.STORES.CHAT_HISTORY, 'readwrite');
      await tx.objectStore(CONFIG.STORAGE.STORES.CHAT_HISTORY).add({
        videoId,
        role,
        content,
        timestamps,
        timestamp: Date.now()
      });
      await tx.complete;
    } catch (error) {
      console.error('❌ Error saving chat message:', error);
    }
  }

  /**
   * Load chat history for a video
   */
  async loadChatHistory(videoId) {
    if (!this.initialized) await this.init();

    try {
      const tx = this.db.transaction(CONFIG.STORAGE.STORES.CHAT_HISTORY, 'readonly');
      const store = tx.objectStore(CONFIG.STORAGE.STORES.CHAT_HISTORY);
      const all = await store.getAll();

      return all
        .filter(msg => msg.videoId === videoId)
        .sort((a, b) => a.timestamp - b.timestamp);
    } catch (error) {
      console.error('❌ Error loading chat history:', error);
      return [];
    }
  }

  /**
   * Clear all data
   */
  async clearAll() {
    if (!this.initialized) await this.init();

    try {
      const tx = this.db.transaction(
        [CONFIG.STORAGE.STORES.VECTORS, CONFIG.STORAGE.STORES.METADATA, CONFIG.STORAGE.STORES.CHAT_HISTORY],
        'readwrite'
      );

      await tx.objectStore(CONFIG.STORAGE.STORES.VECTORS).clear();
      await tx.objectStore(CONFIG.STORAGE.STORES.METADATA).clear();
      await tx.objectStore(CONFIG.STORAGE.STORES.CHAT_HISTORY).clear();

      await tx.complete;
      console.log('🗑️ All data cleared');
    } catch (error) {
      console.error('❌ Error clearing data:', error);
      throw new Error(ERRORS.STORAGE_FAILED);
    }
  }
}

// Singleton instance
export const storageService = new StorageService();
