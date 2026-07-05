const express = require('express');
const multer = require('multer');
const {
  getMeetings,
  createMeeting,
  updateMeeting,
  deleteMeeting,
  addParticipant,
  uploadAttachment
} = require('../controllers/meetingController');
const { protect } = require('../middleware/authMiddleware');

// Configure multer to store files in memory for S3 upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB maximum file size
  }
});

// 1. Router for nested paths: /api/events/:eventId/meetings
const nestedRouter = express.Router({ mergeParams: true });
nestedRouter.use(protect);

nestedRouter.route('/')
  .get(getMeetings)
  .post(createMeeting);

nestedRouter.route('/:id')
  .put(updateMeeting)
  .delete(deleteMeeting);

// 2. Router for direct paths: /api/meetings
const directRouter = express.Router();
directRouter.use(protect);

directRouter.post('/:id/participants', addParticipant);
directRouter.post('/:id/attachments', upload.single('file'), uploadAttachment);

module.exports = {
  nestedRouter,
  directRouter
};
