/**
 * Vector Search Utilities
 * Handles semantic search operations on vector embeddings
 */

import { CONFIG } from '../config/constants.js';
import { embeddingService } from '../services/embedding.service.js';

/**
 * Search vector store for relevant chunks
 */
export function searchVectorStore(queryEmbedding, vectorStore, topK = CONFIG.SEARCH.TOP_K) {
  if (!vectorStore || !vectorStore.embeddings || vectorStore.embeddings.length === 0) {
    throw new Error('Vector store is empty');
  }

  console.log(`🔍 Searching ${vectorStore.embeddings.length} vectors for top ${topK} matches...`);

  // Calculate similarities
  const similarities = vectorStore.embeddings.map((embedding, idx) => ({
    index: idx,
    similarity: embeddingService.cosineSimilarity(queryEmbedding, embedding),
    chunk: vectorStore.chunks[idx]
  }));

  // Sort by similarity (descending)
  similarities.sort((a, b) => b.similarity - a.similarity);

  // Apply threshold and take top K
  const results = similarities
    .filter(s => s.similarity >= CONFIG.SEARCH.SIMILARITY_THRESHOLD)
    .slice(0, topK);

  console.log(`✅ Found ${results.length} relevant chunks`);
  results.forEach((r, i) => {
    console.log(`  ${i + 1}. Similarity: ${r.similarity.toFixed(3)} | Start: ${r.chunk.startTime}s`);
  });

  return results;
}

/**
 * Build context string from search results
 */
export function buildContext(searchResults) {
  return searchResults
    .map((result, index) => {
      const chunkNumber = index + 1;
      const similarity = (result.similarity * 100).toFixed(1);
      return `[Chunk ${chunkNumber} - Relevance: ${similarity}%]\n${result.chunk.text}`;
    })
    .join('\n\n---\n\n');
}

/**
 * Extract unique timestamps from search results
 */
export function extractUniqueTimestamps(searchResults) {
  const timestamps = new Set();

  for (const result of searchResults) {
    // Add start time
    timestamps.add(result.chunk.startTime);

    // Add entry timestamps if available
    if (result.chunk.entries && result.chunk.entries.length > 0) {
      result.chunk.entries.forEach(entry => timestamps.add(entry.start));
    }
  }

  // Sort and return
  return Array.from(timestamps).sort((a, b) => a - b);
}

/**
 * Re-rank results using a more sophisticated algorithm
 */
export function reRankResults(results, query) {
  // Simple re-ranking based on keyword presence
  const queryWords = query.toLowerCase().split(/\s+/).filter(w => w.length > 3);

  return results.map(result => {
    const text = result.chunk.text.toLowerCase();
    const keywordMatches = queryWords.filter(word => text.includes(word)).length;
    const keywordBoost = keywordMatches * 0.1;

    return {
      ...result,
      rerankedScore: Math.min(1.0, result.similarity + keywordBoost),
      keywordMatches
    };
  }).sort((a, b) => b.rerankedScore - a.rerankedScore);
}
