// Meeting booking types and interfaces

export interface MeetingDetails {
  id: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  organizer: string;
  location?: string;
  meetingType: 'in-person' | 'virtual' | 'hybrid';
  status: 'pending' | 'confirmed' | 'cancelled';
  createdAt: string;
  updatedAt: string;
}

export interface MeetingRequest {
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  organizer: string;
  location?: string;
  meetingType: 'in-person' | 'virtual' | 'hybrid';
}

export interface BookingStep {
  id: string;
  name: string;
  question: string;
  field: keyof MeetingRequest;
  type: 'text' | 'date' | 'time' | 'email' | 'select' | 'textarea';
  required: boolean;
  options?: string[];
  validation?: (value: string) => string | null;
}

export interface BookingState {
  isBooking: boolean;
  currentStep: number;
  meetingData: Partial<MeetingRequest>;
  steps: BookingStep[];
  isComplete: boolean;
}

export interface BookingContext {
  state: BookingState;
  startBooking: () => void;
  nextStep: () => void;
  previousStep: () => void;
  updateField: (field: keyof MeetingRequest, value: string) => void;
  completeBooking: () => Promise<MeetingDetails>;
  cancelBooking: () => void;
  resetBooking: () => void;
}

// Validation functions
export const validateEmail = (email: string): string | null => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) ? null : 'Please enter a valid email address';
};

export const validateTime = (time: string): string | null => {
  const timeRegex24 = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  const timeRegex12 = /^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i;
  return (timeRegex24.test(time) || timeRegex12.test(time)) ? null : 'Please enter a valid time (e.g., 11:00 PM or 23:00)';
};

export const validateDate = (date: string): string | null => {
  const selectedDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return selectedDate >= today ? null : 'Please select a future date';
};

export const validateRequired = (value: string): string | null => {
  return value.trim().length > 0 ? null : 'This field is required';
};

// Default booking steps
export const DEFAULT_BOOKING_STEPS: BookingStep[] = [
  {
    id: 'date',
    name: 'Meeting Date',
    question: 'What date would you like to schedule the meeting for? For example, 10 August, 2025',
    field: 'date',
    type: 'date',
    required: true,
    validation: validateDate,
  },
  {
    id: 'startTime',
    name: 'Start Time',
    question: 'What time should the meeting start? For example, 11:00 PM',
    field: 'startTime',
    type: 'time',
    required: true,
    validation: validateTime,
  },
  {
    id: 'endTime',
    name: 'End Time',
    question: 'What time should the meeting end? For example, 11:30 PM',
    field: 'endTime',
    type: 'time',
    required: true,
    validation: validateTime,
  },

  {
    id: 'meetingType',
    name: 'Meeting Type',
    question: 'What type of meeting is this?',
    field: 'meetingType',
    type: 'select',
    required: true,
    options: ['in-person', 'virtual', 'hybrid'],
  },
  {
    id: 'location',
    name: 'Location',
    question: 'Where will the meeting take place? (Room, address, or video call link)',
    field: 'location',
    type: 'text',
    required: false,
  },
  {
    id: 'description',
    name: 'Description',
    question: 'Any additional details about the meeting?',
    field: 'description',
    type: 'textarea',
    required: false,
  },
];

// Helper functions
export const formatMeetingTime = (date: string, startTime: string, endTime: string): string => {
  const meetingDate = new Date(date);
  const day = meetingDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  return `${day} from ${startTime} to ${endTime}`;
};

export const generateMeetingId = (): string => {
  return `meeting_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

 