const { PublishCommand, SubscribeCommand } = require('@aws-sdk/client-sns');
const { snsClient } = require('../config/aws');
require('dotenv').config();

const topicArn = process.env.SNS_TOPIC_ARN;

/**
 * Subscribes a participant's email to the AWS SNS Topic.
 * @param {string} email - Participant email address
 */
const subscribeParticipantEmail = async (email) => {
  if (!snsClient || !topicArn) {
    console.log(`[SNS-Fallback] Skipping dynamic subscription for ${email} (SNS not configured).`);
    return;
  }

  try {
    const command = new SubscribeCommand({
      TopicArn: topicArn,
      Protocol: 'email',
      Endpoint: email
    });
    
    await snsClient.send(command);
    console.log(`[SNS] Subscription request sent to SNS for email: ${email}. Note: Participant must confirm the email subscription.`);
  } catch (error) {
    console.error(`[SNS] Failed to subscribe email ${email}:`, error.message);
  }
};

/**
 * Publishes a meeting notification to the AWS SNS Topic.
 * @param {object} event - Associated Event details (title, date, time, location)
 * @param {object} meeting - Meeting details (meeting_link, duration, status)
 * @param {array} participants - List of participant objects [{name, email}]
 * @param {string} action - 'CREATED' | 'UPDATED' | 'CANCELLED'
 */
const publishMeetingNotification = async (event, meeting, participants, action) => {
  const subject = `Meeting Alert: [${action}] ${event.title}`;
  
  const participantListStr = participants.length > 0 
    ? participants.map(p => `- ${p.name} (${p.email})`).join('\n') 
    : 'No participants registered yet.';

  const message = `
Hello,

A meeting has been ${action.toLowerCase()} for the following event:

Event Title: ${event.title}
Description: ${event.description || 'No description provided.'}
Category/Type: ${event.category || 'General'}
Date: ${new Date(event.date).toLocaleDateString()}
Time: ${event.time}
Location: ${event.location || 'Virtual'}

Meeting Link: ${meeting.meeting_link}
Duration: ${meeting.duration} minutes
Status: ${meeting.status.toUpperCase()}

Participants Invited:
${participantListStr}

Please check the system or your calendar for updates.
`;

  if (!snsClient || !topicArn) {
    console.log(`
====== [SNS Fallback Notification] ======
Action: ${action}
Subject: ${subject}
Message Body:
${message}
========================================
`);
    return;
  }

  try {
    const command = new PublishCommand({
      TopicArn: topicArn,
      Subject: subject,
      Message: message
    });

    const response = await snsClient.send(command);
    console.log(`[SNS] Notification successfully published. MessageId: ${response.MessageId}`);
  } catch (error) {
    console.error(`[SNS] Error publishing notification:`, error.message);
    console.log(`[SNS-Fallback] Logging simulated message due to error: \n${message}`);
  }
};

module.exports = {
  subscribeParticipantEmail,
  publishMeetingNotification
};
