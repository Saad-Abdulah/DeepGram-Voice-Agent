import { DeepgramError, createClient } from "@deepgram/sdk";
import { NextResponse } from "next/server";

export async function POST() {
  // Check if API key is provided
  if (!process.env.DEEPGRAM_API_KEY) {
    return NextResponse.json(
      { error: "DEEPGRAM_API_KEY environment variable is not set" },
      { status: 400 }
    );
  }

  try {
    const deepgram = createClient(process.env.DEEPGRAM_API_KEY);
    let { result: token, error: tokenError } = await deepgram.auth.grantToken();

    if (tokenError) {
      console.error("Token error:", tokenError);
      return NextResponse.json(
        { error: "Failed to generate authentication token" },
        { status: 500 }
      );
    }

    return NextResponse.json({ ...token });
  } catch (error) {
    console.error("Authentication error:", error);
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}
