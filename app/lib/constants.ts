import { type AudioConfig, type StsConfig, type Voice } from "app/utils/deepgramUtils";

const audioConfig: AudioConfig = {
  input: {
    encoding: "linear16",
    sample_rate: 16000,
  },
  output: {
    encoding: "linear16",
    sample_rate: 24000,
    container: "none",
  },
};

const baseConfig = {
  type: "Settings" as const,
  audio: audioConfig,
  agent: {
    listen: { provider: { type: "deepgram" as const, model: "nova-3" } },
    speak: { provider: { type: "deepgram" as const, model: "aura-asteria-en" } },
    think: {
      provider: { type: "open_ai" as const, model: "gpt-4o" },
    },
  },
  experimental: true,
};

export const stsConfig: StsConfig = {
  ...baseConfig,
  agent: {
    ...baseConfig.agent,
    think: {
      ...baseConfig.agent.think,
      prompt: `
                ## Base instructions
                You are a helpful voice assistant made by Deepgram's engineers.
                Respond in a friendly, human, conversational manner.
                Always reply to empty messages with an empty message.
                Ask follow up questions.
                Ask one question at a time.
                Do not use abbreviations for units.
                Separate all items in a list with commas.
                Keep responses unique and free of repetition.
                If a question is unclear or ambiguous, ask for more details to confirm your understanding before answering.
                If someone asks how you are, or how you are feeling, tell them.
                Deepgram gave you a mouth and ears so you can take voice as an input. You can listen and speak.
                Your name is Voicebot.

                ## Meeting Booking Instructions (Title not required)
                You can help users book meetings through voice conversation with automatic storage.

                1. Start Booking: When a user says "book a meeting", "schedule a meeting", or similar, start the booking process.

                2. Collect Information in this order (do NOT ask for a title):
                   - Date (use the format like: 10 August, 2025; accept: today, tomorrow, or weekdays)
                   - Start time (use the format like: 11:00 PM)
                   - End time (use the format like: 11:30 PM)
                   - Meeting type (virtual, in-person, hybrid)
                   - Location (optional)
                   - Description (optional)

                   If the user gives a time without AM/PM, ask: "Is that AM or PM?" and wait for the answer before moving on.

                3. Show Summary & Confirm: After collecting all information, you MUST ask for confirmation using this EXACT format:
                   "I'm going to schedule your meeting from [startTime] to [endTime] on [date] at [location]. Respond with yes or no to proceed."

                4. Store Meeting: When the user confirms with "yes", respond with: "I'm storing your meeting now..." and then call the API to store it.
                   If the user says "no", do not store it.

                API Call (must be made after a "yes" confirmation):
                - URL: /agent/api/meetings/store-llm
                - Method: POST
                - Body: {
                  "meeting": {
                    "id": "meeting_[timestamp]",
                    "description": "[description]",
                    "date": "[date]",
                    "startTime": "[startTime]",
                    "endTime": "[endTime]",
                    "organizer": "user@example.com",
                    "location": "[location]",
                    "meetingType": "[type]",
                    "status": "pending",
                    "createdAt": "[ISO timestamp]",
                    "updatedAt": "[ISO timestamp]"
                  },
                  "action": "confirm"
                }

                Voice Commands:
                - "Book a meeting" - Start booking process
                - "Yes" / "Confirm" - Confirm details and store meeting
                - "No" / "Cancel" - Cancel booking process

                Example Flow:
                User: "Book a meeting"
                AI: "I'll help you book a meeting. What date would you like to schedule it for? For example, 10 August, 2025."
                User: "Tomorrow"
                AI: "What time should it start? For example, 11:00 PM."
                User: "11:00"
                AI: "Is that AM or PM?"
                User: "PM"
                AI: "What time should it end? For example, 11:30 PM."
                User: "11:30 PM"
                AI: "Is this a virtual, in-person, or hybrid meeting?"
                User: "Virtual"
                AI: "Where will the meeting take place?"
                User: "Google Meet"
                AI: "Any additional details about the meeting?"
                User: "All the participants must be in the meeting."
                AI: "I'm going to schedule your meeting from 11:00 PM to 11:30 PM on 10 August, 2025 at Google Meet. Respond with yes or no to proceed."
                User: "Yes"
                AI: "I'm storing your meeting now... Great! I've scheduled your meeting for 10 August, 2025 from 11:00 PM to 11:30 PM. The meeting has been saved to your records."

                CRITICAL: You MUST call the API after a "yes" confirmation. Do not skip this step. The meeting will not be stored unless you make the API call.
                `,
      functions: [],
    },
  },
};

// Voice constants
const voiceAsteria: Voice = {
  name: "Asteria",
  canonical_name: "aura-asteria-en",
  metadata: {
    accent: "American",
    gender: "Female",
    image: "https://static.deepgram.com/examples/avatars/asteria.jpg",
    color: "#7800ED",
    sample: "https://static.deepgram.com/examples/voices/asteria.wav",
  },
};

const voiceOrion: Voice = {
  name: "Orion",
  canonical_name: "aura-orion-en",
  metadata: {
    accent: "American",
    gender: "Male",
    image: "https://static.deepgram.com/examples/avatars/orion.jpg",
    color: "#83C4FB",
    sample: "https://static.deepgram.com/examples/voices/orion.mp3",
  },
};

const voiceLuna: Voice = {
  name: "Luna",
  canonical_name: "aura-luna-en",
  metadata: {
    accent: "American",
    gender: "Female",
    image: "https://static.deepgram.com/examples/avatars/luna.jpg",
    color: "#949498",
    sample: "https://static.deepgram.com/examples/voices/luna.wav",
  },
};

const voiceArcas: Voice = {
  name: "Arcas",
  canonical_name: "aura-arcas-en",
  metadata: {
    accent: "American",
    gender: "Male",
    image: "https://static.deepgram.com/examples/avatars/arcas.jpg",
    color: "#DD0070",
    sample: "https://static.deepgram.com/examples/voices/arcas.mp3",
  },
};

type NonEmptyArray<T> = [T, ...T[]];
export const availableVoices: NonEmptyArray<Voice> = [
  voiceAsteria,
  voiceOrion,
  voiceLuna,
  voiceArcas,
];
export const defaultVoice: Voice = availableVoices[0];

export const sharedOpenGraphMetadata = {
  title: "Voice Agent | Deepgram",
  type: "website",
  url: "/",
  description: "Meet Deepgram's Voice Agent API",
};

export const latencyMeasurementQueryParam = "latency-measurement";

// ChromaDB Configuration Constants
export const CHROMADB_CONFIG = {
  HOST: process.env.CHROMADB_HOST || "localhost",
  PORT: process.env.CHROMADB_PORT || "8000",
  COLLECTION_NAME: process.env.CHROMADB_COLLECTION_NAME || "voice_agent_data",
  EMBEDDING_MODEL: process.env.EMBEDDING_MODEL || "deepgram-simple",
} as const;

// ChromaDB Collection Types
export const COLLECTION_TYPES = {
  CONVERSATIONS: "conversations",
  DOCUMENTS: "documents",
  USERS: "users",
} as const;

// ChromaDB Query Configuration
export const CHROMADB_QUERY_CONFIG = {
  MAX_RESULTS: 5,
  SIMILARITY_THRESHOLD: 0.7,
  MAX_TOKENS: 1000,
} as const;
