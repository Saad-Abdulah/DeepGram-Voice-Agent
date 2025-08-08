#!/usr/bin/env python3
"""
ChromaDB Meeting Fetcher
Fetches and displays all meetings stored in ChromaDB
"""

import chromadb
import os
from datetime import datetime

def fetch_all_meetings():
    """Fetch and display all meetings from ChromaDB"""
    try:
        # Initialize ChromaDB client
        client = chromadb.PersistentClient(path="./chroma")
        
        # Get the collection
        collection = client.get_collection("voice_agent_data")
        
        # Query for all documents with type "meeting"
        results = collection.query(
            query_texts=["meeting"],
            where={"type": "meeting"},
            n_results=100
        )
        
        print("=== All Stored Meetings ===\n")
        
        if not results['documents'] or len(results['documents'][0]) == 0:
            print("No meetings found in the database.")
            return
        
        meetings = results['documents'][0]
        metadatas = results['metadatas'][0]
        ids = results['ids'][0]
        
        print(f"Found {len(meetings)} meeting(s):\n")
        
        for i, (meeting_id, metadata, content) in enumerate(zip(ids, metadatas, meetings), 1):
            print(f"📅 Meeting {i}:")
            print(f"   📅 Date: {metadata.get('date', 'N/A')}")
            print(f"   ⏰ Time: {metadata.get('startTime', 'N/A')} - {metadata.get('endTime', 'N/A')}")
            print(f"   🏢 Type: {metadata.get('meetingType', 'N/A')}")
            print(f"   📍 Location: {metadata.get('location', 'N/A')}")
            print(f"   📝 Description: {metadata.get('description', 'N/A')}")
            print(f"   🆔 ID: {meeting_id}")
            print()
        
    except Exception as e:
        print(f"Error fetching meetings: {e}")

if __name__ == "__main__":
    fetch_all_meetings() 