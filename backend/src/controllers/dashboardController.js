const db = require('../config/db');

/**
 * Get dashboard stats and upcoming meetings feed
 * GET /api/dashboard/stats
 */
const getStats = async (req, res, next) => {
  const userId = req.user.id;

  try {
    // 1. Total events owned by the user
    const totalEventsRes = await db.query(
      'SELECT COUNT(*) FROM events WHERE user_id = $1',
      [userId]
    );

    // 2. Events owned by the user scheduled for today
    const todayEventsRes = await db.query(
      'SELECT COUNT(*) FROM events WHERE user_id = $1 AND date = CURRENT_DATE',
      [userId]
    );

    // 3. Upcoming meetings (status is 'scheduled' and event date is >= today)
    const upcomingMeetingsRes = await db.query(
      `SELECT COUNT(*) 
       FROM meetings m 
       JOIN events e ON m.event_id = e.id 
       WHERE e.user_id = $1 AND m.status = 'scheduled' AND e.date >= CURRENT_DATE`,
      [userId]
    );

    // 4. Completed meetings (status is 'completed')
    const completedMeetingsRes = await db.query(
      `SELECT COUNT(*) 
       FROM meetings m 
       JOIN events e ON m.event_id = e.id 
       WHERE e.user_id = $1 AND m.status = 'completed'`,
      [userId]
    );

    // 5. Fetch a list of the next 5 upcoming meetings for display in the dashboard activity feed
    const upcomingFeedRes = await db.query(
      `SELECT m.*, e.title as event_title, e.date as event_date, e.time as event_time, e.location as event_location, e.category as event_category
       FROM meetings m
       JOIN events e ON m.event_id = e.id
       WHERE e.user_id = $1 AND m.status = 'scheduled' AND e.date >= CURRENT_DATE
       ORDER BY e.date ASC, e.time ASC
       LIMIT 5`,
      [userId]
    );

    res.json({
      stats: {
        totalEvents: parseInt(totalEventsRes.rows[0].count, 10) || 0,
        todayEvents: parseInt(todayEventsRes.rows[0].count, 10) || 0,
        upcomingMeetings: parseInt(upcomingMeetingsRes.rows[0].count, 10) || 0,
        completedMeetings: parseInt(completedMeetingsRes.rows[0].count, 10) || 0
      },
      upcomingMeetingsList: upcomingFeedRes.rows
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats
};
