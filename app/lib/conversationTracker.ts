import type { MeetingDetails } from './meetingTypes';
import { MeetingDetection } from './meetingDetection';
import type { MeetingInfo } from './meetingDetection';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export class ConversationTracker {
  private messages: ConversationMessage[] = [];
  private currentMeetingInfo: MeetingInfo = {};
  private isInMeetingFlow: boolean = false;
  private awaitingConfirmation: boolean = false;

  /**
   * Add a message to the conversation
   */
  addMessage(role: 'user' | 'assistant', content: string): void {
    this.messages.push({
      role,
      content,
      timestamp: new Date(),
    });

    // Process the message for meeting detection
    this.processMessage(role, content);
  }

  /**
   * Process a message for meeting-related information
   */
  private processMessage(role: 'user' | 'assistant', content: string): void {
    if (role === 'user') {
      this.processUserMessage(content);
    } else {
      this.processAssistantMessage(content);
    }
  }

  /**
   * Process user message
   */
  private processUserMessage(content: string): void {
    const lowerContent = content.toLowerCase();
    console.log('Processing user message:', content);
    console.log('Is in meeting flow:', this.isInMeetingFlow);
    console.log('Awaiting confirmation:', this.awaitingConfirmation);

    // Check if user is starting a meeting request
    if (MeetingDetection.isMeetingRequest(content)) {
      this.isInMeetingFlow = true;
      this.currentMeetingInfo = {};
      console.log('Meeting flow started');
      return;
    }

    // If we're in a meeting flow, extract information from user responses
    if (this.isInMeetingFlow) {
      this.extractMeetingInfoFromUserResponse(content);
      
      // Check if we have all required info and should ask for confirmation
      if (this.shouldAskForConfirmation()) {
        console.log('All required info collected - should ask for confirmation');
        this.awaitingConfirmation = true;
      }
    }

    // Check for confirmation responses
    if (this.awaitingConfirmation) {
      console.log('Processing confirmation response:', lowerContent);
      if (lowerContent.includes('yes') || lowerContent.includes('confirm')) {
        console.log('User confirmed - storing meeting');
        this.handleConfirmation(true);
      } else if (lowerContent.includes('no') || lowerContent.includes('cancel')) {
        console.log('User cancelled - not storing meeting');
        this.handleConfirmation(false);
      }
    }
  }

  /**
   * Process assistant message
   */
  private processAssistantMessage(content: string): void {
    console.log('Processing assistant message:', content);
    console.log('Is in meeting flow:', this.isInMeetingFlow);
    
    // Check if assistant is asking for confirmation
    if (MeetingDetection.isConfirmationRequest(content)) {
      this.awaitingConfirmation = true;
      console.log('Awaiting confirmation from user');
    }

    // Extract meeting information from assistant's summary (multiple formats)
    if ((this.isInMeetingFlow || this.awaitingConfirmation) && 
        (content.includes('📅') || content.includes('- Title:') || content.includes('**Title**') || content.toLowerCase().includes("i'm going to schedule your meeting from"))) {
      console.log('Extracting meeting info from summary');
      this.extractMeetingInfoFromSummary(content);
      
      // If we have all required info after extraction, should ask for confirmation
      if (MeetingDetection.hasAllRequiredInfo(this.currentMeetingInfo)) {
        console.log('All required info collected - should ask for confirmation');
        // The assistant should ask for confirmation using the specific format
      } else {
        console.log('Missing required info after extraction - not storing meeting:', this.currentMeetingInfo);
        // Keep meeting flow active to collect missing information
      }
    }
  }

  /**
   * Extract meeting information from user responses
   */
  private extractMeetingInfoFromUserResponse(content: string): void {
    const lowerContent = content.toLowerCase();
    console.log('Extracting meeting info from user response:', content);

    // Title removed from flow

    // Extract date
    if (!this.currentMeetingInfo.date && this.isAskingForDate()) {
      this.currentMeetingInfo.date = this.parseDate(content);
      console.log('Extracted date:', this.currentMeetingInfo.date);
    }

    // Extract start time
    if (!this.currentMeetingInfo.startTime && this.isAskingForStartTime()) {
      this.currentMeetingInfo.startTime = this.parseTime(content);
      console.log('Extracted start time:', this.currentMeetingInfo.startTime);
      
      // If the content contains a time range (e.g., "from eight to ten PM"), also extract end time
      if (content.toLowerCase().includes('to') || content.toLowerCase().includes('from')) {
        const endTime = this.parseEndTimeFromRange(content);
        if (endTime) {
          this.currentMeetingInfo.endTime = endTime;
          console.log('Extracted end time from range:', this.currentMeetingInfo.endTime);
        }
      }
    }

    // Extract end time (if not already extracted from range)
    if (!this.currentMeetingInfo.endTime && this.isAskingForEndTime()) {
      this.currentMeetingInfo.endTime = this.parseTime(content);
      console.log('Extracted end time:', this.currentMeetingInfo.endTime);
    }

    // Extract meeting type
    if (!this.currentMeetingInfo.meetingType && this.isAskingForType()) {
      if (lowerContent.includes('virtual')) {
        this.currentMeetingInfo.meetingType = 'virtual';
      } else if (lowerContent.includes('in-person') || lowerContent.includes('in person')) {
        this.currentMeetingInfo.meetingType = 'in-person';
      } else if (lowerContent.includes('hybrid')) {
        this.currentMeetingInfo.meetingType = 'hybrid';
      }
      console.log('Extracted meeting type:', this.currentMeetingInfo.meetingType);
    }

    // Extract location
    if (!this.currentMeetingInfo.location && this.isAskingForLocation()) {
      this.currentMeetingInfo.location = content.trim();
      console.log('Extracted location:', this.currentMeetingInfo.location);
    }

    // Extract description
    if (!this.currentMeetingInfo.description && this.isAskingForDescription()) {
      this.currentMeetingInfo.description = content.trim();
      console.log('Extracted description:', this.currentMeetingInfo.description);
    }
  }

  /**
   * Extract meeting information from assistant's summary
   */
  private extractMeetingInfoFromSummary(content: string): void {
    console.log('Extracting meeting info from summary:', content);
    // Try to parse: I'm going to schedule your meeting from [startTime] to [endTime] on [date] at [location]
    const confPattern = /schedule your meeting from\s+(.+?)\s+to\s+(.+?)\s+on\s+(.+?)(?:,\s*|\s+)at\s+(.+?)(?:\.|$)/i;
    const confMatch = content.match(confPattern);
    if (confMatch) {
      const start = (confMatch[1] || '').trim();
      const end = (confMatch[2] || '').trim();
      const date = (confMatch[3] || '').trim();
      const location = (confMatch[4] || '').trim();
      if (start) this.currentMeetingInfo.startTime = start;
      if (end) this.currentMeetingInfo.endTime = end;
      if (date) this.currentMeetingInfo.date = date;
      if (location) this.currentMeetingInfo.location = location;
    }

    
    // Helper function to extract and clean values
    const extractValue = (pattern: RegExp, content: string): string | null => {
      const match = content.match(pattern);
      if (match && match[1]) {
        return match[1].replace(/\*\*/g, '').trim();
      }
      return null;
    };

    // Title removed from flow; skip title extraction

    // Extract date - try multiple formats
    const datePatterns = [
      /📆 Date: ([^\n]+)/,
      /- Date: ([^\n]+)/,
      /- \*\*Date\*\*: ([^\n]+)/,
      /- \*\*Date\*\*: \*\*([^\n]+)\*\*/,
      /Date: ([^\n]+)/,
      /\*\*Date\*\*: ([^\n]+)/,
      /\*\*Date\*\*: \*\*([^\n]+)\*\*/,
      /- \*\*Date\*\*:\s*([^\n]+)/,
      /- \*\*Date\*\*:\s*\*\*([^\n]+)\*\*/
    ];
    
    for (const pattern of datePatterns) {
      const date = extractValue(pattern, content);
      if (date) {
        this.currentMeetingInfo.date = date;
        console.log('Extracted date:', date);
        break;
      }
    }

    // Extract time - try multiple formats
    const timePatterns = [
      /⏰ Time: ([^\n]+)/,
      /- Time: ([^\n]+)/,
      /- \*\*Time\*\*: ([^\n]+)/,
      /- \*\*Time\*\*: \*\*([^\n]+)\*\*/,
      /Time: ([^\n]+)/,
      /\*\*Time\*\*: ([^\n]+)/,
      /\*\*Time\*\*: \*\*([^\n]+)\*\*/,
      /- \*\*Time\*\*:\s*([^\n]+)/,
      /- \*\*Time\*\*:\s*\*\*([^\n]+)\*\*/
    ];
    
    for (const pattern of timePatterns) {
      const time = extractValue(pattern, content);
      if (time) {
        const [startTime, endTime] = time.split(' - ');
        this.currentMeetingInfo.startTime = startTime;
        this.currentMeetingInfo.endTime = endTime;
        console.log('Extracted time:', startTime, 'to', endTime);
        break;
      }
    }

    // Extract type - try multiple formats
    const typePatterns = [
      /🏢 Type: ([^\n]+)/,
      /- Type: ([^\n]+)/,
      /- \*\*Type\*\*: ([^\n]+)/,
      /- \*\*Type\*\*: \*\*([^\n]+)\*\*/,
      /Type: ([^\n]+)/,
      /\*\*Type\*\*: ([^\n]+)/,
      /\*\*Type\*\*: \*\*([^\n]+)\*\*/,
      /- \*\*Type\*\*:\s*([^\n]+)/,
      /- \*\*Type\*\*:\s*\*\*([^\n]+)\*\*/
    ];
    
    for (const pattern of typePatterns) {
      const type = extractValue(pattern, content);
      if (type) {
        this.currentMeetingInfo.meetingType = type;
        console.log('Extracted type:', type);
        break;
      }
    }

    // Extract location - try multiple formats
    const locationPatterns = [
      /📍 Location: ([^\n]+)/,
      /- Location: ([^\n]+)/,
      /- \*\*Location\*\*: ([^\n]+)/,
      /- \*\*Location\*\*: \*\*([^\n]+)\*\*/,
      /Location: ([^\n]+)/,
      /\*\*Location\*\*: ([^\n]+)/,
      /\*\*Location\*\*: \*\*([^\n]+)\*\*/,
      /- \*\*Location\*\*:\s*([^\n]+)/,
      /- \*\*Location\*\*:\s*\*\*([^\n]+)\*\*/
    ];
    
    for (const pattern of locationPatterns) {
      const location = extractValue(pattern, content);
      if (location) {
        this.currentMeetingInfo.location = location;
        console.log('Extracted location:', location);
        break;
      }
    }

    // Extract description - try multiple formats
    const descriptionPatterns = [
      /📝 Description: ([^\n]+)/,
      /- Description: ([^\n]+)/,
      /- \*\*Description\*\*: ([^\n]+)/,
      /- \*\*Description\*\*: \*\*([^\n]+)\*\*/,
      /Description: ([^\n]+)/,
      /\*\*Description\*\*: ([^\n]+)/,
      /\*\*Description\*\*: \*\*([^\n]+)\*\*/,
      /- \*\*Description\*\*:\s*([^\n]+)/,
      /- \*\*Description\*\*:\s*\*\*([^\n]+)\*\*/
    ];
    
    for (const pattern of descriptionPatterns) {
      const description = extractValue(pattern, content);
      if (description) {
        this.currentMeetingInfo.description = description;
        console.log('Extracted description:', description);
        break;
      }
    }
    
    console.log('Final extracted meeting info:', this.currentMeetingInfo);
  }

  /**
   * Check if the assistant is currently asking for specific information
   */
  // Title removed from flow

  private isAskingForDate(): boolean {
    const lastAssistantMessage = this.getLastAssistantMessage();
    if (!lastAssistantMessage) return false;
    const lowerMessage = lastAssistantMessage.toLowerCase();
    const isAsking = lowerMessage.includes('date') || lowerMessage.includes('what date') || lowerMessage.includes('when');
    console.log('isAskingForDate:', isAsking, 'Message:', lastAssistantMessage);
    return isAsking;
  }

  private isAskingForStartTime(): boolean {
    const lastAssistantMessage = this.getLastAssistantMessage();
    if (!lastAssistantMessage) return false;
    const lowerMessage = lastAssistantMessage.toLowerCase();
    const isAsking = (lowerMessage.includes('start') && lowerMessage.includes('time')) || 
                     lowerMessage.includes('what time should the meeting start') ||
                     lowerMessage.includes('what time should it start') ||
                     lowerMessage.includes('start time');
    console.log('isAskingForStartTime:', isAsking, 'Message:', lastAssistantMessage);
    return isAsking;
  }

  private isAskingForEndTime(): boolean {
    const lastAssistantMessage = this.getLastAssistantMessage();
    if (!lastAssistantMessage) return false;
    const lowerMessage = lastAssistantMessage.toLowerCase();
    const isAsking = (lowerMessage.includes('end') && lowerMessage.includes('time')) || 
                     lowerMessage.includes('what time should the meeting end') ||
                     lowerMessage.includes('what time should it end') ||
                     lowerMessage.includes('end time');
    console.log('isAskingForEndTime:', isAsking, 'Message:', lastAssistantMessage);
    return isAsking;
  }

  private isAskingForType(): boolean {
    const lastAssistantMessage = this.getLastAssistantMessage();
    if (!lastAssistantMessage) return false;
    const lowerMessage = lastAssistantMessage.toLowerCase();
    const isAsking = lowerMessage.includes('virtual') || lowerMessage.includes('in-person') || lowerMessage.includes('hybrid') || 
           lowerMessage.includes('type') || lowerMessage.includes('what type');
    console.log('isAskingForType:', isAsking, 'Message:', lastAssistantMessage);
    return isAsking;
  }

  private isAskingForLocation(): boolean {
    const lastAssistantMessage = this.getLastAssistantMessage();
    if (!lastAssistantMessage) return false;
    const lowerMessage = lastAssistantMessage.toLowerCase();
    const isAsking = lowerMessage.includes('location') || lowerMessage.includes('where') || lowerMessage.includes('place');
    console.log('isAskingForLocation:', isAsking, 'Message:', lastAssistantMessage);
    return isAsking;
  }

  private isAskingForDescription(): boolean {
    const lastAssistantMessage = this.getLastAssistantMessage();
    if (!lastAssistantMessage) return false;
    const lowerMessage = lastAssistantMessage.toLowerCase();
    const isAsking = lowerMessage.includes('description') || lowerMessage.includes('details') || lowerMessage.includes('additional');
    console.log('isAskingForDescription:', isAsking, 'Message:', lastAssistantMessage);
    return isAsking;
  }

  /**
   * Get the last assistant message
   */
  private getLastAssistantMessage(): string | undefined {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const message = this.messages[i];
      if (message && message.role === 'assistant') {
        return message.content;
      }
    }
    return undefined;
  }

  /**
   * Find the most recent assistant message that looks like a confirmation summary
   */
  private findRecentConfirmationSummary(): string | undefined {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      const message = this.messages[i];
      if (message && message.role === 'assistant') {
        const text = message.content.toLowerCase();
        if (
          text.includes("i'm going to schedule your meeting from") ||
          text.includes('schedule your meeting from')
        ) {
          return message.content;
        }
      }
    }
    return undefined;
  }

  /**
   * Parse date from user input
   */
  private parseDate(input: string): string {
    const lowerInput = (input || '').toLowerCase().trim();
    
    // Handle special cases
    if (lowerInput.includes('today')) {
      const today = new Date().toISOString().split('T')[0];
      return today || '';
    } else if (lowerInput.includes('tomorrow')) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStr = tomorrow.toISOString().split('T')[0];
      return tomorrowStr || '';
    }
    
    // Parse natural language dates like "ten August twenty twenty five"
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];
    
    const numberWords = [
      'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty',
      'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine', 'thirty', 'thirty-one'
    ];
    
    let day = 1;
    let month = -1;
    let year = new Date().getFullYear();
    
    // Extract day from number words
    for (let i = 0; i < numberWords.length; i++) {
      const word = numberWords[i] ?? '';
      if (word && lowerInput.includes(word)) {
        day = i; // "ten" is at index 10, so day = 10
        break;
      }
    }
    
    // Extract month
    for (let i = 0; i < monthNames.length; i++) {
      const monthName = monthNames[i] ?? '';
      if (monthName && lowerInput.includes(monthName)) {
        month = i; // Month index is 0-based
        break;
      }
    }
    
    // Extract year
    if (lowerInput.includes('twenty') && lowerInput.includes('five')) {
      year = 2025;
    } else if (lowerInput.includes('twenty') && lowerInput.includes('four')) {
      year = 2024;
    }
    
    // If we found both month and day, create the date
    if (month >= 0 && day > 0) {
      const date = new Date(year, month, day);
      const dateStr = date.toISOString().split('T')[0];
      return dateStr || '';
    }
    
    // Try to parse as YYYY-MM-DD
    const dateMatch = (input || '').match(/\d{4}-\d{2}-\d{2}/);
    if (dateMatch) {
      return dateMatch[0];
    }
    
    // If we can't parse it, return empty string instead of raw input
    return '';
  }

  /**
   * Parse time from user input
   */
  private parseTime(input: string): string {
    const lowerInput = (input || '').toLowerCase().trim();
    
    // Handle "five PM" format
    const numberWords = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
    
    // Try to match patterns like "five PM", "5 PM", "5:30 PM", etc.
    const timeMatch = (lowerInput || '').match(/(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve):?(\d{2})?\s*(am|pm)?/i);
    
    if (timeMatch && timeMatch[1]) {
      let hours = parseInt(timeMatch[1]);
      
      // If it's a word, convert to number
      if (isNaN(hours)) {
        const wordIndex = numberWords.indexOf(timeMatch[1].toLowerCase());
        if (wordIndex !== -1) {
          hours = wordIndex + 1;
        } else {
          return ''; // Invalid time format
        }
      }
      
      const minutes = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
      const period = timeMatch[3]?.toLowerCase();
      
      // Convert to 24-hour format
      if (period === 'pm' && hours !== 12) {
        hours += 12;
      } else if (period === 'am' && hours === 12) {
        hours = 0;
      }
      
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
    
    // If we can't parse it, return empty string instead of raw input
    return '';
  }

  /**
   * Parse end time from a range like "From eight to ten PM"
   */
  private parseEndTimeFromRange(input: string): string | null {
    const lowerInput = input.toLowerCase();
    
    // Look for patterns like "from X to Y" or "X to Y"
    const rangeMatch = (lowerInput || '').match(/(?:from\s+)?(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s*:\s*(\d{2}))?\s*(am|pm)?\s+to\s+(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?:\s*:\s*(\d{2}))?\s*(am|pm)?/i);
    
    if (rangeMatch && rangeMatch[4]) {
      // Extract the second time (end time) from the range
      const endTimeStr = rangeMatch[4]; // The second time in the range
      const endMinutes = rangeMatch[5] ? parseInt(rangeMatch[5]) : 0;
      const endPeriod = rangeMatch[6]?.toLowerCase();
      
      let hours = parseInt(endTimeStr);
      if (isNaN(hours)) {
        // Convert word to number
        const numberWords = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
        const wordIndex = numberWords.indexOf(endTimeStr.toLowerCase());
        if (wordIndex !== -1) {
          hours = wordIndex + 1;
        }
      }
      
      if (endPeriod === 'pm' && hours !== 12) {
        hours += 12;
      } else if (endPeriod === 'am' && hours === 12) {
        hours = 0;
      }
      
      return `${hours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
    }
    
    return null;
  }

  /**
   * Handle user confirmation
   */
  private handleConfirmation(confirmed: boolean): void {
    console.log('Handling confirmation:', confirmed);
    console.log('Current meeting info:', this.currentMeetingInfo);
    console.log('Has all required info:', MeetingDetection.hasAllRequiredInfo(this.currentMeetingInfo));
    
    this.awaitingConfirmation = false;
    
    if (confirmed) {
      // User confirmed - store the meeting
      if (MeetingDetection.hasAllRequiredInfo(this.currentMeetingInfo)) {
        const meeting = MeetingDetection.createMeetingFromInfo(this.currentMeetingInfo);
        console.log('User confirmed - storing meeting:', meeting);
        this.storeMeeting(meeting);
        // Reset meeting flow after storing
        this.isInMeetingFlow = false;
        this.currentMeetingInfo = {};
      } else {
        console.log('User confirmed but missing required info - trying to extract from summary');
        // Try to extract from the most recent summary if we have one
        const candidate = this.findRecentConfirmationSummary() || this.getLastAssistantMessage();
        if (candidate) {
          console.log('Found candidate summary, extracting info...');
          this.extractMeetingInfoFromSummary(candidate);
        }
        if (MeetingDetection.hasAllRequiredInfo(this.currentMeetingInfo)) {
          const meeting = MeetingDetection.createMeetingFromInfo(this.currentMeetingInfo);
          console.log('Created meeting object from extracted info:', meeting);
          this.storeMeeting(meeting);
          // Reset meeting flow after storing
          this.isInMeetingFlow = false;
          this.currentMeetingInfo = {};
        } else {
          console.log('Still missing required info after extraction:', this.currentMeetingInfo);
          const missingFields = this.getMissingFields();
          console.log('Missing required fields:', missingFields);
          // Keep meeting flow active to collect missing information
          this.isInMeetingFlow = true;
        }
      }
    } else {
      // User cancelled - reset meeting flow
      console.log('User cancelled - resetting meeting flow');
      this.isInMeetingFlow = false;
      this.currentMeetingInfo = {};
    }
  }

  /**
   * Store the meeting
   */
  private async storeMeeting(meeting: MeetingDetails): Promise<void> {
    console.log('Attempting to store meeting:', meeting);
    try {
      const response = await fetch('/agent/api/meetings/store-llm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          meeting,
          action: 'confirm',
        }),
      });

      console.log('API response status:', response.status);
      const result = await response.json();
      console.log('API response:', result);

      if (response.ok) {
        console.log('Meeting stored successfully:', meeting);
      } else {
        console.error('Failed to store meeting:', response.statusText, result);
      }
    } catch (error) {
      console.error('Error storing meeting:', error);
    }
  }

  /**
   * Get current meeting info
   */
  getCurrentMeetingInfo(): MeetingInfo {
    return { ...this.currentMeetingInfo };
  }

  /**
   * Check if currently in meeting flow
   */
  isInMeetingBookingFlow(): boolean {
    return this.isInMeetingFlow;
  }

  /**
   * Check if awaiting confirmation
   */
  isAwaitingConfirmation(): boolean {
    return this.awaitingConfirmation;
  }

  /**
   * Get missing required fields
   */
  private getMissingFields(): string[] {
    const missingFields = [];
    // Title removed from required fields
    if (!this.currentMeetingInfo.date) missingFields.push('date');
    if (!this.currentMeetingInfo.startTime) missingFields.push('startTime');
    if (!this.currentMeetingInfo.endTime) missingFields.push('endTime');
    if (!this.currentMeetingInfo.meetingType) missingFields.push('meetingType');
    return missingFields;
  }

  /**
   * Check if we should ask for confirmation
   */
  private shouldAskForConfirmation(): boolean {
    return this.isInMeetingFlow && 
           MeetingDetection.hasAllRequiredInfo(this.currentMeetingInfo) && 
           !this.awaitingConfirmation;
  }

  /**
   * Get confirmation message
   */
  private getConfirmationMessage(): string {
    return MeetingDetection.generateConfirmationMessage(this.currentMeetingInfo);
  }

  /**
   * Check if confirmation is needed and return the message
   */
  public checkForConfirmationNeed(): string | null {
    if (this.shouldAskForConfirmation()) {
      this.awaitingConfirmation = true;
      return this.getConfirmationMessage();
    }
    return null;
  }

  /**
   * Reset the tracker
   */
  reset(): void {
    this.messages = [];
    this.currentMeetingInfo = {};
    this.isInMeetingFlow = false;
    this.awaitingConfirmation = false;
  }
} 