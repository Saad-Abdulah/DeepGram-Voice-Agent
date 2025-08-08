import { NextRequest, NextResponse } from "next/server";
import type { MeetingDetails } from "app/lib/meetingTypes";
import { promisify } from "util";
import { exec } from "child_process";

const execAsync = promisify(exec);

export async function POST(request: NextRequest) {
  try {
    const { meeting, action } = await request.json();
    console.log('Received meeting data:', meeting);

    // Validate required fields (title removed)
    if (!meeting.date || !meeting.startTime || !meeting.endTime) {
      console.log('Missing required fields:', { date: meeting.date, startTime: meeting.startTime, endTime: meeting.endTime });
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          message: "Date, start time, and end time are required",
          timestamp: new Date().toISOString(),
        },
        { status: 400 }
      );
    }

    // If action is "confirm", store the meeting
    if (action === "confirm") {
      // Safely escape string fields for embedding inside Python script
      const esc = (s: any) => JSON.stringify(s ?? "");

      // Create meeting content for storage
      const meetingContent = `
        Date: ${meeting.date}
        Time: ${meeting.startTime} - ${meeting.endTime}
        Type: ${meeting.meetingType}
        
        ${meeting.description ? `Description: ${meeting.description}` : ""}
        ${meeting.location ? `Location: ${meeting.location}` : ""}
      `.trim();

      console.log('Meeting content:', meetingContent);

      // Store meeting using Python script
      const pythonScript = `
import chromadb
import json
from datetime import datetime
import uuid
import os

def store_meeting():
    try:
        print("Starting meeting storage...")
        client = chromadb.PersistentClient(path="./chroma")
        print("ChromaDB client created")
        
        # Check if collection exists, if not create it
        try:
            collection = client.get_collection(name="voice_agent_data")
            print("Collection found")
        except:
            print("Collection not found, creating...")
            collection = client.create_collection(name="voice_agent_data")
            print("Collection created")
        
        meeting_content = """${meetingContent}"""
        print("Meeting content:", meeting_content)
        
        # Generate simple embedding (hash-based)
        import hashlib
        embedding = [float(int(hashlib.md5(meeting_content.encode()).hexdigest()[:8], 16)) / 100000000] * 384
        print("Embedding generated")
        
        # Store the meeting
        collection.add(
            documents=[meeting_content],
            metadatas=[{
                "type": "meeting",
                "id": "${meeting.id}",
                "date": "${meeting.date}",
                "startTime": "${meeting.startTime}",
                "endTime": "${meeting.endTime}",
                "meetingType": "${meeting.meetingType}",
                "organizer": ${esc(meeting.organizer)},
                "status": ${esc(meeting.status)},
                "description": ${esc(meeting.description)},
                "location": ${esc(meeting.location)},
                "createdAt": ${esc(meeting.createdAt)},
                "updatedAt": ${esc(meeting.updatedAt)}
            }],
            embeddings=[embedding],
            ids=["${meeting.id}"]
        )
        
        print("SUCCESS")
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
        exit(1)

if __name__ == "__main__":
    store_meeting()
`;

      // Write Python script to temporary file
      const fs = require('fs');
      const path = require('path');
      const tempDir = path.join(process.cwd(), 'temp');
      
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true });
      }
      
      const scriptPath = path.join(tempDir, `store_meeting_${Date.now()}.py`);
      fs.writeFileSync(scriptPath, pythonScript);
      console.log('Python script written to:', scriptPath);

      try {
        // Execute Python script
        console.log('Executing Python script...');
        const { stdout, stderr } = await execAsync(
          `source /Users/saad/Desktop/Python/Virtual/venv/bin/activate && python "${scriptPath}"`,
          { shell: '/bin/zsh' }
        );

        console.log('Python script stdout:', stdout);
        console.log('Python script stderr:', stderr);

        // Clean up temporary file
        fs.unlinkSync(scriptPath);

        if (stdout.includes("SUCCESS")) {
          return NextResponse.json({
            success: true,
            message: "Meeting stored successfully",
            meetingId: meeting.id,
            timestamp: new Date().toISOString(),
          });
        } else {
          throw new Error(stderr || "Unknown error occurred");
        }
      } catch (execError) {
        console.error('Python script execution error:', execError);
        // Clean up temporary file
        if (fs.existsSync(scriptPath)) {
          fs.unlinkSync(scriptPath);
        }
        throw execError;
      }
    } else {
      // If action is not "confirm", just return success without storing
      return NextResponse.json({
        success: true,
        message: "Meeting not stored - user did not confirm",
        meetingId: meeting.id,
        timestamp: new Date().toISOString(),
      });
    }

  } catch (error) {
    console.error("Failed to process meeting:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process meeting",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
} 