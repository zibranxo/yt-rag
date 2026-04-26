/**
 * LLM Service
 * Handles communication with OpenAI and Ollama LLMs
 */

import { CONFIG, ERRORS } from '../config/constants.js';

class LLMService {
  /**
   * Call OpenAI Chat API
   */
  async callOpenAI(messages, apiKey, options = {}) {
    try {
      console.log('🤖 Calling OpenAI API...');
      
      const response = await fetch(CONFIG.API.OPENAI_CHAT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: options.model || CONFIG.LLM.OPENAI.MODEL,
          messages: messages,
          max_tokens: options.maxTokens || CONFIG.LLM.OPENAI.MAX_TOKENS,
          temperature: options.temperature || CONFIG.LLM.OPENAI.TEMPERATURE
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || response.statusText);
      }

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      console.log('✅ OpenAI response received');
      return content;
    } catch (error) {
      console.error('❌ OpenAI API call failed:', error);
      throw new Error(`${ERRORS.LLM_FAILED}: ${error.message}`);
    }
  }

  /**
   * Call Ollama API
   */
  async callOllama(messages, endpoint, model, options = {}) {
    try {
      console.log(`🤖 Calling Ollama (${model}) at ${endpoint}...`);
      
      const url = `${endpoint}/api/chat`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), CONFIG.LLM.OLLAMA.TIMEOUT);

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: model,
          messages: messages,
          stream: false,
          options: {
            temperature: options.temperature || CONFIG.LLM.OPENAI.TEMPERATURE,
            num_predict: options.maxTokens || CONFIG.LLM.OPENAI.MAX_TOKENS
          }
        }),
        signal: controller.signal
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.message?.content;

      if (!content) {
        throw new Error('Invalid response from Ollama');
      }

      console.log('✅ Ollama response received');
      return content;
    } catch (error) {
      console.error('❌ Ollama API call failed:', error);
      
      if (error.name === 'AbortError') {
        throw new Error(`${ERRORS.LLM_FAILED}: Request timeout`);
      }
      
      throw new Error(`${ERRORS.LLM_FAILED}: ${error.message}`);
    }
  }

  /**
   * Call the appropriate LLM based on provider
   */
  async call(provider, messages, config, options = {}) {
    if (provider === 'openai') {
      return this.callOpenAI(messages, config.apiKey, options);
    } else if (provider === 'ollama') {
      return this.callOllama(messages, config.endpoint, config.model, options);
    } else {
      throw new Error(`Unknown LLM provider: ${provider}`);
    }
  }

  /**
   * Build system prompt for RAG
   */
  buildSystemPrompt() {
    return `You are a helpful assistant that answers questions about YouTube video transcripts. 
Use the provided context to answer questions accurately and concisely.
If you reference specific information, mention which part of the video it comes from.
If the answer cannot be found in the context, say so clearly.
Keep your responses focused and informative.`;
  }

  /**
   * Build RAG prompt with context
   */
  buildRAGPrompt(context, question) {
    return `Context from video transcript:

${context}

Question: ${question}

Please answer the question based on the context provided above. Be specific and reference relevant parts of the transcript when appropriate.`;
  }
}

export const llmService = new LLMService();
