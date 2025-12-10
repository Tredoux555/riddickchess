# ⚡ Quick Deploy - 5 Minutes

## 🚂 Railway (Easiest & Fastest)

### Step 1: Push to GitHub

```powershell
# If you haven't initialized git yet:
git init
git add .
git commit -m "Chess app ready to deploy"

# Create a repository on GitHub first, then:
git remote add origin https://github.com/YOUR_USERNAME/riddickchess.git
git branch -M main
git push -u origin main
```

**Need GitHub?** Sign up at https://github.com (it's free!)

### Step 2: Deploy on Railway

1. Go to **https://railway.app**
2. Click **"Login"** → Sign up with **GitHub**
3. Click **"New Project"**
4. Select **"Deploy from GitHub repo"**
5. Choose your `riddickchess` repository
6. Railway starts deploying automatically! ⚡

### Step 3: Configure Build Settings (IMPORTANT!)

1. Click on your project → **Settings**
2. Scroll to **"Build & Deploy"** section
3. Make sure:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `node server.js`
   - If these aren't set, Railway might auto-detect incorrectly

### Step 4: Add Environment Variables

Once Railway starts deploying:

1. Click on your project
2. Click **"Variables"** tab
3. Click **"New Variable"** and add these:

```
MONGODB_URI=your-mongodb-connection-string-here
NEXTAUTH_SECRET=generate-this-below
NEXTAUTH_URL=https://YOUR-APP.railway.app
NEXT_PUBLIC_SOCKET_URL=https://YOUR-APP.railway.app
NODE_ENV=production
```

**Generate NEXTAUTH_SECRET:**
```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

**Get Your URL:**
- After Railway deploys, go to **Settings** → **Domains**
- Your URL will be like: `riddickchess-production.up.railway.app`
- Use this for `NEXTAUTH_URL` and `NEXT_PUBLIC_SOCKET_URL`

### Step 4: Update MongoDB Atlas

1. Go to **MongoDB Atlas** → **Network Access**
2. Click **"Add IP Address"**
3. Click **"Allow Access from Anywhere"** (0.0.0.0/0)
4. Click **"Confirm"**

### Step 5: Wait & Test! 🎉

- Wait 2-5 minutes for deployment
- Visit your Railway URL
- Register an account
- Play chess! ♟️

---

## 🎨 Alternative: Render

1. Go to **https://render.com**
2. Sign up with GitHub
3. **New +** → **Web Service**
4. Connect your repo
5. Settings:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `node server.js`
6. Add environment variables (same as Railway)
7. Deploy!

---

## ✅ That's It!

Your chess app is now live on the internet! Share the URL with friends.

**Need detailed instructions?** See `DEPLOYMENT_GUIDE.md`

