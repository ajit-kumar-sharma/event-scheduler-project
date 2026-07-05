const db = require('../config/db');

/**
 * Get all events (with search & filters)
 * GET /api/events
 */
const getEvents = async (req, res, next) => {
  const { search, category, date } = req.query;
  
  let queryText = `
    SELECT e.*, u.name as owner_name, u.email as owner_email
    FROM events e
    JOIN users u ON e.user_id = u.id
    WHERE 1=1
  `;
  const queryParams = [];
  let paramIndex = 1;

  // Search filter (title or description)
  if (search) {
    queryText += ` AND (e.title ILIKE $${paramIndex} OR e.description ILIKE $${paramIndex})`;
    queryParams.push(`%${search}%`);
    paramIndex++;
  }

  // Category filter
  if (category && category !== 'All') {
    queryText += ` AND e.category = $${paramIndex}`;
    queryParams.push(category);
    paramIndex++;
  }

  // Date filter
  if (date) {
    queryText += ` AND e.date = $${paramIndex}`;
    queryParams.push(date);
    paramIndex++;
  }

  // Order events by date and time
  queryText += ` ORDER BY e.date ASC, e.time ASC`;

  try {
    const result = await db.query(queryText, queryParams);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
};

/**
 * Get single event detail with nested meetings, participants, and attachments
 * GET /api/events/:id
 */
const getEventById = async (req, res, next) => {
  const { id } = req.params;

  try {
    // 1. Get Event details
    const eventResult = await db.query(
      `SELECT e.*, u.name as owner_name, u.email as owner_email 
       FROM events e 
       JOIN users u ON e.user_id = u.id 
       WHERE e.id = $1`,
      [id]
    );

    if (eventResult.rows.length === 0) {
      res.status(404);
      return next(new Error('Event not found'));
    }

    const event = eventResult.rows[0];

    // 2. Get associated meetings
    const meetingsResult = await db.query(
      `SELECT * FROM meetings WHERE event_id = $1 ORDER BY created_at ASC`,
      [id]
    );
    
    const meetings = meetingsResult.rows;

    // 3. For each meeting, get participants and attachments
    for (let i = 0; i < meetings.length; i++) {
      const meetingId = meetings[i].id;
      
      const participantsResult = await db.query(
        `SELECT id, name, email FROM participants WHERE meeting_id = $1`,
        [meetingId]
      );
      meetings[i].participants = participantsResult.rows;

      const attachmentsResult = await db.query(
        `SELECT id, file_name, s3_url FROM attachments WHERE meeting_id = $1`,
        [meetingId]
      );
      meetings[i].attachments = attachmentsResult.rows;
    }

    event.meetings = meetings;
    res.json(event);
  } catch (error) {
    next(error);
  }
};

/**
 * Create a new event
 * POST /api/events
 */
const createEvent = async (req, res, next) => {
  const { title, description, date, time, location, category } = req.body;

  if (!title || !date || !time) {
    res.status(400);
    return next(new Error('Title, date, and time are required'));
  }

  try {
    const result = await db.query(
      `INSERT INTO events (title, description, date, time, location, category, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [title, description, date, time, location, category || 'General', req.user.id]
    );

    res.status(201).json({
      message: 'Event created successfully',
      event: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update an existing event
 * PUT /api/events/:id
 */
const updateEvent = async (req, res, next) => {
  const { id } = req.params;
  const { title, description, date, time, location, category } = req.body;

  try {
    // Check if event exists
    const eventCheck = await db.query('SELECT * FROM events WHERE id = $1', [id]);
    if (eventCheck.rows.length === 0) {
      res.status(404);
      return next(new Error('Event not found'));
    }

    const event = eventCheck.rows[0];

    // Check ownership
    if (event.user_id !== req.user.id) {
      res.status(403);
      return next(new Error('Not authorized to update this event'));
    }

    // Update event columns
    const result = await db.query(
      `UPDATE events
       SET title = COALESCE($1, title),
           description = COALESCE($2, description),
           date = COALESCE($3, date),
           time = COALESCE($4, time),
           location = COALESCE($5, location),
           category = COALESCE($6, category)
       WHERE id = $7
       RETURNING *`,
      [title, description, date, time, location, category, id]
    );

    res.json({
      message: 'Event updated successfully',
      event: result.rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete an event
 * DELETE /api/events/:id
 */
const deleteEvent = async (req, res, next) => {
  const { id } = req.params;

  try {
    // Check if event exists
    const eventCheck = await db.query('SELECT * FROM events WHERE id = $1', [id]);
    if (eventCheck.rows.length === 0) {
      res.status(404);
      return next(new Error('Event not found'));
    }

    const event = eventCheck.rows[0];

    // Check ownership
    if (event.user_id !== req.user.id) {
      res.status(403);
      return next(new Error('Not authorized to delete this event'));
    }

    // Delete event (cascades to meetings, participants, attachments)
    await db.query('DELETE FROM events WHERE id = $1', [id]);

    res.json({
      message: 'Event deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent
};
