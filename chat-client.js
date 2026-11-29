
const { io } = require('socket.io-client');
const readline = require('readline');

const token = process.env.TOKEN;

if (!token) {
  console.log('Please provide a JWT token.');
  process.exit(1);
}

const socket = io('http://localhost:5001', {
  auth: { token }
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

socket.on('connect', () => {
  console.log('Connected to chat!');
  socket.emit('joinRoom', 'general', (result) => {
    console.log(result);
    console.log('Type your message and press Enter:');
  });
});

socket.on('connect_error', (error) => {
  console.log('Connection error:', error.message);
});

socket.on('chatMessage', (data) => {
  console.log(`\n${data.username}: ${data.message}`);
});

socket.on('userJoined', (data) => {
  console.log(`\n${data.username} joined ${data.room}`);
});

rl.on('line', (message) => {
  socket.emit('chatMessage', {
    room: 'general',
    message
  }, (result) => {
    if (result.error) console.log(result.error);
  });
});

rl.on('close', () => socket.disconnect());
