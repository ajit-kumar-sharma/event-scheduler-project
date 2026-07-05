const db = require('../config/db');
const { uploadToS3 } = require('../utils/s3Upload');
const { subscribeParticipantEmail, publishMeetingNotification } = require('../utils/snsNotify');

/**
 * Get all meetings for a specific event
 * GET /api/events/:eventId/meetings
 */
const getMeetings = async (req, res, next) => {
  const { eventId } = req.params;

  try {
    const result = await db.query(
      'SELECT * FROM meetings WHERE event_id = $1 ORDER BY created_at ASC',
      [eventId]
    );

    // Fetch participants and attachments for each meeting
    const meetings = result.rows;
    for (let i = 0; i < meetings.length; i++) {
      const meetingId = meetings[i].id;
      
      const participants = await db.query('SELECT * FROM participants WHERE meeting_id = $1', [meetingId]);
      meetings[i].participants = participants.rows;

      const attachments = await db.query('SELECT * FROM attachments WHERE meeting_id = $1', [meetingId]);
      meetings[i].attachments = attachments.rows;
    }

    res.json(meetings);
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new meeting under an event
 * POST /api/events/:eventId/meetings
 */
const createMeeting = async (req, res, next) => {
  const { eventId } = req.params;
  const { meeting_link, duration, status, participantEmails } = req.body;

  if (!meeting_link || !duration) {
    res.status(400);
    return next(new Error('Meeting link and duration are required'));
  }

  try {
    // 1. Fetch Event and verify ownership
    const eventResult = await db.query('SELECT * FROM events WHERE id = $1', [eventId]);
    if (eventResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Event not found'));
    }
    const event = eventResult.rows[0];

    if (event.user_id !== req.user.id) {
      res.status(403);
      return next(new Error('Not authorized to add meetings to this event'));
    }

    // 2. Insert Meeting
    const meetingResult = await db.query(
      `INSERT INTO meetings (event_id, meeting_link, duration, status)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [eventId, meeting_link, duration, status || 'scheduled']
    );
    const meeting = meetingResult.rows[0];
    meeting.participants = [];
    meeting.attachments = [];

    // 3. Add participants if provided
    if (participantEmails && Array.isArray(participantEmails)) {
      for (const emailInput of participantEmails) {
        if (!emailInput) continue;
        
        let name = '';
        let email = '';
        
        if (typeof emailInput === 'string') {
          email = emailInput.trim().toLowerCase();
          name = email.split('@')[0]; // fallback name
        } else if (typeof emailInput === 'object' && emailInput.email) {
          email = emailInput.email.trim().toLowerCase();
          name = emailInput.name || email.split('@')[0];
        }

        if (email) {
          const partResult = await db.query(
            'INSERT INTO participants (meeting_id, name, email) VALUES ($1, $2, $3) RETURNING *',
            [meeting.id, name, email]
          );
          meeting.participants.push(partResult.rows[0]);

          // Dynamically subscribe email to AWS SNS topic
          await subscribeParticipantEmail(email);
        }
      }
    }

    // 4. Trigger AWS SNS notification email to all participants
    if (meeting.participants.length > 0) {
      await publishMeetingNotification(event, meeting, meeting.participants, 'CREATED');
    }

    res.status(201).json({
      message: 'Meeting scheduled successfully',
      meeting
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update a meeting under an event
 * PUT /api/events/:eventId/meetings/:id
 */
const updateMeeting = async (req, res, next) => {
  const { eventId, id } = req.params;
  const { meeting_link, duration, status, participantEmails } = req.body;

  try {
    // 1. Fetch Event and check ownership
    const eventResult = await db.query('SELECT * FROM events WHERE id = $1', [eventId]);
    if (eventResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Event not found'));
    }
    const event = eventResult.rows[0];
    if (event.user_id !== req.user.id) {
      res.status(403);
      return next(new Error('Not authorized to modify meetings for this event'));
    }

    // 2. Fetch Meeting
    const meetingResult = await db.query('SELECT * FROM meetings WHERE id = $1 AND event_id = $2', [id, eventId]);
    if (meetingResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Meeting not found'));
    }
    const oldMeeting = meetingResult.rows[0];

    // 3. Update Meeting details
    const updateResult = await db.query(
      `UPDATE meetings
       SET meeting_link = COALESCE($1, meeting_link),
           duration = COALESCE($2, duration),
           status = COALESCE($3, status)
       WHERE id = $4
       RETURNING *`,
      [meeting_link, duration, status, id]
    );
    const updatedMeeting = updateResult.rows[0];

    // 4. Update participants if new list provided
    if (participantEmails && Array.isArray(participantEmails)) {
      // Clear existing participants
      await db.query('DELETE FROM participants WHERE meeting_id = $1', [id]);
      
      const newParticipants = [];
      for (const emailInput of participantEmails) {
        if (!emailInput) continue;
        let name = '';
        let email = '';
        
        if (typeof emailInput === 'string') {
          email = emailInput.trim().toLowerCase();
          name = email.split('@')[0];
        } else if (typeof emailInput === 'object' && emailInput.email) {
          email = emailInput.email.trim().toLowerCase();
          name = emailInput.name || email.split('@')[0];
        }

        if (email) {
          const partResult = await db.query(
            'INSERT INTO participants (meeting_id, name, email) VALUES ($1, $2, $3) RETURNING *',
            [id, name, email]
          );
          newParticipants.push(partResult.rows[0]);
          await subscribeParticipantEmail(email);
        }
      }
      updatedMeeting.participants = newParticipants;
    } else {
      const partResult = await db.query('SELECT * FROM participants WHERE meeting_id = $1', [id]);
      updatedMeeting.participants = partResult.rows;
    }

    // Fetch attachments to return
    const attachResult = await db.query('SELECT * FROM attachments WHERE meeting_id = $1', [id]);
    updatedMeeting.attachments = attachResult.rows;

    // 5. Send SNS Alert: Check if status was updated to cancelled, or just updated
    const actionLabel = status === 'cancelled' ? 'CANCELLED' : 'UPDATED';
    if (updatedMeeting.participants.length > 0) {
      await publishMeetingNotification(event, updatedMeeting, updatedMeeting.participants, actionLabel);
    }

    res.json({
      message: 'Meeting updated successfully',
      meeting: updatedMeeting
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete/Cancel a meeting under an event
 * DELETE /api/events/:eventId/meetings/:id
 */
const deleteMeeting = async (req, res, next) => {
  const { eventId, id } = req.params;

  try {
    // 1. Fetch Event and check ownership
    const eventResult = await db.query('SELECT * FROM events WHERE id = $1', [eventId]);
    if (eventResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Event not found'));
    }
    const event = eventResult.rows[0];
    if (event.user_id !== req.user.id) {
      res.status(403);
      return next(new Error('Not authorized to delete meetings for this event'));
    }

    // 2. Fetch Meeting
    const meetingResult = await db.query('SELECT * FROM meetings WHERE id = $1 AND event_id = $2', [id, eventId]);
    if (meetingResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Meeting not found'));
    }
    const meeting = meetingResult.rows[0];

    // Fetch participants to send cancellation notification
    const participantsResult = await db.query('SELECT * FROM participants WHERE meeting_id = $1', [id]);
    const participants = participantsResult.rows;

    // Send SNS Alert first
    if (participants.length > 0) {
      await publishMeetingNotification(event, meeting, participants, 'CANCELLED');
    }

    // 3. Delete meeting (cascades to participants & attachments in DB)
    await db.query('DELETE FROM meetings WHERE id = $1', [id]);

    res.json({
      message: 'Meeting cancelled and deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add participant to a meeting directly
 * POST /api/meetings/:id/participants
 */
const addParticipant = async (req, res, next) => {
  const { id } = req.params;
  const { name, email } = req.body;

  if (!email) {
    res.status(400);
    return next(new Error('Participant email is required'));
  }

  const cleanName = name || email.split('@')[0];
  const cleanEmail = email.trim().toLowerCase();

  try {
    // Check if meeting exists
    const meetingResult = await db.query('SELECT * FROM meetings WHERE id = $1', [id]);
    if (meetingResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Meeting not found'));
    }
    const meeting = meetingResult.rows[0];

    // Check if participant already added
    const checkPart = await db.query('SELECT * FROM participants WHERE meeting_id = $1 AND email = $2', [id, cleanEmail]);
    if (checkPart.rows.length > 0) {
      res.status(400);
      return next(new Error('Participant already added to this meeting'));
    }

    // Insert participant
    const insertResult = await db.query(
      'INSERT INTO participants (meeting_id, name, email) VALUES ($1, $2, $3) RETURNING *',
      [id, cleanName, cleanEmail]
    );
    const newParticipant = insertResult.rows[0];

    // Subscribe email in AWS SNS
    await subscribeParticipantEmail(cleanEmail);

    // Fetch all participants and event info to publish update
    const allParts = await db.query('SELECT * FROM participants WHERE meeting_id = $1', [id]);
    const eventResult = await db.query('SELECT * FROM events WHERE id = $1', [meeting.event_id]);
    
    if (eventResult.rows.length > 0) {
      await publishMeetingNotification(eventResult.rows[0], meeting, allParts.rows, 'UPDATED');
    }

    res.status(201).json({
      message: 'Participant added successfully',
      participant: newParticipant
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Upload file attachment to S3 and save to DB
 * POST /api/meetings/:id/attachments
 */
const uploadAttachment = async (req, res, next) => {
  const { id } = req.params;
  
  if (!req.file) {
    res.status(400);
    return next(new Error('No file provided for upload'));
  }

  try {
    // Check if meeting exists
    const meetingResult = await db.query('SELECT * FROM meetings WHERE id = $1', [id]);
    if (meetingResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Meeting not found'));
    }

    // Upload to S3 (or local fallback)
    const s3Url = await uploadToS3(req.file);

    // Insert into DB
    const insertResult = await db.query(
      'INSERT INTO attachments (meeting_id, file_name, s3_url) VALUES ($1, $2, $3) RETURNING *',
      [id, req.file.originalname, s3Url]
    );

    res.status(201).json({
      message: 'Attachment uploaded successfully',
      attachment: insertResult.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMeetings,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  addParticipant,
  uploadAttachment
};
