import { CHROMADB_CONFIG, COLLECTION_TYPES } from "./constants";

// Simple HTTP-based ChromaDB operations
export const checkChromaDBHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch(`http://${CHROMADB_CONFIG.HOST}:${CHROMADB_CONFIG.PORT}/api/v2/heartbeat`);
    return response.ok;
  } catch (error) {
    console.error("ChromaDB health check failed:", error);
    return false;
  }
};

// Export types for compatibility
export interface Collection {
  id: string;
  name: string;
}

export const getCollection = async (collectionName: string): Promise<Collection> => {
  // This is a placeholder - we'll use direct HTTP requests instead
  return { id: collectionName, name: collectionName };
};

export const getDefaultCollection = async (): Promise<Collection> => {
  return { id: CHROMADB_CONFIG.COLLECTION_NAME, name: CHROMADB_CONFIG.COLLECTION_NAME };
}; 