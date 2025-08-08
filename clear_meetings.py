#!/usr/bin/env python3
"""
ChromaDB Meeting Cleanup
Removes all meeting records from ChromaDB
"""

import chromadb
import os

def clear_all_meetings():
    """Clear all meeting records from ChromaDB"""
    try:
        # Initialize ChromaDB client
        client = chromadb.PersistentClient(path="./chroma")
        
        # Get the collection
        collection = client.get_collection("voice_agent_data")
        
        print("=== ChromaDB Meeting Cleanup ===\n")
        
        # Query for all documents with type "meeting"
        results = collection.query(
            query_texts=["meeting"],
            where={"type": "meeting"},
            n_results=100
        )
        
        if not results['documents'] or len(results['documents'][0]) == 0:
            print("No meeting records found to clear.")
            return
        
        meetings = results['documents'][0]
        metadatas = results['metadatas'][0]
        ids = results['ids'][0]
        
        print(f"Found {len(meetings)} meeting record(s) to clear:")
        
        # List meetings that will be cleared
        for i, (meeting_id, metadata) in enumerate(zip(ids, metadatas), 1):
            date = metadata.get('date', 'N/A')
            start = metadata.get('startTime', 'N/A')
            end = metadata.get('endTime', 'N/A')
            print(f"  {i}. {date} | {start} - {end}")
        
        print()
        
        # Delete all meeting records
        collection.delete(
            where={"type": "meeting"}
        )
        
        print(f"Successfully cleared {len(meetings)} meeting record(s) from ChromaDB.")
        
        # Verify cleanup
        verify_results = collection.query(
            query_texts=["meeting"],
            where={"type": "meeting"},
            n_results=10
        )
        
        if not verify_results['documents'] or len(verify_results['documents'][0]) == 0:
            print("No records remaining in collection.")
        else:
            print(f"Warning: {len(verify_results['documents'][0])} records still found.")
        
        print("\nCleanup complete!")
        
    except Exception as e:
        print(f"Error during cleanup: {e}")

if __name__ == "__main__":
    clear_all_meetings() 