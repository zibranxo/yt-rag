# YTRAG - YouTube RAG Chatbot

A production-grade RAG (Retrieval-Augmented Generation) chatbot for YouTube transcripts with support for both OpenAI and locally-hosted Ollama models.

![YTRAG Interface](docs/screenshot.png)

## 🎯 Features

- **Dual LLM Support**: Use OpenAI API or locally-hosted Ollama
- **Semantic Search**: OpenAI embeddings with cosine similarity
- **Persistent Storage**: IndexedDB for caching vectors across sessions
- **Chat History**: Track previous questions with sidebar
- **Timestamp Links**: Click timestamps to jump to video moments
- **Modular Architecture**: Clean separation of concerns
- **Cyberpunk UI**: Distinctive terminal-inspired aesthetic

## 🏗️ Architecture

```
ytrag-project/
├── src/
│   ├── components/        # UI components
│   │   ├── Sidebar.js     # Configuration & history
│   │   └── Chat.js        # Chat interface
│   ├── services/          # Business logic
│   │   ├── storage.service.js      # IndexedDB operations
│   │   ├── youtube.service.js      # Transcript fetching
│   │   ├── embedding.service.js    # OpenAI embeddings
│   │   ├── llm.service.js          # LLM API calls
│   │   └── rag.controller.js       # Main orchestration
│   ├── utils/             # Utilities
│   │   ├── chunking.js    # Transcript chunking
│   │   └── vectorSearch.js # Vector search operations
│   ├── config/            # Configuration
│   │   └── constants.js   # App constants
│   ├── styles/            # Stylesheets
│   │   └── main.css       # Main styles
│   └── index.js           # Application entry point
├── index.html             # Main HTML
├── package.json           # Dependencies
├── vite.config.js         # Build config
└── README.md              # Documentation
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ (for development server)
- OpenAI API key (for embeddings and optionally LLM)
- Ollama installed locally (optional, for local LLM)

### Installation

1. **Clone or extract the project**
   ```bash
   cd ytrag-project
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run development server**
   ```bash
   npm run dev
   ```

   The app will open at `http://localhost:3000`

### Production Build

```bash
npm run build
```

The built files will be in the `dist/` directory.

## 📖 Usage

### Basic Workflow

1. **Configure LLM Provider**
   - Select **OpenAI** or **Ollama** from the sidebar
   - For OpenAI: Enter your API key
   - For Ollama: Enter endpoint (default: `http://localhost:11434`) and model name

2. **Load YouTube Video**
   - Paste any YouTube URL
   - Click "Load & Process"
   - Wait for transcript to be fetched and processed
   - Vectors are cached in IndexedDB for future sessions

3. **Ask Questions**
   - Type your question in the input field
   - Click "Ask" or press Enter
   - AI will search the transcript and provide contextual answers
   - Click timestamp links to jump to specific moments in the video

### LLM Provider Setup

#### OpenAI

```javascript
// API Key required for both embeddings and chat
Provider: OpenAI
API Key: sk-...
```

#### Ollama

```javascript
// Make sure Ollama is running locally
Provider: Ollama
Endpoint: http://localhost:11434
Model: llama2  // or llama3, mistral, etc.

// Note: OpenAI API key still required for embeddings
```

To install and run Ollama:

```bash
# Install Ollama
curl https://ollama.ai/install.sh | sh

# Pull a model
ollama pull llama2

# Run Ollama (it runs on 11434 by default)
ollama serve
```

## ⚙️ Configuration

All configuration is centralized in `src/config/constants.js`:

```javascript
export const CONFIG = {
  EMBEDDING: {
    MODEL: 'text-embedding-3-small',
    DIMENSIONS: 1536
  },
  CHUNKING: {
    TARGET_TOKENS: 1000,  // ~1000 tokens per chunk
    CHARS_PER_TOKEN: 4,
    OVERLAP: 100
  },
  SEARCH: {
    TOP_K: 3,  // Number of relevant chunks to retrieve
    SIMILARITY_THRESHOLD: 0.5
  },
  // ... more settings
};
```

## 🔧 Technical Details

### RAG Pipeline

1. **Transcript Fetching**: YouTube transcript API via proxy
2. **Chunking**: Split into ~1000 token chunks with 100 char overlap
3. **Embedding**: OpenAI `text-embedding-3-small` model
4. **Storage**: IndexedDB for persistent vector cache
5. **Search**: Cosine similarity on query embedding
6. **Generation**: Top-K chunks sent to LLM with context

### Vector Storage

Vectors are persisted in IndexedDB with three object stores:

- `vectors`: Chunk text and embeddings
- `metadata`: Video ID and timestamp
- `chat_history`: Previous conversations

Cache is automatically loaded when you reload the same video.

### Error Handling

All services implement comprehensive error handling:

```javascript
try {
  const result = await service.operation();
} catch (error) {
  console.error('❌ Operation failed:', error);
  throw new Error(`${ERRORS.OPERATION_FAILED}: ${error.message}`);
}
```

## 🎨 UI Design

The interface uses a **cyberpunk terminal aesthetic** with:

- **Orbitron** font for headers (geometric, futuristic)
- **JetBrains Mono** for body text (coding terminal feel)
- **Neon green** (`#00ff88`) and **hot pink** (`#ff0080`) accent colors
- **Scanline overlay** for CRT monitor effect
- **Smooth animations** on all interactions

## 📊 Performance

- **Embedding cache**: Vectors persist across sessions
- **Batch processing**: Embeddings generated in batches
- **Rate limiting**: Delays between API calls to avoid limits
- **Efficient search**: Fast cosine similarity calculations

## 🛠️ Development

### Project Structure

- **Components**: Pure UI components with event callbacks
- **Services**: Business logic and API interactions
- **Utils**: Reusable utility functions
- **Config**: Centralized configuration

### Code Style

```bash
# Lint code
npm run lint

# Format code
npm run format
```

## 🐛 Troubleshooting

### "Failed to fetch transcript"

- Check if the YouTube URL is valid
- Some videos may not have transcripts available
- Try a different video

### "Failed to generate embeddings"

- Verify your OpenAI API key is correct
- Check if you have API credits remaining
- Ensure your key has access to the embeddings endpoint

### "Ollama connection failed"

- Make sure Ollama is running: `ollama serve`
- Check the endpoint URL (default: `http://localhost:11434`)
- Verify the model is installed: `ollama list`

### IndexedDB errors

- Clear browser cache and reload
- Check browser console for specific errors
- Try a different browser (Chrome/Edge recommended)

## 📝 License

MIT License - See LICENSE file for details

## 🤝 Contributing

Contributions welcome! Please follow the existing code style and architecture patterns.

## 📧 Support

For issues and questions, please check the troubleshooting section or review the code comments.

---

**Built with 💚 and cyberpunk aesthetics**
