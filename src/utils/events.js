const EventEmitter = require('events');
const appEvents = new EventEmitter();

appEvents.on('user:registered', ({ userId, email }) => {
  console.log(`[event] New user registered: ${email} (${userId})`);
});
appEvents.on('note:created', ({ userId, noteId }) => {
  console.log(`[event] Note ${noteId} created by user ${userId}`);
});
appEvents.on('chat:message', ({ username, room }) => {
  console.log(`[event] ${username} sent a message in room: ${room}`);
});

module.exports = appEvents;
