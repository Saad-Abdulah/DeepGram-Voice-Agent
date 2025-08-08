import { NextRequest, NextResponse } from "next/server";
import type { MeetingDetails } from "app/lib/meetingTypes";
import { promisify } from "util";
import { exec } from "child_process";

const execAsync = promisify(exec);

export async function POST(request: NextRequest) {
  try {
    const meeting: MeetingDetails = await request.json();

    // Validate required fields (title removed)
    if (!meeting.date || !meeting.startTime || !meeting.endTime) {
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

    // Create meeting content for storage
    const meetingContent = `
      Date: ${meeting.date}
      Time: ${meeting.startTime} - ${meeting.endTime}
      Type: ${meeting.meetingType}
      
      ${meeting.description ? `Description: ${meeting.description}` : ""}
      ${meeting.location ? `Location: ${meeting.location}` : ""}
    `.trim();

    // Store meeting using Python script
    const pythonScript = `
import chromadb
import json
from datetime import datetime
import uuid

def store_meeting():
    try:
        client = chromadb.HttpClient(host="localhost", port=8000)
        collection = client.get_collection(name="voice_agent_data")
        
        meeting_content = """${meetingContent}"""
        
        # Generate simple embedding (hash-based)
        import hashlib
        embedding = [float(int(hashlib.md5(meeting_content.encode()).hexdigest()[:8], 16)) / 100000000] * 384
        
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
        
                "organizer": "${meeting.organizer}",
                "status": "${meeting.status}",
                "description": "${meeting.description || ""}",
                "location": "${meeting.location || ""}",
                "createdAt": "${meeting.createdAt}",
                "updatedAt": "${meeting.updatedAt}"
            }],
            embeddings=[embedding],
            ids=["${meeting.id}"]
        )
        
        print("SUCCESS")
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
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

    try {
      // Execute Python script
      const { stdout, stderr } = await execAsync(
        `source /Users/saad/Desktop/Python/Virtual/venv/bin/activate && python "${scriptPath}"`,
        { shell: '/bin/zsh' }
      );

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
      // Clean up temporary file
      if (fs.existsSync(scriptPath)) {
        fs.unlinkSync(scriptPath);
      }
      throw execError;
    }

  } catch (error) {
    console.error("Failed to store meeting:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to store meeting",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
} 