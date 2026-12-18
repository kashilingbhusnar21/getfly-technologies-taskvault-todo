# TaskVault — Multi-User Personal To-Do App

TaskVault is a full-stack MERN personal task management application built for the **Getfly Technologies Internship Development Assignment**. Multiple users can register, sign in, manage their own tasks with priorities and due dates/times, and update their profile—with strict backend-enforced data privacy so every user can access only their own tasks.

---

## Key Features

- **User Accounts:** Register, sign in, and log out using JWT authentication and `bcryptjs` password hashing.
- **Strict User Privacy (Backend-Enforced):** Every task stores its owner (`user` ObjectId). All task endpoints require a valid JWT and scope every MongoDB query/update/delete by `{ _id, user: req.user._id }`.
- **Task Management:** Create, view, edit, delete, complete, and reopen personal tasks.
- **Task Details:** Title, description, priority (`Low`, `Medium`, `High`), and due date/time.
- **Task Overview & Filtering:** Live overview cards for **All**, **Pending**, **Upcoming**, **Overdue**, and **Completed** tasks, plus keyword search and priority filtering.
- **Profile Management:** View and update name/email, and change password after verifying the current password.

---

## Technologies Used

- **Frontend:** React.js (Vite), CSS3
- **Backend:** Node.js, Express.js, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`
- **Database:** MongoDB + Mongoose
- **Testing:** Jest, Supertest

---

## Application Structure & Privacy Design

```text
getfly-todo-app/
├── client/                        # React.js frontend (Vite)
│   ├── src/
│   │   ├── api/todoApi.js         # API client + Bearer token management
│   │   ├── components/            # AuthPage, TaskOverview, TaskFormModal, ProfileModal
│   │   ├── App.jsx                # Auth gate, dashboard, filters, task list
│   │   └── index.css              # Responsive UI styles
│   └── vite.config.js             # Dev proxy (/api -> http://localhost:5001)
│
└── server/                        # Node.js + Express backend
    ├── src/
    │   ├── config/db.js           # MongoDB connection
    │   ├── models/
    │   │   ├── User.js            # User schema with bcrypt pre-save hashing
    │   │   └── Task.js            # Task schema linked to owner via `user` ObjectId
    │   ├── middleware/
    │   │   ├── authMiddleware.js  # Verifies JWT and attaches req.user
    │   │   └── errorHandler.js    # Centralized JSON error responses
    │   ├── controllers/
    │   │   ├── authController.js  # Register, login, profile, change password
    │   │   └── taskController.js  # CRUD + overview stats scoped to req.user._id
    │   ├── routes/                # /api/auth and /api/tasks routes
    │   ├── app.js                 # Express app setup
    │   └── server.js              # Server entry point
    └── tests/todo.test.js         # Integration tests including cross-user isolation
```

### How User Accounts & Private Tasks Are Handled
1. **Authentication:** `/api/auth/register` and `/api/auth/login` hash/verify passwords with `bcryptjs` and issue a signed JWT containing `userId`.
2. **Route Protection:** Every route under `/api/tasks` passes through `requireAuth` (`authMiddleware.js`), which verifies the `Authorization: Bearer <token>` header and loads `req.user`.
3. **Backend Ownership Enforcement:** In `taskController.js`, every database operation filters by `user: req.user._id` (e.g., `Task.findOne({ _id: req.params.id, user: req.user._id })`). Even if User B knows User A's exact task ID, the backend returns `404` and never exposes, modifies, or deletes another user's task.

---

## Setup & Running Locally

### Prerequisites
- Node.js (v18+ LTS)
- MongoDB Atlas cluster or local MongoDB server

### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd getfly-todo-app
```

### 2. Configure & Run the Backend (`server/`)
```bash
cd server
npm install
```

Create `server/.env` based on `server/.env.example` (do not commit `.env` to Git):
```env
PORT=5001
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/getfly_todo?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5174
```

Start the backend:
```bash
npm run dev
```

### 3. Configure & Run the Frontend (`client/`)
Open a second terminal:
```bash
cd client
npm install
npm run dev
```

Open **http://localhost:5174** in your browser.

---

## Running Tests

Run the Jest + Supertest integration suite (tests auth, profile, overview stats, and cross-user task privacy):
```bash
cd server
npm test
```

---

# getfly-technologies-taskvault-todo
