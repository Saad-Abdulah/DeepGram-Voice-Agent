"use client";

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import type { MeetingDetails } from '../lib/meetingTypes';
import { MeetingDetection } from '../lib/meetingDetection';
import type { MeetingInfo } from '../lib/meetingDetection';
import { ConversationTracker } from '../lib/conversationTracker';

interface MeetingState {
  isCollecting: boolean;
  currentMeeting: Partial<MeetingDetails> | null;
  needsConfirmation: boolean;
  confirmationData: MeetingDetails | null;
}

interface MeetingContextType {
  meetingState: MeetingState;
  startMeetingCollection: () => void;
  updateMeetingData: (field: keyof MeetingDetails, value: any) => void;
  setConfirmationData: (meeting: MeetingDetails) => void;
  confirmMeeting: () => Promise<boolean>;
  cancelMeeting: () => void;
  resetMeetingState: () => void;
  checkForConfirmation: (message: string) => boolean;
  processAssistantMessage: (message: string) => void;
  processUserMessage: (message: string) => void;
}

const MeetingContext = createContext<MeetingContextType | undefined>(undefined);

export const useMeeting = () => {
  const context = useContext(MeetingContext);
  if (!context) {
    throw new Error('useMeeting must be used within a MeetingProvider');
  }
  return context;
};

interface MeetingProviderProps {
  children: React.ReactNode;
}

export const MeetingProvider: React.FC<MeetingProviderProps> = ({ children }) => {
  const conversationTracker = useRef(new ConversationTracker());
  
  const [meetingState, setMeetingState] = useState<MeetingState>({
    isCollecting: false,
    currentMeeting: null,
    needsConfirmation: false,
    confirmationData: null,
  });

  const startMeetingCollection = useCallback(() => {
    setMeetingState(prev => ({
      ...prev,
      isCollecting: true,
      currentMeeting: {
        id: `meeting_${Date.now()}`,
        description: '',
        date: '',
        startTime: '',
        endTime: '',
  
        organizer: 'user@example.com',
        location: '',
        meetingType: 'virtual',
        status: 'pending',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      needsConfirmation: false,
      confirmationData: null,
    }));
  }, []);

  const updateMeetingData = useCallback((field: keyof MeetingDetails, value: any) => {
    setMeetingState(prev => ({
      ...prev,
      currentMeeting: prev.currentMeeting ? {
        ...prev.currentMeeting,
        [field]: value,
      } : null,
    }));
  }, []);

  const setConfirmationData = useCallback((meeting: MeetingDetails) => {
    setMeetingState(prev => ({
      ...prev,
      needsConfirmation: true,
      confirmationData: meeting,
    }));
  }, []);

  const confirmMeeting = useCallback(async (): Promise<boolean> => {
    if (!meetingState.confirmationData) {
      return false;
    }

    try {
      const response = await fetch('/agent/api/meetings/store-llm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          meeting: meetingState.confirmationData,
          action: 'confirm',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Meeting stored successfully:', result);
        resetMeetingState();
        return true;
      } else {
        console.error('Failed to store meeting:', response.statusText);
        return false;
      }
    } catch (error) {
      console.error('Error storing meeting:', error);
      return false;
    }
  }, [meetingState.confirmationData]);

  const cancelMeeting = useCallback(() => {
    setMeetingState(prev => ({
      ...prev,
      needsConfirmation: false,
      confirmationData: null,
    }));
  }, []);

  const resetMeetingState = useCallback(() => {
    setMeetingState({
      isCollecting: false,
      currentMeeting: null,
      needsConfirmation: false,
      confirmationData: null,
    });
  }, []);

  const checkForConfirmation = useCallback((message: string): boolean => {
    return MeetingDetection.isConfirmationRequest(message);
  }, []);

  const processAssistantMessage = useCallback((message: string) => {
    conversationTracker.current.addMessage('assistant', message);
  }, []);

  const processUserMessage = useCallback((message: string) => {
    conversationTracker.current.addMessage('user', message);
  }, []);

  const value: MeetingContextType = {
    meetingState,
    startMeetingCollection,
    updateMeetingData,
    setConfirmationData,
    confirmMeeting,
    cancelMeeting,
    resetMeetingState,
    checkForConfirmation,
    processAssistantMessage,
    processUserMessage,
  };

  return (
    <MeetingContext.Provider value={value}>
      {children}
    </MeetingContext.Provider>
  );
}; 