/**
 * YouTube Service
 * Handles YouTube transcript fetching and video ID extraction
 */

import { CONFIG, ERRORS } from '../config/constants.js';

class YouTubeService {
  /**
   * Extract video ID from YouTube URL
   */
  extractVideoId(url) {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
      /youtube\.com\/embed\/([^&\n?#]+)/,
      /youtube\.com\/v\/([^&\n?#]+)/,
      /youtube\.com\/shorts\/([^&\n?#]+)/
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        console.log(`🎬 Extracted video ID: ${match[1]}`);
        return match[1];
      }
    }

    console.error('❌ Could not extract video ID from URL:', url);
    return null;
  }

  /**
   * Fetch transcript from YouTube video
   */
  async fetchTranscript(videoId) {
    try {
      console.log(`📡 Fetching transcript for video: ${videoId}`);
      
      const url = `${CONFIG.API.TRANSCRIPT}?video_id=${videoId}`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data || !Array.isArray(data) || data.length === 0) {
        throw new Error('Empty or invalid transcript data');
      }

      console.log(`✅ Transcript fetched: ${data.length} entries`);
      return data;
    } catch (error) {
      console.error('❌ Transcript fetch failed:', error);
      throw new Error(`${ERRORS.TRANSCRIPT_FAILED}: ${error.message}`);
    }
  }

  /**
   * Format timestamp in seconds to MM:SS
   */
  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Generate YouTube URL with timestamp
   */
  getTimestampUrl(videoId, seconds) {
    return `https://youtube.com/watch?v=${videoId}&t=${Math.floor(seconds)}s`;
  }
}

export const youtubeService = new YouTubeService();
