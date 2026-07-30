const express = require('express');
const router = express.Router();
const Note = require('../models/Note');
const { authMiddleware } = require('../middleware/auth');

// All note routes require authentication
router.use(authMiddleware);

// ─────────────────────────────────────────────
// 1. POST /notes — create a single note
// ─────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { title, content } = req.body;

    const note = new Note({
      title,
      content,
      userId: req.userId, // from token
    });

    await note.save();
    res.status(201).json({ message: 'Note created' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 2. PATCH /notes/:noteId — update note (owner only), return updated note
// ─────────────────────────────────────────────
router.patch('/:noteId', async (req, res) => {
  try {
    const note = await Note.findById(req.params.noteId);

    if (!note) return res.status(404).json({ message: 'Note not found' });

    if (note.userId.toString() !== req.userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    const { title, content } = req.body;
    if (title)   note.title   = title;
    if (content) note.content = content;
    note.updatedAt = new Date();

    await note.save();
    res.status(200).json({ message: 'updated', note });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 3. PUT /notes/replace/:noteId — replace entire note (owner only)
// ─────────────────────────────────────────────
router.put('/replace/:noteId', async (req, res) => {
  try {
    const note = await Note.findById(req.params.noteId);

    if (!note) return res.status(404).json({ message: 'Note not found' });

    if (note.userId.toString() !== req.userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    // findOneAndReplace replaces the whole document
    const replaced = await Note.findOneAndReplace(
      { _id: req.params.noteId },
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );

    res.status(200).json(replaced);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 4. PATCH /notes/all — update title of ALL notes for logged-in user
// ─────────────────────────────────────────────
router.patch('/all', async (req, res) => {
  try {
    const { title } = req.body;

    const result = await Note.updateMany(
      { userId: req.userId },
      { $set: { title, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ message: 'No note found' });
    }

    res.status(200).json({ message: 'All notes updated' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 5. DELETE /notes/:noteId — delete single note (owner only), return deleted note
// ─────────────────────────────────────────────
router.delete('/:noteId', async (req, res) => {
  try {
    const note = await Note.findById(req.params.noteId);

    if (!note) return res.status(404).json({ message: 'Note not found' });

    if (note.userId.toString() !== req.userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    await note.deleteOne();
    res.status(200).json({ message: 'deleted', note });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 6. GET /notes/paginate-sort?page=2&limit=3
//    Paginated + sorted by createdAt desc for logged-in user
// ─────────────────────────────────────────────
router.get('/paginate-sort', async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip  = (page - 1) * limit;

    const notes = await Note.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    res.status(200).json(notes);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 7. GET /notes/:id — get note by id (owner only)
// ─────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const note = await Note.findById(req.params.id);

    if (!note) return res.status(404).json({ message: 'Note not found' });

    if (note.userId.toString() !== req.userId) {
      return res.status(403).json({ message: 'You are not the owner' });
    }

    res.status(200).json(note);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 8. GET /notes/note-by-content?content=Workout Plan
//    Find note by content for logged-in user
// ─────────────────────────────────────────────
router.get('/note-by-content', async (req, res) => {
  try {
    const note = await Note.findOne({
      userId: req.userId,
      content: req.query.content,
    });

    if (!note) return res.status(404).json({ message: 'No note found' });

    res.status(200).json(note);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 9. GET /notes/note-with-user
//    Notes with user email, select only title/userId/createdAt + email
// ─────────────────────────────────────────────
router.get('/note-with-user', async (req, res) => {
  try {
    const notes = await Note.find({ userId: req.userId })
      .select('title userId createdAt')       // only these note fields
      .populate('userId', 'email');            // join user, only email

    res.status(200).json(notes);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 10. GET /notes/aggregate?title=Code Review Notes
//     Aggregation: join user (name+email), optional title search
// ─────────────────────────────────────────────
router.get('/aggregate', async (req, res) => {
  try {
    const { mongoose } = require('mongoose');
    const { Types } = require('mongoose');

    const matchStage = { userId: new Types.ObjectId(req.userId) };

    // Optional title filter
    if (req.query.title) {
      matchStage.title = req.query.title;
    }

    const notes = await Note.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'users',        // MongoDB collection name (lowercase plural)
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },     // flatten user array to object
      {
        $project: {
          title: 1,
          userId: 1,
          createdAt: 1,
          'user.name': 1,
          'user.email': 1,
        },
      },
    ]);

    res.status(200).json(notes);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// ─────────────────────────────────────────────
// 11. DELETE /notes — delete ALL notes for logged-in user
// ─────────────────────────────────────────────
router.delete('/', async (req, res) => {
  try {
    await Note.deleteMany({ userId: req.userId });
    res.status(200).json({ message: 'Deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
