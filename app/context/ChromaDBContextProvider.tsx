"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { ContextItem } from "app/lib/contextRetrieval";

interface ChromaDBContextType {
  // State
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  
  // Functions
  searchContext: (query: string, userId?: string) => Promise<{
    context: ContextItem[];
    history: ContextItem[];
    summary: string;
  }>;
  storeConversationData: (userId: string, message: string, response: string) => Promise<void>;
  checkConnection: () => Promise<boolean>;
  clearError: () => void;
}

const ChromaDBContext = createContext<ChromaDBContextType | undefined>(undefined);

interface ChromaDBProviderProps {
  children: ReactNode;
}

export const ChromaDBProvider: React.FC<ChromaDBProviderProps> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check connection on mount
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/agent/api/chroma/health');
      const data = await response.json();
      const isHealthy = data.status === 'healthy';
      setIsConnected(isHealthy);
      
      if (!isHealthy) {
        setError("ChromaDB connection failed");
      }
      
      return isHealthy;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      setError(`ChromaDB connection error: ${errorMessage}`);
      setIsConnected(false);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const searchContext = async (
    query: string,
    userId?: string
  ): Promise<{
    context: ContextItem[];
    history: ContextItem[];
    summary: string;
  }> => {
    try {
      const response = await fetch('/agent/api/chroma/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, userId, includeHistory: true }),
      });
      
      if (!response.ok) {
        throw new Error('Search request failed');
      }
      
      const data = await response.json();
      return data.data;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Search failed";
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const storeConversationData = async (
    userId: string,
    message: string,
    response: string
  ): Promise<void> => {
    try {
      const response = await fetch('/agent/api/chroma/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'conversation',
          data: { userId, message, response }
        }),
      });
      
      if (!response.ok) {
        console.error('Failed to store conversation');
      }
    } catch (err) {
      console.error("Failed to store conversation:", err);
      // Don't throw error for storage failures to avoid breaking the main flow
    }
  };

  const clearError = () => {
    setError(null);
  };

  const value: ChromaDBContextType = {
    isConnected,
    isLoading,
    error,
    searchContext,
    storeConversationData,
    checkConnection,
    clearError,
  };

  return (
    <ChromaDBContext.Provider value={value}>
      {children}
    </ChromaDBContext.Provider>
  );
};

export const useChromaDB = (): ChromaDBContextType => {
  const context = useContext(ChromaDBContext);
  if (context === undefined) {
    throw new Error("useChromaDB must be used within a ChromaDBProvider");
  }
  return context;
}; 