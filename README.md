# Lab 4 – Secure Connect and Communication Platform

A working backend implementation for Web Dev III, Unit 4. It demonstrates signup/login, bcrypt password hashing, JWT authentication, protected routes, role-based access control, a private Notes CRUD API, authenticated Socket.IO chat, Node.js EventEmitter events, and dotenv configuration.

## Requirements
- Node.js 18 or later
- npm
- Postman (for REST API testing)

## 1. Install and run

Open this folder in VS Code, then run:

```bash
npm install
```

Create your local environment file:

```bash
cp .env.example .env
```

Open `.env` and replace `JWT_SECRET` with a long, random secret (at least 24 characters). Then start the server:

```bash
npm start
```

Expected terminal output:

```text
[server] listening on http://localhost:5000
```

Open `http://localhost:5000` in a browser to check the API status.

## 2. REST API testing in Postman

For POST requests choose **Body → raw → JSON** and set `Content-Type: application/json`.

### A. Sign up
- Method: `POST`
- URL: `http://localhost:5000/api/auth/signup`
- Body:

```json
{
  "username": "Victor",
  "email": "victor@example.com",
  "password": "StrongPass123"
}
```

Expected: `201 Created`, a success message and a user object. The password is never returned; only its bcrypt hash is stored.

### B. Log in
- Method: `POST`
- URL: `http://localhost:5000/api/auth/login`
- Body:

```json
{
  "email": "victor@example.com",
  "password": "StrongPass123"
}
```

Expected: `200 OK`, a JWT `token`, and user details. Copy the token for the next requests.

### C. Check the protected profile route
- Method: `GET`
- URL: `http://localhost:5000/api/auth/me`
- Authorization tab: **Bearer Token** → paste the token.

Expected: `200 OK` with the logged-in user's details. Without a token, the API returns `401 Unauthorized`.

### D. Create a note
- Method: `POST`
- URL: `http://localhost:5000/api/notes`
- Authorization: Bearer Token → paste token.
- Body:

```json
{
  "title": "My First Note",
  "content": "This is my first note for Web Dev III."
}
```

Expected: `201 Created` and the new note, including its unique `id`.

### E. Get all my notes
- Method: `GET`
- URL: `http://localhost:5000/api/notes`
- Authorization: Bearer Token.

Expected: `200 OK` and only notes owned by the logged-in user.

### F. Get one note
- Method: `GET`
- URL: `http://localhost:5000/api/notes/NOTE_ID`
- Replace `NOTE_ID` with the `id` returned when you created the note.
- Authorization: Bearer Token.

### G. Update a note
- Method: `PUT`
- URL: `http://localhost:5000/api/notes/NOTE_ID`
- Authorization: Bearer Token.
- Body:

```json
{
  "title": "Updated Note",
  "content": "The note content has been updated."
}
```

### H. Delete a note
- Method: `DELETE`
- URL: `http://localhost:5000/api/notes/NOTE_ID`
- Authorization: Bearer Token.

Expected: `200 OK` with `Note deleted successfully.`

### I. Admin-only route (RBAC demonstration)
- Method: `GET`
- URL: `http://localhost:5000/api/admin/users`
- Authorization: Bearer Token.

New signups receive the `user` role, so they receive `403 Forbidden` on this route. To demonstrate the admin route locally, stop the server, open `src/data/users.json`, change one test user's `"role": "user"` to `"role": "admin"`, save, restart the server, and log in again to obtain a token with the updated role. Do not expose this manual demo shortcut in a production system.

## 3. Real-time chat testing

Use two Socket.IO clients (for example, a small Socket.IO client page or a Socket.IO client tool). Both users must first sign up and log in through the REST API. Connect each client to `http://localhost:5000` and pass the login token in the Socket.IO handshake:

```javascript
const { io } = require('socket.io-client');
const socket = io('http://localhost:5000', {
  auth: { token: 'PASTE_LOGIN_JWT_HERE' }
});

socket.on('connect', () => {
  console.log('Connected:', socket.id);
  socket.emit('joinRoom', 'general', (result) => console.log(result));
});

socket.on('chatMessage', (data) => console.log('New message:', data));
socket.on('userJoined', (data) => console.log('User joined:', data));

// Send after joining the room:
socket.emit('chatMessage', {
  room: 'general',
  message: 'Hello team, backend is ready!'
}, (result) => console.log(result));
```

The Socket.IO client is a testing client, not a server dependency. If you want to run the sample client from a separate folder, install it there with `npm install socket.io-client`. The server authenticates the socket using the same JWT as the REST API, requires users to join a room before sending, and broadcasts messages to that room.

## 4. Event-driven features

`src/utils/events.js` creates a Node.js `EventEmitter` and listens for:
- `user:registered` – emitted after successful registration.
- `note:created` – emitted after a note is saved.
- `chat:message` – emitted when a chat message is sent.

These events are logged in the server terminal. This demonstrates event-driven programming without a pre-built event framework.

## 5. Project structure

```text
secure-connect-platform/
├── src/
│   ├── data/
│   │   ├── users.json
│   │   └── notes.json
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── admin.js
│   │   ├── auth.js
│   │   └── notes.js
│   ├── utils/
│   │   ├── events.js
│   │   └── store.js
│   └── server.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## 6. How the security works

1. Signup validates the input and hashes the password using `bcrypt.hash()` with 12 salt rounds.
2. Login checks the submitted password using `bcrypt.compare()`.
3. If credentials are valid, the server signs a JWT using `jsonwebtoken` and the secret stored in `.env`.
4. Protected HTTP routes read the Bearer token and verify it using `jwt.verify()`.
5. Notes are filtered by the authenticated user's ID. A user cannot read, edit or delete another user's notes.
6. The admin route uses `authorizeRoles('admin')` after authentication.
7. Socket.IO checks the JWT during the connection handshake. Only authenticated users can connect and send messages.

## 7. Important notes

- This lab uses local JSON files for simple persistence so it runs without an extra database package. The assignment permits MongoDB or another preferred database; JSON storage is suitable for this classroom demonstration, not concurrent production workloads.
- Never commit `.env` or share your JWT secret. `.gitignore` excludes `.env` and `node_modules`.
- This is an educational lab implementation. A production deployment should use a database, HTTPS, rate limiting, stricter origin configuration, logging/monitoring, and a managed secret store.
