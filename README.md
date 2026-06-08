# Collaborative Task Management Dashboard

A high-performance, real-time Collaborative Task Management Dashboard built using the **MERN Stack** (MongoDB, Express, React, Node.js) with **TypeScript**.

---

## Key Features

- **Core Real-Time Engine**: Seamless bi-directional communication using **Socket.io** to broadcast task re-ordering, status movements, and audit log updates across all connected clients.
- **Advanced UI/UX**: Custom task boards supporting drag-and-drop actions powered by `@dnd-kit/core` and `@dnd-kit/sortable` with **Optimistic UI updates** for instantaneous renders.
- **Robust Authentication & Security**: Session-based logins with **JWT** signed tokens stored in `httpOnly` secure cookies.
- **Role-Based Access Control (RBAC)**: Custom middlewares protecting resource endpoints against specific project roles (`Owner`, `Admin`, `Viewer`).
- **Complex Data Processing**:
  - **Analytics widgets**: Graphical representation of completed, overdue, and priority tasks built using **Recharts**.
  - **Advanced Task Search**: High-performance text searching and page filters using MongoDB's text indexing.
  - **Audit Activity Trail**: Sidebar chronological logger tracking updates in real-time.

---

## Directory Structure

```
Task_Management/
├── backend/
│   ├── src/
│   │   ├── config/              # DB connection, Socket.io setup, Env config
│   │   ├── controllers/         # HTTP request handlers
│   │   ├── services/            # Core business logic
│   │   ├── repositories/        # Database Mongoose query wrappers
│   │   ├── models/              # Mongoose schema definitions
│   │   ├── middleware/          # Auth, RBAC, Error handling, Validation
│   │   ├── validations/         # Zod schemas for input validation
│   │   ├── app.ts               # Express app setup
│   │   └── server.ts            # Entry point (HTTP + Socket.io Server)
│   ├── scripts/
│   │   └── seed.ts              # Data seeding script
│   ├── Dockerfile
│   ├── tsconfig.json
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable UI components (Dashboard, Sidebar)
│   │   ├── context/             # AuthContext, SocketContext
│   │   ├── hooks/               # Custom hooks (e.g. useOptimisticTasks)
│   │   ├── pages/               # AuthPage, Dashboard
│   │   ├── services/            # Axios API client
│   │   ├── types/               # TypeScript interfaces
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── Dockerfile
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## How to Get Started

### Option 1: running with Docker Compose (Recommended)
If you have **Docker Desktop** installed and running on your system, you can build and launch the database and microservices in one go:
```bash
docker-compose up --build
```
- Frontend client: `http://localhost:5173`
- Backend server: `http://localhost:5001`

### Option 2: running locally (MongoDB Atlas)
If you do not have Docker, you can run the processes directly:

1. Create a free cluster on MongoDB Atlas.
2. In the `backend/` folder, create a `.env` file:
   ```env
   PORT=5001
   MONGO_URI=your_mongodb_atlas_connection_string
   JWT_SECRET=supersecret_jwt_key_12345
   FRONTEND_URL=http://localhost:5173
   NODE_ENV=development
   ```
3. Install dependencies and run:
   - **Backend**:
     ```bash
     cd backend
     npm install
     npm run dev
     ```
   - **Frontend**:
     ```bash
     cd frontend
     npm install
     npm run dev
     ```

### Database Seeding
To populate your database with 1 User (`demo@example.com` / `password123`), 1 Project, and 10 distributed tasks:
```bash
cd backend
npm run seed
```

---

## Design Systems

- **Styling**: Tailwind CSS utilizing custom colors and glassmorphic filters (`glass`, `glass-hover`).
- **Icons**: Lucide React.
- **State management**: React Query (TanStack Query) for cache management and optimistic updates.
