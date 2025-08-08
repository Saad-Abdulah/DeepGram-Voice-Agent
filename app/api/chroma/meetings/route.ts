import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    // Get all documents from the collection using direct HTTP request
    const getResponse = await fetch('http://localhost:8000/api/v1/collections/voice_agent_data/get', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        include: ["documents", "metadatas"],
        limit: 100
      }),
    });
    
    if (!getResponse.ok) {
      throw new Error('Failed to get documents');
    }
    
    const results = await getResponse.json();
    
    // Filter for meetings
    const meetings = results.ids.map((id: string, index: number) => ({
      id,
      content: results.documents?.[index] || "",
      metadata: results.metadatas?.[index] || {},
    })).filter((meeting: any) => 
      meeting.metadata.type === "meeting" || 
      meeting.content.toLowerCase().includes("meeting")
    );

    return NextResponse.json({
      success: true,
      meetings,
      count: meetings.length,
      total_documents: results.ids.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to fetch meetings:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch meetings",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
} 