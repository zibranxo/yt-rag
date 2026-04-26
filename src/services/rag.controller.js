/**
 * RAG Controller
 * Main orchestration layer for the RAG pipeline
 */

import { CONFIG, ERRORS, MESSAGES } from '../config/constants.js';
import { youtubeService } from '../services/youtube.service.js';
import { embeddingService } from '../services/embedding.service.js';
import { llmService } from '../services/llm.service.js';
import { storageService } from '../services/storage.service.js';
import { chunkTranscript, mergeChunks } from '../utils/chunking.js';
import { searchVectorStore, buildContext, extractUniqueTimestamps } from '../utils/vectorSearch.js';

class RAGController {
  constructor() {
    this.vectorStore = null;
    this.currentVideoId = null;
    this.conversationHistory = [];
    this.statusCallback = null;
  }

  /**
   * Set status update callback
   */
  setStatusCallback(callback) {
    this.statusCallback = callback;
  }

  /**
   * Update status
   */
  updateStatus(message, active = false) {
    console.log(`📊 Status: ${message}`);
    if (this.statusCallback) {
      this.statusCallback(message, active);
    }
  }

  /**
   * Initialize storage
   */
  async init() {
    await storageService.init();
  }

  /**
   * Load and process YouTube transcript
   */
  async loadTranscript(url, apiKey) {
    try {
      // Extract video ID
      const videoId = youtubeService.extractVideoId(url);
      if (!videoId) {
        throw new Error(ERRORS.INVALID_URL);
      }

      this.currentVideoId = videoId;

      // Check cache first
      this.updateStatus(MESSAGES.LOADING_TRANSCRIPT, true);
      const cached = await storageService.loadVectors(videoId);

      if (cached) {
        this.vectorStore = cached;
        this.updateStatus(`${MESSAGES.READY}: ${cached.chunks.length} chunks loaded from cache`, true);
        return {
          success: true,
          cached: true,
          chunkCount: cached.chunks.length
        };
      }

      // Fetch transcript
      const transcript = await youtubeService.fetchTranscript(videoId);

      // Chunk transcript
      this.updateStatus(MESSAGES.CHUNKING, true);
      let chunks = chunkTranscript(transcript);

      // Merge if too many chunks
      if (chunks.length > 100) {
        chunks = mergeChunks(chunks, 100);
      }

      // Generate embeddings
      this.updateStatus(MESSAGES.GENERATING_EMBEDDINGS, true);
      const chunkTexts = chunks.map(c => c.text);
      const embeddings = await embeddingService.generateEmbeddingsBatch(chunkTexts, apiKey);

      // Store in memory
      this.vectorStore = {
        chunks: chunks,
        embeddings: embeddings
      };

      // Save to cache
      this.updateStatus(MESSAGES.SAVING, true);
      await storageService.saveVectors(videoId, chunks, embeddings);

      this.updateStatus(`${MESSAGES.READY}: ${chunks.length} chunks processed & cached`, true);

      return {
        success: true,
        cached: false,
        chunkCount: chunks.length
      };
    } catch (error) {
      this.updateStatus(`Error: ${error.message}`, false);
      throw error;
    }
  }

  /**
   * Ask a question using RAG
   */
  async askQuestion(question, provider, config) {
    if (!this.vectorStore) {
      throw new Error(ERRORS.NO_TRANSCRIPT_LOADED);
    }

    try {
      // Generate question embedding
      this.updateStatus(MESSAGES.SEARCHING, true);
      const [questionEmbedding] = await embeddingService.generateEmbeddings([question], config.apiKey);

      // Search vector store
      const searchResults = searchVectorStore(questionEmbedding, this.vectorStore);

      if (searchResults.length === 0) {
        throw new Error('No relevant context found for this question');
      }

      // Build context
      const context = buildContext(searchResults);

      // Build messages
      this.updateStatus(MESSAGES.GENERATING_ANSWER, true);
      const messages = [
        {
          role: 'system',
          content: llmService.buildSystemPrompt()
        },
        ...this.conversationHistory,
        {
          role: 'user',
          content: llmService.buildRAGPrompt(context, question)
        }
      ];

      // Get answer from LLM
      const answer = await llmService.call(provider, messages, config);

      // Extract timestamps
      const timestamps = extractUniqueTimestamps(searchResults);

      // Update conversation history
      this.conversationHistory.push(
        { role: 'user', content: question },
        { role: 'assistant', content: answer }
      );

      // Limit conversation history
      if (this.conversationHistory.length > CONFIG.UI.MAX_CONVERSATION_TURNS * 2) {
        this.conversationHistory = this.conversationHistory.slice(-CONFIG.UI.MAX_CONVERSATION_TURNS * 2);
      }

      // Save to storage
      await storageService.saveChatMessage(this.currentVideoId, 'user', question);
      await storageService.saveChatMessage(this.currentVideoId, 'assistant', answer, timestamps);

      this.updateStatus(`${MESSAGES.READY}: ${this.vectorStore.chunks.length} chunks loaded`, true);

      return {
        answer,
        timestamps,
        searchResults: searchResults.map(r => ({
          similarity: r.similarity,
          startTime: r.chunk.startTime,
          preview: r.chunk.text.substring(0, 200) + '...'
        }))
      };
    } catch (error) {
      this.updateStatus(`Error: ${error.message}`, false);
      throw error;
    }
  }

  /**
   * Clear current session
   */
  clearSession() {
    this.vectorStore = null;
    this.currentVideoId = null;
    this.conversationHistory = [];
    this.updateStatus('Session cleared', false);
  }

  /**
   * Get current video ID
   */
  getCurrentVideoId() {
    return this.currentVideoId;
  }

  /**
   * Check if ready
   */
  isReady() {
    return this.vectorStore !== null;
  }
}

export const ragController = new RAGController();
