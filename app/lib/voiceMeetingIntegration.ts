import { VoiceMeetingBooking } from "./voiceMeetingBooking";
import { MeetingDetails } from "./meetingTypes";

export class VoiceMeetingIntegration {
  private voiceBooking: VoiceMeetingBooking;
  private isActive: boolean = false;

  constructor() {
    this.voiceBooking = new VoiceMeetingBooking();
  }

  // Process incoming voice/text input for meeting booking
  processInput(input: string): { 
    response: string; 
    action?: string; 
    data?: MeetingDetails;
    shouldStore?: boolean;
  } {
    // Check if we're in an active booking session
    if (this.voiceBooking.isBooking()) {
      const result = this.voiceBooking.processVoiceInput(input);
      
      // If meeting was scheduled, we need to store it
      if (result.action === "schedule_meeting" && result.data) {
        return {
          response: result.response,
          action: result.action,
          data: result.data,
          shouldStore: true
        };
      }
      
      return {
        response: result.response,
        action: result.action,
        data: result.data
      };
    }

    // Check if user wants to start booking
    const result = this.voiceBooking.processVoiceInput(input);
    if (result.action === "start_booking") {
      this.isActive = true;
    }
    
    return result;
  }

  // Store meeting in database
  async storeMeeting(meeting: MeetingDetails): Promise<boolean> {
    try {
      const response = await fetch('/agent/api/meetings/store', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meeting),
      });

      if (response.ok) {
        const result = await response.json();
        return result.success;
      }
      
      return false;
    } catch (error) {
      console.error('Failed to store meeting:', error);
      return false;
    }
  }

  // Get current booking state
  getBookingState() {
    return this.voiceBooking.getState();
  }

  // Check if currently in booking mode
  isInBookingMode(): boolean {
    return this.voiceBooking.isBooking();
  }

  // Reset booking state
  reset(): void {
    this.voiceBooking = new VoiceMeetingBooking();
    this.isActive = false;
  }

  // Generate meeting booking instructions for the AI
  getBookingInstructions(): string {
    return `
You can help users book meetings through voice conversation. Here's how it works:

1. Start Booking: When a user says "book a meeting", "schedule a meeting", or similar, start the booking process.

2. Collect Information (do NOT ask for a title):
   - Date (format example: 10 August, 2025; accept today, tomorrow, weekdays)
   - Start time (format example: 11:00 PM)
   - End time (format example: 11:30 PM)
   - Meeting type (virtual, in-person, hybrid)
   - Location (optional)
   - Description (optional)

   If the user provides time without AM/PM, ask: "Is that AM or PM?" and wait for the answer before moving on.

3. Confirm Details: After collecting all information, show a summary and ask for confirmation using:
   "I'm going to schedule your meeting from [startTime] to [endTime] on [date] at [location]. Respond with yes or no to proceed."

4. Schedule Meeting: If confirmed, schedule the meeting and provide a success message. Ensure the backend storage API is called.

Voice Commands:
- "Book a meeting" - Start booking process
- "Yes" / "Confirm" - Confirm details or move to next step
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
AI: "Perfect! Here's what I have for your meeting:
📆 Date: [tomorrow's date]
⏰ Time: 23:00 - 23:30
🏢 Type: virtual
📍 Location: Google Meet
📝 Description: All the participants must be in the meeting.

Is this correct? Please say 'yes' to confirm or 'no' to cancel."
User: "Yes"
AI: "Great! I've scheduled your meeting for [date] from 11:00 PM to 11:30 PM. The meeting has been saved to your calendar."
`;
  }
}

// Create a singleton instance
export const voiceMeetingIntegration = new VoiceMeetingIntegration(); 