"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { 
  MeetingDetails, 
  MeetingRequest, 
  BookingStep, 
  BookingState, 
  BookingContext as BookingContextType,
  DEFAULT_BOOKING_STEPS,
  generateMeetingId,

  formatMeetingTime
} from "../lib/meetingTypes";

const MeetingBookingContext = createContext<BookingContextType | undefined>(undefined);

interface MeetingBookingProviderProps {
  children: ReactNode;
}

export const MeetingBookingProvider: React.FC<MeetingBookingProviderProps> = ({ children }) => {
  const [state, setState] = useState<BookingState>({
    isBooking: false,
    currentStep: 0,
    meetingData: {},
    steps: DEFAULT_BOOKING_STEPS,
    isComplete: false,
  });

  const startBooking = useCallback(() => {
    setState(prev => ({
      ...prev,
      isBooking: true,
      currentStep: 0,
      meetingData: {},
      isComplete: false,
    }));
  }, []);

  const nextStep = useCallback(() => {
    setState(prev => {
      const nextStepIndex = prev.currentStep + 1;
      const isComplete = nextStepIndex >= prev.steps.length;
      
      return {
        ...prev,
        currentStep: nextStepIndex,
        isComplete,
      };
    });
  }, []);

  const previousStep = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: Math.max(0, prev.currentStep - 1),
      isComplete: false,
    }));
  }, []);

  const updateField = useCallback((field: keyof MeetingRequest, value: string) => {
    setState(prev => ({
      ...prev,
      meetingData: {
        ...prev.meetingData,
        [field]: value,
      },
    }));
  }, []);

  const completeBooking = useCallback(async (): Promise<MeetingDetails> => {
    const meetingData = state.meetingData as MeetingRequest;
    
    // Validate all required fields
    const currentStep = state.steps[state.currentStep];
    if (currentStep && currentStep.validation) {
      const error = currentStep.validation(meetingData[currentStep.field] || '');
      if (error) {
        throw new Error(error);
      }
    }

    // Create meeting details
    const meeting: MeetingDetails = {
      id: generateMeetingId(),
      description: meetingData.description,
      date: meetingData.date,
      startTime: meetingData.startTime,
      endTime: meetingData.endTime,

      organizer: meetingData.organizer || 'user@example.com', // Default organizer
      location: meetingData.location,
      meetingType: meetingData.meetingType,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Store meeting via API
    try {
      const response = await fetch('/agent/api/meetings/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(meeting),
      });
      
      if (!response.ok) {
        throw new Error('Failed to store meeting');
      }
      
      console.log('Meeting booked and stored:', meeting);
    } catch (error) {
      console.error('Failed to store meeting:', error);
      // Don't throw error to avoid breaking the booking flow
    }

    // Reset booking state
    setState(prev => ({
      ...prev,
      isBooking: false,
      currentStep: 0,
      meetingData: {},
      isComplete: false,
    }));

    return meeting;
  }, [state]);

  const cancelBooking = useCallback(() => {
    setState(prev => ({
      ...prev,
      isBooking: false,
      currentStep: 0,
      meetingData: {},
      isComplete: false,
    }));
  }, []);

  const resetBooking = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentStep: 0,
      meetingData: {},
      isComplete: false,
    }));
  }, []);

  const value: BookingContextType = {
    state,
    startBooking,
    nextStep,
    previousStep,
    updateField,
    completeBooking,
    cancelBooking,
    resetBooking,
  };

  return (
    <MeetingBookingContext.Provider value={value}>
      {children}
    </MeetingBookingContext.Provider>
  );
};

export const useMeetingBooking = (): BookingContextType => {
  const context = useContext(MeetingBookingContext);
  if (context === undefined) {
    throw new Error("useMeetingBooking must be used within a MeetingBookingProvider");
  }
  return context;
}; 