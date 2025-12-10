# 🗄️ MongoDB Atlas Setup Guide (Step-by-Step)

## 🎯 Goal: Create a FREE MongoDB database in 10 minutes

---

## Step 1: Create MongoDB Atlas Account

1. **Go to:** https://www.mongodb.com/cloud/atlas/register
2. **Sign up** with your email (or use Google/GitHub)
3. **Verify your email** if needed
4. **Complete the registration form:**
   - Choose "I'm learning MongoDB" or "Building a personal project"
   - Select your preferred language
   - Click "Finish"

---

## Step 2: Create a FREE Cluster

1. **After logging in, you'll see "Deploy a cloud database"**
2. **Choose "M0 FREE" tier** (it's free forever!)
3. **Select a Cloud Provider:**
   - AWS (recommended)
   - Google Cloud
   - Azure
4. **Select a Region:**
   - Choose the one closest to you (e.g., `us-east-1` for USA)
5. **Cluster Name:** Leave as "Cluster0" or change to "chess-cluster"
6. **Click "Create Deployment"**
7. **Wait 3-5 minutes** for the cluster to be created

---

## Step 3: Create Database User

1. **You'll see "Create Database User" screen**
2. **Choose "Password" authentication**
3. **Enter Username:** (e.g., `chessuser` or `admin`)
   - ⚠️ **NOT your email address!** Just a simple username
4. **Enter Password:** 
   - Create a strong password
   - **SAVE THIS PASSWORD!** You'll need it
   - Example: `MySecurePass123!`
5. **Database User Privileges:** Select "Read and write to any database"
6. **Click "Create Database User"**

---

## Step 4: Set Up Network Access

1. **You'll see "Where would you like to connect from?"**
2. **Click "Add My Current IP Address"** (for development)
   - OR click "Allow Access from Anywhere" (0.0.0.0/0) for easier setup
3. **Click "Finish and Close"**

---

## Step 5: Get Your Connection String

1. **Click "Connect" button** on your cluster
2. **Choose "Connect your application"**
3. **Select:**
   - Driver: `Node.js`
   - Version: `5.5 or later`
4. **Copy the connection string** - it looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?appName=Cluster0
   ```
5. **IMPORTANT:** Replace `<username>` and `<password>` with your actual database user credentials
6. **Add `/chess-app`** before the `?` so it becomes:
   ```
   mongodb+srv://chessuser:MySecurePass123!@cluster0.xxxxx.mongodb.net/chess-app?appName=Cluster0
   ```

---

## Step 6: Update Your .env.local File

1. **Open `.env.local`** in your project folder
2. **Find the line:**
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/chess-app?appName=Cluster0
   ```
3. **Replace it with your actual connection string** (from Step 5)
4. **Save the file**

---

## Step 7: Restart Your Server

1. **Stop the current server** (Ctrl+C in terminal)
2. **Run:**
   ```bash
   npm run dev:socket
   ```
3. **Open:** http://localhost:3000
4. **Try registering** - it should work now! ✅

---

## 🎉 You're Done!

Your MongoDB database is now set up and connected!

---

## ⚠️ Important Notes

- **Database User ≠ Account Login:** The username/password for the database user is DIFFERENT from your MongoDB Atlas account login
- **Save Your Password:** Write down your database user password - you'll need it for the connection string
- **Network Access:** Make sure you've allowed access from your IP (or 0.0.0.0/0 for development)
- **Free Tier:** M0 FREE tier is free forever, perfect for development!

---

## 🆘 Troubleshooting

### "Authentication failed"
→ Check your database username and password are correct in the connection string

### "Network access denied"
→ Go to Network Access and add your IP address (or 0.0.0.0/0)

### "Connection timeout"
→ Check your internet connection and MongoDB Atlas status

---

**Need help?** Follow each step carefully and you'll have it working in 10 minutes! 🚀






