# ChromaDB Integration Setup Guide

This guide will help you set up ChromaDB integration with the Deepgram Voice Agent demo.

## Prerequisites

1. **ChromaDB Server**: You need a running ChromaDB instance
2. **OpenAI API Key**: For generating embeddings
3. **Node.js**: Version 16 or higher

## Installation Steps

### 1. Install Dependencies

The required dependencies have already been installed:
```bash
npm install chromadb openai
```

### 2. Set Up Environment Variables

Create or update your `.env.local` file with the following variables:

```bash
# Deepgram API Key (existing)
DEEPGRAM_API_KEY="your_deepgram_api_key"

# ChromaDB Configuration
CHROMADB_HOST="localhost"
CHROMADB_PORT="8000"
CHROMADB_COLLECTION_NAME="voice_agent_data"

# OpenAI Configuration (for embeddings)
OPENAI_API_KEY="your_openai_api_key"

# Embedding Model Configuration
EMBEDDING_MODEL="text-embedding-ada-002"
```

### 3. Set Up ChromaDB Server

#### Option A: Local ChromaDB Server

1. **Install ChromaDB** (if not already installed):
   ```bash
   pip install chromadb
   ```

2. **Start ChromaDB Server**:
   ```bash
   chroma run --host localhost --port 8000
   ```

#### Option B: Docker ChromaDB

1. **Pull ChromaDB Docker image**:
   ```bash
   docker pull chromadb/chroma:latest
   ```

2. **Run ChromaDB container**:
   ```bash
   docker run -p 8000:8000 chromadb/chroma:latest
   ```

#### Option C: ChromaDB Cloud

1. Go to [ChromaDB Cloud](https://cloud.chromadb.com/)
2. Create an account and get your API key
3. Update your environment variables:
   ```bash
   CHROMADB_HOST="api.chromadb.com"
   CHROMADB_PORT="443"
   CHROMADB_API_KEY="your_chromadb_cloud_api_key"
   ```

### 4. Verify Installation

1. **Start your Next.js development server**:
   ```bash
   npm run dev
   ```

2. **Check ChromaDB Health**:
   - Visit: `http://localhost:3001/agent/api/chroma/health`
   - You should see a JSON response with `"status": "healthy"`

3. **Check the Status Component**:
   - Look for the ChromaDB Status component in the bottom-right corner
   - It should show "Connected" with a green indicator

## Features Implemented

### 1. Core ChromaDB Operations
- ✅ Database connection and health checks
- ✅ Collection management (create, get, delete)
- ✅ Document storage and retrieval
- ✅ Vector similarity search

### 2. Embedding Generation
- ✅ OpenAI embeddings integration
- ✅ Text normalization and preprocessing
- ✅ Batch processing for large datasets
- ✅ Cosine similarity calculations

### 3. Context Retrieval
- ✅ Semantic search across documents
- ✅ Conversation history storage
- ✅ Multi-collection search
- ✅ Context summarization for AI responses

### 4. API Endpoints
- ✅ Health check: `GET /api/chroma/health`
- ✅ Search: `POST /api/chroma/search`
- ✅ Store: `POST /api/chroma/store`

### 5. React Integration
- ✅ ChromaDB Context Provider
- ✅ Status monitoring component
- ✅ Error handling and reconnection logic

## Usage Examples

### 1. Store a Document

```javascript
// Store a knowledge base document
const response = await fetch('/agent/api/chroma/store', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'document',
    data: {
      id: 'faq_001',
      content: 'Deepgram provides real-time speech recognition APIs.',
      metadata: { category: 'faq', topic: 'speech-recognition' }
    }
  })
});
```

### 2. Search for Context

```javascript
// Search for relevant information
const response = await fetch('/agent/api/chroma/search', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: 'How does speech recognition work?',
    userId: 'user_123',
    includeHistory: true
  })
});
```

### 3. Store Conversation

```javascript
// Store a conversation exchange
const response = await fetch('/agent/api/chroma/store', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    type: 'conversation',
    data: {
      userId: 'user_123',
      message: 'What is Deepgram?',
      response: 'Deepgram is a speech recognition company.',
      metadata: { timestamp: new Date().toISOString() }
    }
  })
});
```

## Integration with Voice Agent

The ChromaDB integration enhances the voice agent by:

1. **Context-Aware Responses**: The agent can access relevant information from stored documents
2. **Conversation Memory**: Previous interactions are stored and can be referenced
3. **Personalization**: User-specific data can be stored and retrieved
4. **Knowledge Base**: FAQ and documentation can be embedded for better responses

## Troubleshooting

### Common Issues

1. **ChromaDB Connection Failed**
   - Ensure ChromaDB server is running
   - Check host and port configuration
   - Verify firewall settings

2. **OpenAI API Errors**
   - Verify your OpenAI API key is valid
   - Check API key permissions
   - Ensure you have sufficient credits

3. **Embedding Generation Fails**
   - Check OpenAI API key configuration
   - Verify the embedding model name
   - Check rate limits

4. **Search Returns No Results**
   - Ensure documents are properly stored
   - Check similarity threshold settings
   - Verify collection names

### Debug Commands

```bash
# Check ChromaDB server status
curl http://localhost:8000/api/v1/heartbeat

# Test health endpoint
curl http://localhost:3001/agent/api/chroma/health

# List collections
curl http://localhost:8000/api/v1/collections
```

## Next Steps

1. **Add Sample Data**: Populate ChromaDB with relevant documents
2. **Integrate with WebSocket**: Modify the voice agent to use ChromaDB context
3. **Add User Management**: Implement user-specific collections
4. **Performance Optimization**: Add caching and batch processing
5. **Advanced Features**: Implement real-time updates and multi-modal support

## Configuration Options

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `CHROMADB_HOST` | `localhost` | ChromaDB server host |
| `CHROMADB_PORT` | `8000` | ChromaDB server port |
| `CHROMADB_COLLECTION_NAME` | `voice_agent_data` | Default collection name |
| `OPENAI_API_KEY` | - | OpenAI API key for embeddings |
| `EMBEDDING_MODEL` | `text-embedding-ada-002` | OpenAI embedding model |

### Query Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `MAX_RESULTS` | `5` | Maximum search results |
| `SIMILARITY_THRESHOLD` | `0.7` | Minimum similarity score |
| `MAX_TOKENS` | `1000` | Maximum context tokens |

## Support

For issues related to:
- **ChromaDB**: Check [ChromaDB Documentation](https://docs.trychroma.com/)
- **OpenAI**: Check [OpenAI API Documentation](https://platform.openai.com/docs)
- **Integration**: Check the code comments and this guide 