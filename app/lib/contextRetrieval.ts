import { generateEmbedding, normalizeText } from "./embeddings";
import { CHROMADB_QUERY_CONFIG, COLLECTION_TYPES, CHROMADB_CONFIG } from "./constants";

// Types for context retrieval
export interface ContextItem {
  id: string;
  content: string;
  metadata: Record<string, any>;
  similarity: number;
}

export interface SearchResult {
  ids: string[];
  documents: string[];
  metadatas: Record<string, any>[];
  distances: number[];
}

/**
 * Search for relevant context in ChromaDB
 */
export const searchContext = async (
  query: string,
  collectionName?: string,
  maxResults: number = CHROMADB_QUERY_CONFIG.MAX_RESULTS
): Promise<ContextItem[]> => {
  try {
    const normalizedQuery = normalizeText(query);
    const queryEmbedding = await generateEmbedding(normalizedQuery);
    
    // Use direct HTTP request to ChromaDB
    const collectionNameToUse = collectionName || CHROMADB_CONFIG.COLLECTION_NAME;
    
    const response = await fetch(`http://${CHROMADB_CONFIG.HOST}:${CHROMADB_CONFIG.PORT}/api/v1/collections/${collectionNameToUse}/query`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        queryEmbeddings: [queryEmbedding],
        nResults: maxResults,
        include: ["documents", "metadatas", "distances"],
      }),
    });
    
    if (!response.ok) {
      console.error("ChromaDB query failed:", response.statusText);
      return [];
    }
    
    const results = await response.json();
    
    if (!results.ids || results.ids.length === 0) {
      return [];
    }
    
    const contextItems: ContextItem[] = [];
    
    for (let i = 0; i < results.ids[0].length; i++) {
      const distance = results.distances?.[0]?.[i] || 0;
      const similarity = 1 - distance; // Convert distance to similarity
      
      // Only include results above similarity threshold
      if (similarity >= CHROMADB_QUERY_CONFIG.SIMILARITY_THRESHOLD) {
        contextItems.push({
          id: results.ids[0][i],
          content: results.documents?.[0]?.[i] || "",
          metadata: results.metadatas?.[0]?.[i] || {},
          similarity,
        });
      }
    }
    
    // Sort by similarity (highest first)
    return contextItems.sort((a, b) => b.similarity - a.similarity);
  } catch (error) {
    console.error("Failed to search context:", error);
    return [];
  }
};

/**
 * Search across multiple collections
 */
export const searchMultipleCollections = async (
  query: string,
  collectionNames: string[],
  maxResults: number = CHROMADB_QUERY_CONFIG.MAX_RESULTS
): Promise<ContextItem[]> => {
  const allResults: ContextItem[] = [];
  
  for (const collectionName of collectionNames) {
    try {
      const results = await searchContext(query, collectionName, maxResults);
      allResults.push(...results);
    } catch (error) {
      console.error(`Failed to search collection ${collectionName}:`, error);
    }
  }
  
  // Sort all results by similarity and limit to maxResults
  return allResults
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, maxResults);
};

/**
 * Get conversation history for a user
 */
export const getConversationHistory = async (
  userId: string,
  limit: number = 10
): Promise<ContextItem[]> => {
  try {
    // Use direct HTTP request to ChromaDB
    const response = await fetch(`http://${CHROMADB_CONFIG.HOST}:${CHROMADB_CONFIG.PORT}/api/v1/collections/${COLLECTION_TYPES.CONVERSATIONS}/get`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        where: { userId },
        limit,
        include: ["documents", "metadatas"],
      }),
    });
    
    if (!response.ok) {
      console.error("Failed to get conversation history:", response.statusText);
      return [];
    }
    
    const results = await response.json();
    
    if (!results.ids || results.ids.length === 0) {
      return [];
    }
    
    return results.ids.map((id: string, index: number) => ({
      id,
      content: results.documents?.[index] || "",
      metadata: results.metadatas?.[index] || {},
      similarity: 1, // Historical data has full similarity
    }));
  } catch (error) {
    console.error("Failed to get conversation history:", error);
    return [];
  }
};

/**
 * Store conversation in ChromaDB
 */
export const storeConversation = async (
  userId: string,
  message: string,
  response: string,
  metadata: Record<string, any> = {}
): Promise<void> => {
  try {
    const content = `User: ${message}\nAssistant: ${response}`;
    const embedding = await generateEmbedding(content);
    
    // Use direct HTTP request to ChromaDB
    const httpResponse = await fetch(`http://${CHROMADB_CONFIG.HOST}:${CHROMADB_CONFIG.PORT}/api/v1/collections/${COLLECTION_TYPES.CONVERSATIONS}/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ids: [`conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`],
        embeddings: [embedding],
        documents: [content],
        metadatas: [{
          userId,
          timestamp: new Date().toISOString(),
          messageType: "conversation",
          ...metadata,
        }],
      }),
    });
    
    if (!httpResponse.ok) {
      console.error("Failed to store conversation:", httpResponse.statusText);
    }
  } catch (error) {
    console.error("Failed to store conversation:", error);
  }
};

/**
 * Store document in ChromaDB
 */
export const storeDocument = async (
  id: string,
  content: string,
  metadata: Record<string, any> = {}
): Promise<void> => {
  try {
    const embedding = await generateEmbedding(content);
    
    // Use direct HTTP request to ChromaDB
    const httpResponse = await fetch(`http://${CHROMADB_CONFIG.HOST}:${CHROMADB_CONFIG.PORT}/api/v1/collections/${COLLECTION_TYPES.DOCUMENTS}/add`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ids: [id],
        embeddings: [embedding],
        documents: [content],
        metadatas: [{
          timestamp: new Date().toISOString(),
          documentType: "knowledge",
          ...metadata,
        }],
      }),
    });
    
    if (!httpResponse.ok) {
      console.error("Failed to store document:", httpResponse.statusText);
    }
  } catch (error) {
    console.error("Failed to store document:", error);
  }
};

/**
 * Generate context summary for AI response
 */
export const generateContextSummary = (contextItems: ContextItem[]): string => {
  if (contextItems.length === 0) {
    return "";
  }
  
  const relevantInfo = contextItems
    .map(item => item.content)
    .join("\n\n");
  
  return `Relevant context:\n${relevantInfo}\n\nUse this information to provide a more accurate and helpful response.`;
};

/**
 * Enhanced search with conversation history
 */
export const searchWithHistory = async (
  query: string,
  userId?: string,
  includeHistory: boolean = true
): Promise<{
  context: ContextItem[];
  history: ContextItem[];
  summary: string;
}> => {
  const context = await searchContext(query);
  let history: ContextItem[] = [];
  
  if (includeHistory && userId) {
    history = await getConversationHistory(userId, 5);
  }
  
  const allContext = [...context, ...history];
  const summary = generateContextSummary(allContext);
  
  return {
    context,
    history,
    summary,
  };
}; 