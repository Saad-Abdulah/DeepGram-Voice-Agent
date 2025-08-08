import { createClient } from "@deepgram/sdk";
import { CHROMADB_CONFIG } from "./constants";

// Deepgram client instance
let deepgramClient: any = null;

/**
 * Initialize Deepgram client for embeddings
 */
const initializeDeepgram = () => {
  if (deepgramClient) {
    return deepgramClient;
  }

  const apiKey = process.env.DEEPGRAM_API_KEY;
  if (!apiKey) {
    throw new Error("DEEPGRAM_API_KEY environment variable is not set");
  }

  deepgramClient = createClient(apiKey);
  return deepgramClient;
};

/**
 * Generate embeddings for text using Deepgram
 */
export const generateEmbedding = async (text: string): Promise<number[]> => {
  try {
    const client = initializeDeepgram();
    
    // For now, we'll use a simple hash-based embedding since Deepgram doesn't have a direct embedding API
    // In a production environment, you might want to use a different embedding service
    return generateSimpleEmbedding(text);
  } catch (error) {
    console.error("Failed to generate embedding:", error);
    throw new Error("Embedding generation failed");
  }
};

/**
 * Generate embeddings for multiple texts
 */
export const generateEmbeddings = async (texts: string[]): Promise<number[][]> => {
  try {
    return texts.map(text => generateSimpleEmbedding(text));
  } catch (error) {
    console.error("Failed to generate embeddings:", error);
    throw new Error("Embeddings generation failed");
  }
};

/**
 * Simple hash-based embedding function
 * This is a fallback when no external embedding service is available
 */
const generateSimpleEmbedding = (text: string): number[] => {
  const normalizedText = normalizeText(text);
  const words = normalizedText.split(' ');
  const embedding = new Array(384).fill(0); // 384-dimensional vector
  
  words.forEach((word, index) => {
    const hash = simpleHash(word);
    const position = hash % 384;
    embedding[position] = (embedding[position] + 1) % 1; // Normalize to [0,1)
  });
  
  return embedding;
};

/**
 * Simple hash function
 */
const simpleHash = (str: string): number => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
};

/**
 * Batch process embeddings for large datasets
 */
export const generateEmbeddingsBatch = async (
  texts: string[],
  batchSize: number = 100
): Promise<number[][]> => {
  const allEmbeddings: number[][] = [];
  
  for (let i = 0; i < texts.length; i += batchSize) {
    const batch = texts.slice(i, i + batchSize);
    const batchEmbeddings = await generateEmbeddings(batch);
    allEmbeddings.push(...batchEmbeddings);
    
    // Add a small delay to avoid rate limiting
    if (i + batchSize < texts.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  
  return allEmbeddings;
};

/**
 * Calculate cosine similarity between two vectors
 */
export const cosineSimilarity = (vectorA: number[], vectorB: number[]): number => {
  if (vectorA.length !== vectorB.length) {
    throw new Error("Vectors must have the same length");
  }
  
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  
  for (let i = 0; i < vectorA.length; i++) {
    dotProduct += vectorA[i] * vectorB[i];
    normA += vectorA[i] * vectorA[i];
    normB += vectorB[i] * vectorB[i];
  }
  
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
};

/**
 * Normalize text for embedding generation
 */
export const normalizeText = (text: string): string => {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ") // Replace multiple spaces with single space
    .replace(/[^\w\s]/g, ""); // Remove special characters
};

/**
 * Check if Deepgram API key is configured
 */
export const isDeepgramConfigured = (): boolean => {
  return !!process.env.DEEPGRAM_API_KEY;
}; 