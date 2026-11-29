const express = require('express');
const crypto = require('crypto');
const { authenticateToken } = require('../middleware/auth');
const { readCollection, writeCollection } = require('../utils/store');
const appEvents = require('../utils/events');

const router = express.Router();
router.use(authenticateToken);

router.post('/', (req, res) => {
  const { title, content } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ message: 'Both title and content are required.' });
  }
  if (title.trim().length > 120 || content.trim().length > 10000) {
    return res.status(400).json({ message: 'Title must be at most 120 characters and content at most 10000 characters.' });
  }
  const notes = readCollection('notes');
  const note = {
    id: crypto.randomUUID(),
    title: title.trim(),
    content: content.trim(),
    owner: req.user.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  notes.push(note);
  writeCollection('notes', notes);
  appEvents.emit('note:created', { userId: req.user.id, noteId: note.id });
  return res.status(201).json(note);
});

router.get('/', (req, res) => {
  const notes = readCollection('notes').filter((note) => note.owner === req.user.id);
  return res.json(notes);
});

router.get('/:id', (req, res) => {
  const note = readCollection('notes').find((item) => item.id === req.params.id && item.owner === req.user.id);
  if (!note) return res.status(404).json({ message: 'Note not found.' });
  return res.json(note);
});

router.put('/:id', (req, res) => {
  const { title, content } = req.body || {};
  if (typeof title !== 'string' || !title.trim() || typeof content !== 'string' || !content.trim()) {
    return res.status(400).json({ message: 'Both title and content are required.' });
  }
  const notes = readCollection('notes');
  const index = notes.findIndex((item) => item.id === req.params.id && item.owner === req.user.id);
  if (index === -1) return res.status(404).json({ message: 'Note not found.' });
  notes[index] = { ...notes[index], title: title.trim(), content: content.trim(), updatedAt: new Date().toISOString() };
  writeCollection('notes', notes);
  return res.json({ message: 'Note updated successfully.', note: notes[index] });
});

router.delete('/:id', (req, res) => {
  const notes = readCollection('notes');
  const index = notes.findIndex((item) => item.id === req.params.id && item.owner === req.user.id);
  if (index === -1) return res.status(404).json({ message: 'Note not found.' });
  notes.splice(index, 1);
  writeCollection('notes', notes);
  return res.json({ message: 'Note deleted successfully.' });
});

module.exports = router;
