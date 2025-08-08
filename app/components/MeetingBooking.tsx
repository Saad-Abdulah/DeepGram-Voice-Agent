"use client";

import React, { useState, useEffect } from "react";
import { useMeetingBooking } from "../context/MeetingBookingContextProvider";
import type { BookingStep } from "../lib/meetingTypes";

interface MeetingBookingProps {
  isVisible: boolean;
  onClose: () => void;
}

export const MeetingBooking: React.FC<MeetingBookingProps> = ({ isVisible, onClose }) => {
    const { state, nextStep, previousStep, updateField, completeBooking, cancelBooking } = useMeetingBooking();
  const [currentValue, setCurrentValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const currentStep = state.steps[state.currentStep];

  useEffect(() => {
    if (currentStep) {
      const fieldValue = state.meetingData[currentStep.field];
      setCurrentValue(fieldValue || "");
      setError(null);
    }
  }, [currentStep, state.meetingData]);

  const handleInputChange = (value: string) => {
    setCurrentValue(value);
    setError(null);
  };

  const handleNext = () => {
    if (!currentStep) return;

    // Validate current field
    if (currentStep.required && !currentValue.trim()) {
      setError("This field is required");
      return;
    }

    if (currentStep.validation) {
      const validationError = currentStep.validation(currentValue);
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    // Update the field value
    updateField(currentStep.field, currentValue);

    // Move to next step
    nextStep();
  };

  const handlePrevious = () => {
    previousStep();
  };

  const handleComplete = async () => {
    try {
      const meeting = await completeBooking();
      console.log("Meeting booked successfully:", meeting);
      
      // Show success toast
      setSuccessMessage(`Meeting booked successfully!`);
      setShowSuccessToast(true);
      
      // Close modal after 2 seconds
      setTimeout(() => {
        setShowSuccessToast(false);
        onClose();
      }, 2000);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to book meeting");
    }
  };

  const handleCancel = () => {
    cancelBooking();
    onClose();
  };

  const renderInput = (step: BookingStep) => {
    const commonProps = {
      value: currentValue,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => 
        handleInputChange(e.target.value),
      className: "w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500",
      placeholder: step.type === 'date' ? 'e.g., 2025-08-10' : step.type === 'time' ? 'e.g., 11:00 PM or 23:00' : `Enter ${step.name.toLowerCase()}`,
    };

    switch (step.type) {
      case "text":
        return <input type="text" {...commonProps} />;
      
      case "date":
        return <input type="date" {...commonProps} placeholder="e.g., 2025-08-10" />;
      
      case "time":
        return <input type="time" {...commonProps} placeholder="e.g., 23:00" />;
      
      case "email":
        return <input type="email" {...commonProps} />;
      
      case "textarea":
        return (
          <textarea
            {...commonProps}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        );
      
      case "select":
        return (
          <select {...commonProps}>
            <option value="">Select {step.name.toLowerCase()}</option>
            {step.options?.map((option) => (
              <option key={option} value={option}>
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </option>
            ))}
          </select>
        );
      
      default:
        return <input type="text" {...commonProps} />;
    }
  };

  if (!isVisible || !state.isBooking) {
    return null;
  }

  return (
    <>
      {/* Success Toast */}
      {showSuccessToast && (
        <div className="fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-[60] animate-in slide-in-from-right duration-300">
          <div className="flex items-center space-x-2">
            <span className="text-xl">✅</span>
            <span>{successMessage}</span>
          </div>
        </div>
      )}
      
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Book a Meeting</h2>
          <button
            onClick={handleCancel}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        {/* Progress indicator */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span>Step {state.currentStep + 1} of {state.steps.length}</span>
            <span>{Math.round(((state.currentStep + 1) / state.steps.length) * 100)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${((state.currentStep + 1) / state.steps.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Current step */}
        {currentStep && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium mb-2">{currentStep.question}</h3>
              {renderInput(currentStep)}
            </div>

            {error && (
              <div className="text-red-600 text-sm">{error}</div>
            )}

            {/* Navigation buttons */}
            <div className="flex justify-between pt-4">
              <button
                onClick={handlePrevious}
                disabled={state.currentStep === 0}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>

              {state.isComplete ? (
                <button
                  onClick={handleComplete}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Book Meeting
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  Next
                </button>
              )}
            </div>
          </div>
        )}

        {/* Summary on last step */}
        {state.isComplete && (
          <div className="mt-6 p-4 bg-gray-50 rounded-md">
            <h4 className="font-medium mb-2">Meeting Summary:</h4>
            <div className="text-sm space-y-1">
              <p><strong>Date:</strong> {state.meetingData.date}</p>
              <p><strong>Time:</strong> {state.meetingData.startTime} - {state.meetingData.endTime}</p>
              <p><strong>Type:</strong> {state.meetingData.meetingType}</p>
              {state.meetingData.location && (
                <p><strong>Location:</strong> {state.meetingData.location}</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}; 