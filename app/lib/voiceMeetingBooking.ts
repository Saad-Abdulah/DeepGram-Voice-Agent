import { MeetingDetails, generateMeetingId } from "./meetingTypes";

export interface VoiceMeetingState {
  isCollecting: boolean;
  currentField: string | null;
  collectedData: Partial<MeetingDetails>;
  confirmationStep: boolean;
  confirmationData: MeetingDetails | null;
  pendingAmPmForField?: 'startTime' | 'endTime' | null;
  pendingTimeValue?: string | null; // in HH:MM (12-hour) awaiting AM/PM
}

export class VoiceMeetingBooking {
  private state: VoiceMeetingState = {
    isCollecting: false,
    currentField: null,
    collectedData: {},
    confirmationStep: false,
    confirmationData: null,
    pendingAmPmForField: null,
    pendingTimeValue: null,
  };

  // Voice patterns for meeting booking
  private patterns = {
    startBooking: /(book|schedule|create|set up)\s+(a\s+)?meeting/i,
    confirm: /(yes|confirm|okay|sure|proceed|next|that's right|correct)/i,
    cancel: /(no|cancel|stop|quit|exit|never mind)/i,
    time: /(\d{1,2}):(\d{2})\s*(am|pm)?/i,
    date: /(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next\s+\w+)/i,
    email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  };

  // Meeting booking flow
  private bookingFlow = [
    { field: "date", question: "What date would you like to schedule it for? For example, 10 August, 2025.", required: true },
    { field: "startTime", question: "What time should it start? For example, 11:00 PM.", required: true },
    { field: "endTime", question: "What time should it end? For example, 11:30 PM.", required: true },
    { field: "meetingType", question: "Is this a virtual, in-person, or hybrid meeting?", required: true },

    { field: "location", question: "Where will the meeting take place?", required: false },
    { field: "description", question: "Any additional details about the meeting?", required: false },
  ];

  // Process voice input for meeting booking
  processVoiceInput(input: string): { response: string; action?: string; data?: any } {
    const lowerInput = input.toLowerCase();

    // If we're awaiting AM/PM clarification, handle it first
    if (this.state.pendingAmPmForField && this.state.pendingTimeValue) {
      const ampm = this.extractAmPm(lowerInput);
      if (!ampm) {
        return { response: 'Please say AM or PM.' };
      }
      const [h, m] = (this.state.pendingTimeValue as string).split(':');
      let hours = parseInt(h, 10);
      if (ampm === 'pm' && hours !== 12) hours += 12;
      if (ampm === 'am' && hours === 12) hours = 0;
      const finalTime = `${hours.toString().padStart(2, '0')}:${m}`;
      this.state.collectedData[this.state.pendingAmPmForField] = finalTime;
      // clear pending
      this.state.pendingAmPmForField = null;
      this.state.pendingTimeValue = null;
      return this.moveToNextField();
    }

    // Check if user wants to start booking
    if (this.patterns.startBooking.test(input) && !this.state.isCollecting) {
      return this.startBooking();
    }

    // Handle cancellation
    if (this.patterns.cancel.test(lowerInput)) {
      return this.cancelBooking();
    }

    // Handle confirmation
    if (this.patterns.confirm.test(lowerInput)) {
      return this.handleConfirmation();
    }

    // If not collecting, ignore
    if (!this.state.isCollecting) {
      return { response: "" };
    }

    // Process current field
    return this.processCurrentField(input);
  }

  private startBooking(): { response: string; action: string } {
    this.state.isCollecting = true;
    this.state.currentField = this.bookingFlow[0].field;
    this.state.collectedData = {};
    this.state.confirmationStep = false;

    return {
      response: `I'll help you book a meeting. ${this.bookingFlow[0].question}`,
      action: "start_booking"
    };
  }

  private cancelBooking(): { response: string; action: string } {
    this.resetState();
    return {
      response: "Meeting booking cancelled. How else can I help you?",
      action: "cancel_booking"
    };
  }

  private handleConfirmation(): { response: string; action?: string; data?: any } {
    if (this.state.confirmationStep && this.state.confirmationData) {
      // User confirmed the meeting details
      return this.scheduleMeeting();
    }

    // Move to next field
    return this.moveToNextField();
  }

  private processCurrentField(input: string): { response: string; action?: string } {
    if (!this.state.currentField) {
      return { response: "I'm not sure what you're referring to. Could you please start over?" };
    }

    const currentField = this.state.currentField;
    let value: any = null;

    switch (currentField) {
      case "date":
        value = this.parseDate(input);
        break;

      case "startTime":
      case "endTime":
        // If user provides time without AM/PM for ambiguous 12-hour clock, ask to clarify
        {
          const ambiguous = input.match(/^\s*(\d{1,2}):(\d{2})\s*$/);
          if (ambiguous) {
            const hours = parseInt(ambiguous[1], 10);
            if (hours >= 1 && hours <= 12) {
              this.state.pendingAmPmForField = currentField as 'startTime' | 'endTime';
              this.state.pendingTimeValue = `${ambiguous[1].padStart(2, '0')}:${ambiguous[2]}`;
              return { response: 'Is that AM or PM?' };
            }
          }
          value = this.parseTime(input);
        }
        break;

      case "meetingType":
        value = this.parseMeetingType(input);
        break;



      case "location":
        value = input.trim();
        break;

      case "description":
        value = input.trim();
        break;
    }

    if (value !== null) {
      this.state.collectedData[currentField] = value;
      return this.moveToNextField();
    } else {
      return {
        response: `I didn't understand that. ${this.getCurrentQuestion()}`
      };
    }
  }

  private moveToNextField(): { response: string; action?: string } {
    const currentIndex = this.bookingFlow.findIndex(field => field.field === this.state.currentField);
    const nextIndex = currentIndex + 1;

    if (nextIndex < this.bookingFlow.length) {
      this.state.currentField = this.bookingFlow[nextIndex].field;
      return {
        response: this.getCurrentQuestion()
      };
    } else {
      // All fields collected, show confirmation
      return this.showConfirmation();
    }
  }

  private showConfirmation(): { response: string; action: string; data: MeetingDetails } {
    const meetingData = this.buildMeetingData();
    this.state.confirmationData = meetingData;
    this.state.confirmationStep = true;

    const confirmationText = this.buildConfirmationText(meetingData);

    return {
      response: `Perfect! Here's what I have for your meeting:\n\n${confirmationText}\n\nIs this correct? Please say "yes" to confirm or "no" to cancel.`,
      action: "show_confirmation",
      data: meetingData
    };
  }

  private scheduleMeeting(): { response: string; action: string; data: MeetingDetails } {
    if (!this.state.confirmationData) {
      return { response: "I'm sorry, there was an error. Please try booking again.", action: "error" };
    }

    const meetingData = this.state.confirmationData;
    this.resetState();

    return {
      response: `Great! I've scheduled your meeting for ${meetingData.date} from ${meetingData.startTime} to ${meetingData.endTime}. The meeting has been saved to your calendar.`,
      action: "schedule_meeting",
      data: meetingData
    };
  }

  private buildMeetingData(): MeetingDetails {
    const data = this.state.collectedData;
    
    return {
      id: generateMeetingId(),
      description: data.description || "",
      date: data.date || new Date().toISOString().split('T')[0],
      startTime: data.startTime || "09:00",
      endTime: data.endTime || "10:00",

      organizer: "user@example.com",
      location: data.location || "",
      meetingType: data.meetingType || "virtual",
      status: "pending",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  private buildConfirmationText(meeting: MeetingDetails): string {
    return [
      `📆 **Date:** ${meeting.date}`,
      `⏰ **Time:** ${meeting.startTime} - ${meeting.endTime}`,
      `🏢 **Type:** ${meeting.meetingType}`,

      meeting.location ? `📍 **Location:** ${meeting.location}` : "",
      meeting.description ? `📝 **Description:** ${meeting.description}` : "",
    ].filter(Boolean).join("\n");
  }

  private getCurrentQuestion(): string {
    const currentField = this.bookingFlow.find(field => field.field === this.state.currentField);
    return currentField?.question || "Please provide the required information.";
  }

  private parseDate(input: string): string | null {
    const lowerInput = input.toLowerCase();
    const today = new Date();
    
    if (lowerInput.includes("today")) {
      return today.toISOString().split('T')[0];
    }
    
    if (lowerInput.includes("tomorrow")) {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return tomorrow.toISOString().split('T')[0];
    }

    // Parse specific dates like "next monday"
    const dayNames = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    for (let i = 0; i < dayNames.length; i++) {
      if (lowerInput.includes(dayNames[i])) {
        const targetDay = i;
        const currentDay = today.getDay();
        let daysToAdd = targetDay - currentDay;
        if (daysToAdd <= 0) daysToAdd += 7; // Next week
        
        const targetDate = new Date(today);
        targetDate.setDate(today.getDate() + daysToAdd);
        return targetDate.toISOString().split('T')[0];
      }
    }

    return null;
  }

  private parseTime(input: string): string | null {
    const timeMatch = input.match(this.patterns.time);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1]);
      const minutes = timeMatch[2];
      const period = timeMatch[3]?.toLowerCase();

      // If AM/PM not provided and hour is ambiguous (1-12), return null to trigger follow-up
      if (!period && hours >= 1 && hours <= 12) {
        return null;
      }

      if (period === "pm" && hours !== 12) hours += 12;
      if (period === "am" && hours === 12) hours = 0;

      return `${hours.toString().padStart(2, '0')}:${minutes}`;
    }
    return null;
  }

  private extractAmPm(input: string): 'am' | 'pm' | null {
    if (/(^|\s)am(\s|$)/i.test(input)) return 'am';
    if (/(^|\s)pm(\s|$)/i.test(input)) return 'pm';
    return null;
  }

  private parseMeetingType(input: string): string | null {
    const lowerInput = input.toLowerCase();
    
    if (lowerInput.includes("virtual") || lowerInput.includes("online") || lowerInput.includes("video")) {
      return "virtual";
    }
    
    if (lowerInput.includes("in person") || lowerInput.includes("physical") || lowerInput.includes("face to face")) {
      return "in-person";
    }
    
    if (lowerInput.includes("hybrid")) {
      return "hybrid";
    }
    
    return null;
  }

  private parseEmails(input: string): string[] | null {
    const emails = input.match(this.patterns.email);
    return emails && emails.length > 0 ? emails : null;
  }

  private resetState(): void {
    this.state = {
      isCollecting: false,
      currentField: null,
      collectedData: {},
      confirmationStep: false,
      confirmationData: null,
    };
  }

  // Get current state
  getState(): VoiceMeetingState {
    return { ...this.state };
  }

  // Check if currently booking
  isBooking(): boolean {
    return this.state.isCollecting || this.state.confirmationStep;
  }
} 