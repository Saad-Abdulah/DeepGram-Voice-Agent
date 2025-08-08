const testMeeting = {
  id: "meeting_test_123",
  description: "A test meeting for verification",
  date: "2025-08-08",
  startTime: "14:00",
  endTime: "15:00",

  organizer: "user@example.com",
  location: "Conference Room A",
  meetingType: "virtual",
  status: "pending",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

async function testMeetingAPI() {
  console.log('Testing meeting API...');
  
  try {
    const response = await fetch('http://localhost:3000/agent/api/meetings/store-llm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        meeting: testMeeting,
        action: 'confirm',
      }),
    });

    const result = await response.json();
    console.log('API Response:', result);
    
    if (response.ok) {
      console.log('✅ Meeting API test passed!');
    } else {
      console.log('❌ Meeting API test failed:', result);
    }
  } catch (error) {
    console.error('❌ Error testing meeting API:', error);
  }
}

// Run the test
testMeetingAPI(); 