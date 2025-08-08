"use client";

import React from "react";
import { useMeetingBooking } from "../context/MeetingBookingContextProvider";

export const MeetingBookingTest: React.FC = () => {
  const { startBooking } = useMeetingBooking();

  const handleStartBooking = () => {
    startBooking();
  };

  return (
    <div className="fixed bottom-4 left-4 bg-white/10 backdrop-blur-sm rounded-lg p-4 border border-white/20 text-white text-sm">
      <h3 className="font-semibold mb-2">Meeting Booking Test</h3>
      <button
        onClick={handleStartBooking}
        className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-xs"
      >
        Start Booking
      </button>
    </div>
  );
}; 