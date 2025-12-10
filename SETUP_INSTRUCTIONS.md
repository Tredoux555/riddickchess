# 🚀 Setup Instructions for Chess Multiplayer App

## ⚠️ IMPORTANT: Before Running

You **MUST** set up your MongoDB connection before the app will work!

### Step 1: Get MongoDB Connection String

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (free account)
2. Create a new cluster (free tier is fine)
3. Create a database user with username/password
4. Click "Connect" → "Connect your application"
5. Copy the connection string (looks like: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/...`)
6. Replace `<password>` with your actual password
7. Add `/chess-app` at the end before the `?` (e.g., `...mongodb.net/chess-app?appName=...`)

### Step 2: Update .env.local

Open `.env.local` and replace:
```
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/chess-app?appName=Cluster0
```

With your actual MongoDB connection string.

### Step 3: Allow Network Access in MongoDB Atlas

1. In MongoDB Atlas, go to "Network Access"
2. Click "Add IP Address"
3. For development: Click "Allow Access from Anywhere" (0.0.0.0/0)
4. For production: Add specific IPs

## 🏃 Running the Application

Once MongoDB is configured:

```bash
# Start the server with Socket.IO support
npm run dev:socket
```

Then open: **http://localhost:3000**

## 👤 First Time Setup

1. Register a new account at http://localhost:3000/register
2. Log in with your credentials
3. To make yourself an admin:
   - Go to MongoDB Atlas → Collections
   - Find your user document
   - Change `role` from `"user"` to `"admin"`
   - Save

## 🎮 How to Play

1. Log in
2. You'll see a list of other users
3. Click "Challenge" next to a user to start a game
4. Play chess in real-time!

---

## 👨‍💻 Sharing with Your Father

### Option 1: GitHub (Recommended)

1. **Create a GitHub repository:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/riddickchess.git
   git push -u origin main
   ```

2. **Share the repository:**
   - Make it public, OR
   - Add your father as a collaborator:
     - Go to repository → Settings → Collaborators
     - Add his GitHub username

3. **Your father clones it:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/riddickchess.git
   cd riddickchess
   npm install
   # Copy .env.local and add his MongoDB URI
   npm run dev:socket
   ```

### Option 2: Shared MongoDB Database

1. **Use the same MongoDB cluster:**
   - Share your MongoDB connection string (or create a shared user)
   - Both use the same `MONGODB_URI` in `.env.local`
   - This way you can play against each other!

2. **Deploy to a hosting service:**
   - Deploy to Koyeb, Railway, or Render (see README.md)
   - Share the deployed URL
   - Both can access the same live site

### Option 3: Direct File Sharing

1. **Zip the project:**
   - Exclude `node_modules` folder (it's large)
   - Share the zip file via email/cloud storage

2. **Your father:**
   ```bash
   # Extract the zip
   cd riddickchess
   npm install
   # Create .env.local with his MongoDB URI
   npm run dev:socket
   ```

## 🔐 Security Notes

- **Never commit `.env.local` to Git** (it's already in .gitignore)
- Share MongoDB connection strings securely (use private messages)
- Each person can use their own MongoDB cluster OR share one

## 📝 Quick Checklist for Your Father

- [ ] Node.js 18+ installed
- [ ] Cloned/downloaded the project
- [ ] Ran `npm install`
- [ ] Created `.env.local` with MongoDB URI
- [ ] Set up MongoDB Atlas network access
- [ ] Ran `npm run dev:socket`
- [ ] Opened http://localhost:3000
- [ ] Registered an account

---

**Need help?** Check the main README.md for detailed instructions!






