"use client";

import { useCallback, useEffect, useState } from "react";
import { useMeetingBooking } from "../context/MeetingBookingContextProvider";
import { BookingStep } from "../lib/meetingTypes";

export const useVoiceMeetingBooking = () => {
  const { state, startBooking, nextStep, updateField, completeBooking } = useMeetingBooking();
  const [isListening, setIsListening] = useState(false);
  const [voiceInput, setVoiceInput] = useState("");

  // Voice command patterns
  const voiceCommands = {
    startBooking: /(book|schedule|create|set up)\s+(a\s+)?meeting/i,
    confirm: /(yes|confirm|okay|sure|proceed|next)/i,
    cancel: /(no|cancel|stop|quit|exit)/i,
    timePattern: /(\d{1,2}):(\d{2})\s*(am|pm)?/i,
    datePattern: /(today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
  };

  // Process voice input for current step
  const processVoiceInput = useCallback((input: string) => {
    if (!state.isBooking || !state.steps[state.currentStep]) return;

    const currentStep = state.steps[state.currentStep];
    const lowerInput = input.toLowerCase();

    // Handle navigation commands
    if (voiceCommands.confirm.test(lowerInput)) {
      nextStep();
      return;
    }

    if (voiceCommands.cancel.test(lowerInput)) {
      // Handle cancellation
      return;
    }

    // Process based on step type
    switch (currentStep.field) {
      // Title removed from flow

      case "date":
        const date = parseDateFromVoice(input);
        if (date) updateField("date", date);
        break;

      case "startTime":
      case "endTime":
        const time = parseTimeFromVoice(input);
        if (time) updateField(currentStep.field, time);
        break;



      case "meetingType":
        const type = parseMeetingTypeFromVoice(input);
        if (type) updateField("meetingType", type);
        break;

      case "location":
        updateField("location", input);
        break;

      case "description":
        updateField("description", input);
        break;
    }
  }, [state.isBooking, state.currentStep, state.steps, voiceCommands, nextStep, updateField]);

  // Parse date from voice input
  const parseDateFromVoice = (input: string): string | null => {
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
  };

  // Parse time from voice input
  const parseTimeFromVoice = (input: string): string | null => {
    const timeMatch = input.match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i);
    if (timeMatch) {
      let hours = parseInt(timeMatch[1]);
      const minutes = timeMatch[2];
      const period = timeMatch[3]?.toLowerCase();

      if (period === "pm" && hours !== 12) hours += 12;
      if (period === "am" && hours === 12) hours = 0;

      return `${hours.toString().padStart(2, '0')}:${minutes}`;
    }
    return null;
  };



  // Parse meeting type from voice input
  const parseMeetingTypeFromVoice = (input: string): string | null => {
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
  };

  // Start voice-controlled booking
  const startVoiceBooking = useCallback(() => {
    startBooking();
    setIsListening(true);
  }, [startBooking]);

  // Handle voice input
  const handleVoiceInput = useCallback((input: string) => {
    setVoiceInput(input);
    processVoiceInput(input);
  }, [processVoiceInput]);

  return {
    isBooking: state.isBooking,
    currentStep: state.steps[state.currentStep],
    isListening,
    voiceInput,
    startVoiceBooking,
    handleVoiceInput,
    setIsListening,
  };
}; 