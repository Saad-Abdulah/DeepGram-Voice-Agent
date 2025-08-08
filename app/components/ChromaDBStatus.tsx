"use client";

import React, { useState } from "react";
import { useChromaDB } from "../context/ChromaDBContextProvider";

export const ChromaDBStatus: React.FC = () => {
  const { isConnected, isLoading, error, checkConnection, clearError } = useChromaDB();
  const [testQuery, setTestQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleTestSearch = async () => {
    if (!testQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await useChromaDB().searchContext(testQuery);
      setSearchResults(results);
    } catch (err) {
      console.error("Search test failed:", err);
      setSearchResults({ error: err instanceof Error ? err.message : "Search failed" });
    } finally {
      setIsSearching(false);
    }
  };

  const handleReconnect = async () => {
    await checkConnection();
  };

  return (
    <div className="fixed bottom-4 right-4 bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20 text-white text-sm max-w-md">
      <h3 className="font-semibold mb-2">ChromaDB Status</h3>
      
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`} />
          <span>
            {isLoading ? "Connecting..." : isConnected ? "Connected" : "Disconnected"}
          </span>
        </div>
        
        {error && (
          <div className="text-red-300 text-xs">
            Error: {error}
            <button 
              onClick={clearError}
              className="ml-2 text-blue-300 hover:text-blue-200"
            >
              Clear
            </button>
          </div>
        )}
        
        <button
          onClick={handleReconnect}
          disabled={isLoading}
          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 rounded text-xs"
        >
          {isLoading ? "Connecting..." : "Reconnect"}
        </button>
      </div>
      
      {isConnected && (
        <div className="mt-4 space-y-2">
          <h4 className="font-medium">Test Search</h4>
          <div className="flex gap-2">
            <input
              type="text"
              value={testQuery}
              onChange={(e) => setTestQuery(e.target.value)}
              placeholder="Enter test query..."
              className="flex-1 px-2 py-1 bg-white/10 border border-white/20 rounded text-xs text-white placeholder-white/50"
            />
            <button
              onClick={handleTestSearch}
              disabled={isSearching || !testQuery.trim()}
              className="px-3 py-1 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 rounded text-xs"
            >
              {isSearching ? "Searching..." : "Search"}
            </button>
          </div>
          
          {searchResults && (
            <div className="text-xs">
              <div className="font-medium">Results:</div>
              <pre className="bg-black/20 p-2 rounded text-xs overflow-auto max-h-32">
                {JSON.stringify(searchResults, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}; 