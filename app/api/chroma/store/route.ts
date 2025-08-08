import { NextRequest, NextResponse } from "next/server";
import { storeConversation, storeDocument } from "app/lib/contextRetrieval";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, data } = body;

    if (!type || !data) {
      return NextResponse.json(
        { error: "Type and data are required" },
        { status: 400 }
      );
    }

    switch (type) {
      case "conversation":
        const { userId, message, response, metadata } = data;
        if (!userId || !message || !response) {
          return NextResponse.json(
            { error: "userId, message, and response are required for conversation" },
            { status: 400 }
          );
        }
        await storeConversation(userId, message, response, metadata);
        break;

      case "document":
        const { id, content, metadata: docMetadata } = data;
        if (!id || !content) {
          return NextResponse.json(
            { error: "id and content are required for document" },
            { status: 400 }
          );
        }
        await storeDocument(id, content, docMetadata);
        break;

      default:
        return NextResponse.json(
          { error: "Invalid type. Must be 'conversation' or 'document'" },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      message: `Successfully stored ${type}`,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("ChromaDB store error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to store data in ChromaDB",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
} 