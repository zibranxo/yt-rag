/**
 * Embedding Service
 * Handles text embedding generation using OpenAI API
 */

import { CONFIG, ERRORS } from '../config/constants.js';

class EmbeddingService {
  /**
   * Generate embeddings for text chunks using OpenAI
   */
  async generateEmbeddings(texts, apiKey) {
    try {
      console.log(`🔢 Generating embeddings for ${texts.length} chunks...`);
      
      const response = await fetch(CONFIG.API.OPENAI_EMBEDDINGS, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: CONFIG.EMBEDDING.MODEL,
          input: texts
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || response.statusText);
      }

      const data = await response.json();
      const embeddings = data.data.map(d => new Float32Array(d.embedding));
      
      console.log(`✅ Generated ${embeddings.length} embeddings`);
      return embeddings;
    } catch (error) {
      console.error('❌ Embedding generation failed:', error);
      throw new Error(`${ERRORS.EMBEDDING_FAILED}: ${error.message}`);
    }
  }

  /**
   * Generate embeddings in batches to avoid rate limits
   */
  async generateEmbeddingsBatch(texts, apiKey, batchSize = CONFIG.EMBEDDING.BATCH_SIZE) {
    const batches = [];
    for (let i = 0; i < texts.length; i += batchSize) {
      batches.push(texts.slice(i, i + batchSize));
    }

    console.log(`📦 Processing ${batches.length} batches of embeddings...`);

    const results = [];
    for (let i = 0; i < batches.length; i++) {
      console.log(`⏳ Batch ${i + 1}/${batches.length}...`);
      const embeddings = await this.generateEmbeddings(batches[i], apiKey);
      results.push(...embeddings);
      
      // Small delay to avoid rate limits
      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }

    return results;
  }

  /**
   * Calculate cosine similarity between two vectors
   */
  cosineSimilarity(a, b) {
    if (a.length !== b.length) {
      throw new Error('Vectors must have the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}

export const embeddingService = new EmbeddingService();
