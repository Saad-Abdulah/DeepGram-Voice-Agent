import { NextResponse } from "next/server";

export async function GET() {
  try {
    // Simple health check by making a request to ChromaDB server
    const response = await fetch('http://localhost:8000/api/v2/heartbeat');
    
    if (response.ok) {
      return NextResponse.json({
        status: "healthy",
        message: "ChromaDB connection is working",
        timestamp: new Date().toISOString(),
      });
    } else {
      return NextResponse.json(
        {
          status: "unhealthy",
          message: "ChromaDB connection failed",
          timestamp: new Date().toISOString(),
        },
        { status: 503 }
      );
    }
  } catch (error) {
    console.error("ChromaDB health check error:", error);
    return NextResponse.json(
      {
        status: "error",
        message: "Failed to check ChromaDB health",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
} 