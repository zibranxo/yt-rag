/**
 * Chunking Utilities
 * Handles transcript chunking for embedding generation
 */

import { CONFIG } from '../config/constants.js';
import { youtubeService } from '../services/youtube.service.js';

/**
 * Chunk transcript into segments of approximately target size
 */
export function chunkTranscript(transcript) {
  const chunks = [];
  const targetChars = CONFIG.CHUNKING.TARGET_TOKENS * CONFIG.CHUNKING.CHARS_PER_TOKEN;
  const overlap = CONFIG.CHUNKING.OVERLAP;

  let currentChunk = '';
  let currentStart = 0;
  let currentEntries = [];

  for (const entry of transcript) {
    const text = `[${youtubeService.formatTime(entry.start)}] ${entry.text}\n`;

    if (currentChunk.length + text.length > targetChars && currentChunk.length > 0) {
      // Save current chunk
      chunks.push({
        text: currentChunk.trim(),
        startTime: currentStart,
        endTime: entry.start,
        entries: currentEntries
      });

      // Start new chunk with overlap
      const overlapText = currentChunk.slice(-overlap);
      currentChunk = overlapText + text;
      currentStart = entry.start;
      currentEntries = [entry];
    } else {
      if (currentChunk.length === 0) {
        currentStart = entry.start;
      }
      currentChunk += text;
      currentEntries.push(entry);
    }
  }

  // Add final chunk
  if (currentChunk.length > 0) {
    chunks.push({
      text: currentChunk.trim(),
      startTime: currentStart,
      endTime: transcript[transcript.length - 1].start,
      entries: currentEntries
    });
  }

  console.log(`📝 Created ${chunks.length} chunks from transcript`);
  console.log(`📊 Average chunk size: ${Math.round(chunks.reduce((sum, c) => sum + c.text.length, 0) / chunks.length)} chars`);

  return chunks;
}

/**
 * Extract timestamps from a chunk
 */
export function extractTimestamps(chunk) {
  if (!chunk.entries || chunk.entries.length === 0) {
    return [chunk.startTime];
  }

  // Return timestamps from the chunk entries (first, middle, last)
  const timestamps = [];
  timestamps.push(chunk.entries[0].start);
  
  if (chunk.entries.length > 2) {
    const midIndex = Math.floor(chunk.entries.length / 2);
    timestamps.push(chunk.entries[midIndex].start);
  }
  
  if (chunk.entries.length > 1) {
    timestamps.push(chunk.entries[chunk.entries.length - 1].start);
  }

  return [...new Set(timestamps)]; // Remove duplicates
}

/**
 * Merge overlapping chunks if needed
 */
export function mergeChunks(chunks, maxChunks = 100) {
  if (chunks.length <= maxChunks) {
    return chunks;
  }

  console.log(`⚠️ Too many chunks (${chunks.length}), merging to ${maxChunks}...`);

  const merged = [];
  const chunkSize = Math.ceil(chunks.length / maxChunks);

  for (let i = 0; i < chunks.length; i += chunkSize) {
    const group = chunks.slice(i, i + chunkSize);
    
    merged.push({
      text: group.map(c => c.text).join('\n\n'),
      startTime: group[0].startTime,
      endTime: group[group.length - 1].endTime,
      entries: group.flatMap(c => c.entries)
    });
  }

  console.log(`✅ Merged to ${merged.length} chunks`);
  return merged;
}
