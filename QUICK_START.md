# ⚡ Quick Start Guide

## 🚨 BEFORE YOU START

**The server is currently running, but it needs MongoDB to work!**

You'll see an error about MongoDB connection until you:
1. Get a MongoDB Atlas connection string
2. Update `.env.local` with your `MONGODB_URI`

---

## 📝 Step-by-Step Setup

### 1. Get MongoDB Connection String (5 minutes)

1. Go to https://www.mongodb.com/cloud/atlas/register
2. Sign up for free account
3. Create a free cluster (M0 - Free tier)
4. Create database user:
   - Database Access → Add New Database User
   - Username: `chessuser` (or any name)
   - Password: Create a strong password (save it!)
   - Database User Privileges: Read and write to any database
5. Set up network access:
   - Network Access → Add IP Address
   - Click "Allow Access from Anywhere" (0.0.0.0/0) for development
6. Get connection string:
   - Click "Connect" → "Connect your application"
   - Copy the connection string
   - Replace `<password>` with your actual password
   - Add `/chess-app` before the `?` (e.g., `...mongodb.net/chess-app?appName=...`)

### 2. Update .env.local

Open `.env.local` and replace:
```
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/chess-app?appName=Cluster0
```

With your actual connection string.

### 3. Restart the Server

The server is running in the background. To restart it:

1. **Stop the current server:**
   - Press `Ctrl+C` in the terminal where it's running
   - Or close that terminal window

2. **Start it again:**
   ```bash
   npm run dev:socket
   ```

### 4. Open the App

Go to: **http://localhost:3000**

### 5. Register and Play!

1. Click "Register" or go to http://localhost:3000/register
2. Create an account
3. Log in
4. You'll see a list of users (empty at first)
5. To test with two players:
   - Open another browser (or incognito window)
   - Register a second account
   - Challenge the first account
   - Play chess!

---

## 🎮 Current Server Status

✅ **Server is running** (in background)
⚠️ **Needs MongoDB** to work properly
✅ **Dependencies installed**
✅ **Environment file created** (needs MongoDB URI)

---

## 👨‍💻 Sharing With Your Father

See **SHARING_WITH_FATHER.md** for detailed instructions!

**Quick options:**
1. **GitHub** (best for collaboration)
2. **Deploy to Koyeb** (play together online)
3. **Share zip file** (simple but limited)

---

## 🐛 Common Issues

### "MongoDB connection error"
→ You need to add your MongoDB URI to `.env.local`

### "Port 3000 already in use"
→ Change `PORT=3001` in `.env.local` and restart

### "Cannot find module"
→ Run `npm install` again

### Server won't start
→ Make sure you're in the project folder: `cd riddickchess`

---

## ✅ Checklist

- [ ] MongoDB Atlas account created
- [ ] MongoDB connection string obtained
- [ ] `.env.local` updated with MongoDB URI
- [ ] Server restarted after updating `.env.local`
- [ ] Opened http://localhost:3000
- [ ] Registered an account
- [ ] Can see the home page

---

**Once MongoDB is connected, everything will work! 🎉**




