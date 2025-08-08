import type { MeetingDetails } from './meetingTypes';

export interface MeetingInfo {
  date?: string;
  startTime?: string;
  endTime?: string;
  meetingType?: string;

  location?: string;
  description?: string;
}

export class MeetingDetection {
  private static readonly CONFIRMATION_PATTERNS = [
    /is this correct\?/i,
    /please say 'yes' to confirm/i,
    /please say yes to confirm/i,
    /is this right\?/i,
    /confirm or cancel/i,
    /yes to confirm or no to cancel/i,
    /i'm going to schedule your meeting/i,
    /respond with yes or no to proceed/i,
    /i'm going to schedule your meeting.*from.*to.*at.*respond with yes or no to proceed/i,
    /i'm going to schedule your meeting from .* to .* on .* at .* respond with yes or no to proceed/i
  ];

  private static readonly MEETING_PATTERNS = [
    /book a meeting/i,
    /schedule a meeting/i,
    /set up a meeting/i,
    /create a meeting/i,
    /start scheduling/i,
    /start.*scheduling.*meeting/i,
    /let's start.*scheduling/i,
    /let's start.*meeting/i,
    /want to schedule/i,
    /want to book/i,
    /need to schedule/i,
    /need to book/i
  ];

  /**
   * Check if a message is asking for confirmation
   */
  static isConfirmationRequest(message: string): boolean {
    return this.CONFIRMATION_PATTERNS.some(pattern => pattern.test(message));
  }

  /**
   * Check if a message is about starting a meeting booking
   */
  static isMeetingRequest(message: string): boolean {
    return this.MEETING_PATTERNS.some(pattern => pattern.test(message));
  }

  /**
   * Generate confirmation message for meeting
   */
  static generateConfirmationMessage(meetingInfo: MeetingInfo): string {
    const startTime = meetingInfo.startTime || 'TBD';
    const endTime = meetingInfo.endTime || 'TBD';
    const location = meetingInfo.location || 'TBD';
    const date = meetingInfo.date || 'TBD';
    return `I'm going to schedule your meeting from ${startTime} to ${endTime} on ${date} at ${location}. Respond with yes or no to proceed.`;
  }

  /**
   * Extract meeting information from a conversation
   */
  static extractMeetingInfo(messages: string[]): MeetingInfo {
    const info: MeetingInfo = {};

    for (const message of messages) {
      const lowerMessage = message.toLowerCase();

      // Extract date
      if (lowerMessage.includes('date') && !info.date) {
        const match = message.match(/date[:\s]+([^.!?]+)/i);
        if (match && match[1]) {
          info.date = match[1].trim();
        }
      }

      // Extract start time
      if ((lowerMessage.includes('start') || lowerMessage.includes('begin')) && !info.startTime) {
        const match = message.match(/(?:start|begin)[:\s]+([^.!?]+)/i);
        if (match && match[1]) {
          info.startTime = match[1].trim();
        }
      }

      // Extract end time
      if (lowerMessage.includes('end') && !info.endTime) {
        const match = message.match(/end[:\s]+([^.!?]+)/i);
        if (match && match[1]) {
          info.endTime = match[1].trim();
        }
      }

      // Extract meeting type
      if (lowerMessage.includes('type') && !info.meetingType) {
        if (lowerMessage.includes('virtual')) {
          info.meetingType = 'virtual';
        } else if (lowerMessage.includes('in-person')) {
          info.meetingType = 'in-person';
        } else if (lowerMessage.includes('hybrid')) {
          info.meetingType = 'hybrid';
        }
      }

      

      // Extract location
      if (lowerMessage.includes('location') && !info.location) {
        const match = message.match(/location[:\s]+([^.!?]+)/i);
        if (match && match[1]) {
          info.location = match[1].trim();
        }
      }

      // Extract description
      if (lowerMessage.includes('description') && !info.description) {
        const match = message.match(/description[:\s]+([^.!?]+)/i);
        if (match && match[1]) {
          info.description = match[1].trim();
        }
      }
    }

    return info;
  }

  /**
   * Check if all required meeting information has been collected
   */
  static hasAllRequiredInfo(info: MeetingInfo): boolean {
    return !!(
      info.date &&
      info.startTime &&
      info.endTime &&
      info.meetingType
    );
  }

  /**
   * Create a complete meeting object from extracted info
   */
  static createMeetingFromInfo(info: MeetingInfo): MeetingDetails {
    return {
      id: `meeting_${Date.now()}`,
      description: info.description || '',
      date: info.date || '',
      startTime: info.startTime || '',
      endTime: info.endTime || '',

      organizer: 'user@example.com',
      location: info.location || '',
      meetingType: (info.meetingType as 'in-person' | 'virtual' | 'hybrid') || 'virtual',
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
} 