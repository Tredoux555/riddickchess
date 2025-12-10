# 🎯 Chess Multiplayer Web Application

A real-time multiplayer chess web application built with Next.js, Socket.IO, MongoDB, and NextAuth.js.

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** (App Router)
- **React 18.3.1**
- **TypeScript 5.5.3**
- **Tailwind CSS 3.4.4**
- **react-chessboard 4.4.0** (chessboard UI)

### Backend
- **Next.js API Routes**
- **Socket.IO 4.7.5** (real-time communication)
- **Custom Node.js server** (`server.js`)

### Database & Authentication
- **MongoDB 6.3.0** with **Mongoose 8.1.1**
- **NextAuth.js 4.24.7** (authentication)
- **bcryptjs 2.4.3** (password hashing)

### Chess Engine
- **chess.js 1.0.0-beta.6** (game logic)

## ✨ Features

1. **User Authentication**
   - Registration with email/password
   - Login/logout functionality
   - Session management (NextAuth.js)
   - Password hashing (bcryptjs)

2. **Real-time Multiplayer Chess**
   - WebSocket connections (Socket.IO)
   - Live move synchronization
   - Game state management
   - Game history (FEN/PGN)

3. **User Management**
   - User list with challenge functionality
   - Admin panel (`/admin`)
   - Role-based access (admin/user)
   - User profile management

4. **Game Management**
   - Create games between users
   - Game lobby/matchmaking
   - Game history
   - Game state persistence (MongoDB)

## 🚀 Installation & Setup

### 1. Prerequisites
- Node.js 18+ installed
- MongoDB Atlas account (free tier) or local MongoDB
- Git installed

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your values:

```bash
cp .env.local.example .env.local
```

**Required Environment Variables:**

```env
# MongoDB Connection
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/chess-app?appName=Cluster0

# NextAuth Configuration
NEXTAUTH_SECRET=your-random-secret-key-here
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_SOCKET_URL=http://localhost:3000

# Node Environment
NODE_ENV=development

# Server Configuration (optional)
PORT=3000
HOSTNAME=127.0.0.1
```

**Generate NEXTAUTH_SECRET:**
- Windows PowerShell: `[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))`
- Mac/Linux: `openssl rand -base64 32`

### 4. Set Up MongoDB

- Create MongoDB Atlas cluster (free tier)
- Create database: `chess-app`
- Create user with read/write permissions
- Get connection string
- Add to `.env.local` as `MONGODB_URI`
- Allow network access: `0.0.0.0/0` (or specific IPs)

### 5. Run Development Server

```bash
# Option 1: Standard Next.js dev server
npm run dev

# Option 2: Custom server with Socket.IO (recommended)
npm run dev:socket
# or
node server.js
```

### 6. Access Application

- Open http://localhost:3000
- Register a new account
- Log in and start playing

## 📁 Project Structure

```
riddickchess/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── [...nextauth]/route.ts    # NextAuth configuration
│   │   │   │   └── register/route.ts         # User registration
│   │   │   ├── games/
│   │   │   │   ├── route.ts                 # Get user's games
│   │   │   │   └── create/route.ts          # Create new game
│   │   │   ├── users/
│   │   │   │   ├── route.ts                 # Get all users (admin)
│   │   │   │   ├── list/route.ts            # Get users list
│   │   │   │   └── [id]/route.ts            # Update/delete user
│   │   │   └── socket-url/route.ts          # Get Socket.IO URL
│   │   ├── admin/page.tsx                   # Admin panel
│   │   ├── game/[id]/page.tsx               # Game page
│   │   ├── login/page.tsx                   # Login page
│   │   ├── register/page.tsx                # Registration page
│   │   ├── page.tsx                         # Home page (user list)
│   │   ├── layout.tsx                       # Root layout
│   │   └── globals.css                      # Global styles
│   ├── components/
│   │   ├── ChessGame.tsx                    # Main chess game component
│   │   ├── ChallengeNotification.tsx        # Challenge notifications
│   │   └── Providers.tsx                    # React providers wrapper
│   ├── lib/
│   │   ├── auth.ts                          # NextAuth configuration
│   │   └── mongodb.ts                       # MongoDB connection
│   ├── models/
│   │   ├── User.ts                          # User Mongoose model
│   │   └── Game.ts                          # Game Mongoose model
│   └── types/
│       └── next-auth.d.ts                   # NextAuth type definitions
├── server.js                                # Custom server with Socket.IO
├── package.json
├── next.config.js                           # Next.js configuration
├── tailwind.config.ts                       # Tailwind configuration
├── tsconfig.json                            # TypeScript configuration
└── .env.local                               # Environment variables (not in git)
```

## 🔌 API Routes

- `POST /api/auth/register` - Register new user
- `GET /api/auth/[...nextauth]` - NextAuth endpoints
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/list` - Get users list (authenticated)
- `PATCH /api/users/[id]` - Update user (admin only)
- `DELETE /api/users/[id]` - Delete user (admin only)
- `GET /api/games` - Get user's games
- `POST /api/games/create` - Create new game
- `GET /api/socket-url` - Get Socket.IO URL

## 🌐 Deployment Options

### Option 1: Koyeb (Recommended - FREE, No Credit Card)
1. Push code to GitHub
2. Sign up at https://www.koyeb.com
3. Create app from GitHub repo
4. Configure:
   - Build Command: `npm install && npm run build`
   - Run Command: `node server.js`
   - Port: `3000`
5. Add environment variables
6. Deploy

### Option 2: Railway (Free Tier)
1. Push to GitHub
2. Sign up at https://railway.app
3. Deploy from GitHub repo
4. Add environment variables
5. Deploy

### Option 3: Render (Free Tier)
1. Push to GitHub
2. Sign up at https://render.com
3. Create Web Service
4. Configure build/start commands
5. Add environment variables
6. Deploy

## ⚠️ Important Notes

1. **Server Binding**: For production, set `HOSTNAME=0.0.0.0` (not `127.0.0.1`)
2. **Socket.IO**: Requires persistent server (not serverless)
3. **MongoDB**: Use `0.0.0.0/0` in Network Access for cloud hosting
4. **Environment Variables**: Update URLs when deploying (localhost → production URL)
5. **Admin Access**: Set user role to `"admin"` in MongoDB to access `/admin`

## 📦 Available Scripts

```json
{
  "dev": "next dev",                    // Standard Next.js dev
  "dev:socket": "node server.js",       // Custom server with Socket.IO
  "build": "next build",                // Build for production
  "start": "node server.js",            // Start production server
  "lint": "next lint"                   // Run ESLint
}
```

## 🐛 Troubleshooting

- **Socket.IO not connecting**: Check `NEXT_PUBLIC_SOCKET_URL` matches server URL
- **MongoDB connection failed**: Verify `MONGODB_URI` and network access
- **Build errors**: Ensure all dependencies are in `package.json`
- **Port conflicts**: Change `PORT` in `.env.local`
- **Admin access**: Manually set `role: "admin"` in MongoDB for your user

## 📝 Quick Start Checklist

- [ ] Node.js 18+ installed
- [ ] MongoDB Atlas account created
- [ ] `.env.local` file created with all variables
- [ ] Dependencies installed (`npm install`)
- [ ] Server running (`node server.js`)
- [ ] Application accessible at http://localhost:3000
- [ ] User registration working
- [ ] Login working
- [ ] Game creation working
- [ ] Real-time gameplay working

## 📄 License

MIT






