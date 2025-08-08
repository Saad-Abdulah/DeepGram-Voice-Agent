import { NextRequest, NextResponse } from "next/server";
import { searchContext, searchWithHistory } from "app/lib/contextRetrieval";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query, collectionName, maxResults, userId, includeHistory } = body;

    if (!query) {
      return NextResponse.json(
        { error: "Query is required" },
        { status: 400 }
      );
    }

    let results;

    if (userId && includeHistory) {
      // Search with conversation history
      results = await searchWithHistory(
        query,
        userId,
        includeHistory
      );
    } else {
      // Simple search
      const contextItems = await searchContext(
        query,
        collectionName,
        maxResults
      );
      results = {
        context: contextItems,
        history: [],
        summary: contextItems.length > 0 
          ? `Found ${contextItems.length} relevant items`
          : "No relevant context found"
      };
    }

    return NextResponse.json({
      success: true,
      data: results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("ChromaDB search error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to search ChromaDB",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
} 