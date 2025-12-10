# 🚀 Deployment Guide - Chess Multiplayer App

## Quick Deploy Options

### Option 1: Railway (Recommended - Easiest)

**Why Railway:**
- Free tier available
- Automatic deployments from GitHub
- Easy environment variable setup
- Fast deployment (~2-5 minutes)

**Steps:**

1. **Push your code to GitHub:**
   ```powershell
   # Initialize git (if not already done)
   git init
   
   # Add all files
   git add .
   
   # Commit
   git commit -m "Chess app ready to deploy"
   
   # Create a GitHub repository first, then:
   git remote add origin https://github.com/YOUR_USERNAME/riddickchess.git
   git branch -M main
   git push -u origin main
   ```

2. **Deploy on Railway:**
   - Go to https://railway.app
   - Click "Login" → Sign up with **GitHub**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your `riddickchess` repository
   - Railway will start deploying automatically

3. **Add Environment Variables:**
   - Click on your project → "Variables" tab
   - Add these variables one by one:

   ```
   MONGODB_URI=your-mongodb-connection-string-here
   NEXTAUTH_SECRET=generate-this-see-below
   NEXTAUTH_URL=https://YOUR-APP.railway.app
   NEXT_PUBLIC_SOCKET_URL=https://YOUR-APP.railway.app
   NODE_ENV=production
   PORT=3000
   ```

4. **Generate NEXTAUTH_SECRET:**
   - In PowerShell, run:
   ```powershell
   [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
   ```
   - Copy the output and use it as `NEXTAUTH_SECRET`

5. **Get Your Railway URL:**
   - After Railway deploys, click "Settings"
   - Find "Domains" section
   - Your URL will be like: `riddickchess-production.up.railway.app`
   - Use this for `NEXTAUTH_URL` and `NEXT_PUBLIC_SOCKET_URL`

6. **Update MongoDB Atlas:**
   - Go to MongoDB Atlas → Network Access
   - Click "Add IP Address"
   - Click "Allow Access from Anywhere" (0.0.0.0/0)
   - Click "Confirm"

7. **Wait for deployment** (~2-5 minutes)

---

### Option 2: Render (Alternative)

1. Go to https://render.com
2. Sign up with GitHub
3. Click "New +" → "Web Service"
4. Connect your GitHub repository
5. Settings:
   - **Name:** `riddickchess` (or any name)
   - **Region:** Choose closest to you
   - **Branch:** `main`
   - **Root Directory:** (leave empty)
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `node server.js`
   - **Plan:** Free
6. Add environment variables (same as Railway above)
7. Click "Create Web Service"
8. Wait for deployment

---

### Option 3: Koyeb (No Credit Card Required)

1. Go to https://www.koyeb.com
2. Sign up with GitHub
3. Click "Create App"
4. Connect your GitHub repository
5. Settings:
   - **Build Command:** `npm install && npm run build`
   - **Run Command:** `node server.js`
6. Add environment variables
7. Deploy!

---

## 📋 Required Environment Variables

Add these to your hosting platform:

| Variable | Description | Example |
|----------|-------------|---------|
| `MONGODB_URI` | Your MongoDB Atlas connection string | `mongodb+srv://user:pass@cluster.mongodb.net/chess-app?appName=...` |
| `NEXTAUTH_SECRET` | Random secret for authentication | Generate with PowerShell command above |
| `NEXTAUTH_URL` | Your deployed app URL | `https://your-app.railway.app` |
| `NEXT_PUBLIC_SOCKET_URL` | Same as NEXTAUTH_URL | `https://your-app.railway.app` |
| `NODE_ENV` | Set to `production` | `production` |
| `PORT` | Server port (usually auto-set) | `3000` |

---

## 🔧 Pre-Deployment Checklist

- [ ] Code is pushed to GitHub
- [ ] MongoDB Atlas account created
- [ ] MongoDB connection string ready
- [ ] MongoDB Network Access allows `0.0.0.0/0` (or platform IPs)
- [ ] NEXTAUTH_SECRET generated
- [ ] All environment variables ready

---

## 🚨 Common Deployment Issues

### Build Fails
- Check that all dependencies are in `package.json`
- Make sure `npm run build` works locally first
- Check build logs in your hosting platform

### App Won't Start
- Verify all environment variables are set correctly
- Check that `NEXTAUTH_URL` matches your actual deployed URL
- Make sure MongoDB URI is correct and network access is allowed

### Socket.IO Not Working
- Ensure `NEXT_PUBLIC_SOCKET_URL` matches your deployed URL
- Check that server.js is being used (not just `next start`)
- Verify CORS settings in server.js

### MongoDB Connection Fails
- Check MongoDB Atlas Network Access allows connections
- Verify the connection string is correct
- Make sure the database name in URI matches your database

---

## ✅ After Deployment

1. Visit your deployed URL
2. Register a test account
3. Test creating a game
4. Share the URL with friends!

---

## 🔄 Updating Your Deployed App

1. Make changes locally
2. Commit and push to GitHub:
   ```powershell
   git add .
   git commit -m "Your update message"
   git push
   ```
3. Your hosting platform will automatically redeploy!

---

**Need help? Check the logs in your hosting platform's dashboard!**

