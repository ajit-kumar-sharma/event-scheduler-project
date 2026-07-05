/**
 * Integration Test Script for Cloud-Based Event & Meeting Scheduler API
 * Run this while the Express server is running on http://localhost:5000.
 * Execute with: node test-api.js
 */

const BASE_URL = 'http://localhost:5000/api';
const randomSuffix = Math.floor(Math.random() * 10000);
const testUser = {
  name: 'Test Administrator',
  email: `testadmin_${randomSuffix}@example.com`,
  password: 'testsecurepassword123'
};

let authToken = '';
let createdEventId = null;
let createdMeetingId = null;

async function runTests() {
  console.log('🚀 Starting API Integration Test Suite...\n');

  try {
    // 1. Healthcheck
    console.log('Step 1: Checking API Healthcheck...');
    const healthRes = await fetch(`${BASE_URL}/health`);
    const healthData = await healthRes.json();
    console.log(`✅ Healthcheck response:`, healthData);

    // 2. Register User
    console.log('\nStep 2: Registering a new user...');
    const registerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    const registerData = await registerRes.json();
    if (!registerRes.ok) throw new Error(`Registration failed: ${registerData.message}`);
    console.log(`✅ Registered user successfully:`, registerData.user.email);

    // 3. Login User
    console.log('\nStep 3: Logging in the registered user...');
    const loginRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testUser.email, password: testUser.password })
    });
    const loginData = await loginRes.json();
    if (!loginRes.ok) throw new Error(`Login failed: ${loginData.message}`);
    authToken = loginData.token;
    console.log(`✅ Login successful. Received JWT token.`);

    // 4. Fetch User Profile
    console.log('\nStep 4: Fetching user profile (Protected route)...');
    const profileRes = await fetch(`${BASE_URL}/auth/profile`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const profileData = await profileRes.json();
    if (!profileRes.ok) throw new Error(`Profile fetch failed: ${profileData.message}`);
    console.log(`✅ Profile retrieved: Name="${profileData.name}", Role="${profileData.role}"`);

    // 5. Create Event
    console.log('\nStep 5: Creating an event block...');
    const eventPayload = {
      title: 'Monthly Tech Conference',
      description: 'A cloud-based event to discuss system architecture deployment options.',
      date: '2026-10-15',
      time: '14:30:00',
      location: 'AWS Webcast / Zoom Room C',
      category: 'Conference'
    };
    const eventRes = await fetch(`${BASE_URL}/events`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(eventPayload)
    });
    const eventData = await eventRes.json();
    if (!eventRes.ok) throw new Error(`Event creation failed: ${eventData.message}`);
    createdEventId = eventData.event.id;
    console.log(`✅ Event created successfully with ID: ${createdEventId}`);

    // 6. Update Event
    console.log('\nStep 6: Updating the event details...');
    const updatedPayload = {
      title: 'Monthly Tech Conference - AWS Focus',
      description: 'Discussing S3 and SNS cloud integrations.',
      location: 'AWS Webcast / Zoom Room Alpha'
    };
    const updateEventRes = await fetch(`${BASE_URL}/events/${createdEventId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(updatedPayload)
    });
    const updateEventData = await updateEventRes.json();
    if (!updateEventRes.ok) throw new Error(`Event update failed: ${updateEventData.message}`);
    console.log(`✅ Event updated successfully. Title is now: "${updateEventData.event.title}"`);

    // 7. Create Meeting Nested Under Event
    console.log('\nStep 7: Scheduling a virtual meeting nested under this event...');
    const meetingPayload = {
      meeting_link: 'https://meet.google.com/abc-xyz-123',
      duration: 45,
      status: 'scheduled',
      participantEmails: ['team-dev1@example.com', 'team-dev2@example.com']
    };
    const meetingRes = await fetch(`${BASE_URL}/events/${createdEventId}/meetings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(meetingPayload)
    });
    const meetingData = await meetingRes.json();
    if (!meetingRes.ok) throw new Error(`Meeting scheduling failed: ${meetingData.message}`);
    createdMeetingId = meetingData.meeting.id;
    console.log(`✅ Meeting scheduled successfully. ID: ${createdMeetingId}, Link: "${meetingData.meeting.meeting_link}"`);

    // 8. Add Participant to Meeting
    console.log('\nStep 8: Adding a participant directly to the meeting...');
    const participantPayload = {
      name: 'Cloud Engineer',
      email: 'cloud-eng@example.com'
    };
    const partRes = await fetch(`${BASE_URL}/meetings/${createdMeetingId}/participants`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(participantPayload)
    });
    const partData = await partRes.json();
    if (!partRes.ok) throw new Error(`Participant addition failed: ${partData.message}`);
    console.log(`✅ Participant added successfully: "${partData.participant.name}" (${partData.participant.email})`);

    // 9. Fetch Dashboard Stats
    console.log('\nStep 9: Querying user dashboard stats...');
    const statsRes = await fetch(`${BASE_URL}/dashboard/stats`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const statsData = await statsRes.json();
    if (!statsRes.ok) throw new Error(`Dashboard fetch failed: ${statsData.message}`);
    console.log(`✅ Stats retrieved:`, statsData.stats);
    console.log(`✅ Upcoming meetings list count:`, statsData.upcomingMeetingsList.length);

    // 10. Clean up: Delete Event (cascades to meeting, participants, etc.)
    console.log('\nStep 10: Cleaning up (Deleting event, meetings, and participant links)...');
    const deleteRes = await fetch(`${BASE_URL}/events/${createdEventId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    const deleteData = await deleteRes.json();
    if (!deleteRes.ok) throw new Error(`Event deletion failed: ${deleteRes.message}`);
    console.log(`✅ Event and cascading entities cleaned up successfully.`);

    console.log('\n🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! The backend matches all specifications.');

  } catch (error) {
    console.error('\n❌ TEST RUN ENCOUNTERED AN ERROR:', error.message);
    process.exit(1);
  }
}

runTests();
