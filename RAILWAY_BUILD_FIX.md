# 🔧 Railway Build Failed - Detailed Fix Guide

## Step 1: Check the Exact Error

1. In Railway dashboard, click on your **project**
2. Click on the **failed deployment** (red status)
3. Click the **"Logs"** tab
4. Scroll to find the **error message** (usually in red)
5. **Copy the entire error message**

Common errors you might see:
- `Module not found: Can't resolve...`
- `Type error: Property '...' does not exist`
- `Build failed: Command 'npm run build' exited with code 1`
- `Error: Cannot find module...`

---

## Step 2: Configure Railway Build Settings

### Option A: Using Railway Dashboard (Easiest)

1. In Railway, click your **project**
2. Click **"Settings"** (gear icon)
3. Scroll to **"Build & Deploy"** section
4. Set these values:

   **Build Command:**
   ```
   npm install && npm run build
   ```

   **Start Command:**
   ```
   node server.js
   ```

5. Click **"Save"**
6. Railway will automatically redeploy

### Option B: Using railway.json (Already Created)

The `railway.json` file is already in your project. Railway should auto-detect it, but if not:

1. Make sure `railway.json` is committed to Git
2. Push to GitHub:
   ```powershell
   git add railway.json
   git commit -m "Add Railway config"
   git push
   ```
3. Railway should pick it up automatically

---

## Step 3: Common Build Errors & Fixes

### Error: "Module not found" or "Cannot find module"

**Fix:** Make sure all dependencies are in `package.json`:
```powershell
# Check if you have all dependencies
npm install
npm run build
```

If build works locally but fails on Railway, the dependency might be missing from `package.json`.

### Error: "Type error" or TypeScript errors

**Fix:** I've already disabled strict mode in `tsconfig.json`. If still failing:
1. Check Railway logs for specific TypeScript error
2. The error will tell you which file and line number
3. Share the error and I'll fix it

### Error: "Build command failed"

**Fix:** 
1. Make sure Railway has the correct build command:
   - Go to Settings → Build & Deploy
   - Build Command: `npm install && npm run build`
2. Make sure `package.json` has the build script:
   ```json
   "scripts": {
     "build": "next build"
   }
   ```

### Error: "Port already in use" or "EADDRINUSE"

**Fix:** Railway handles ports automatically. Make sure:
- `server.js` uses `process.env.PORT || 3000`
- Don't hardcode port numbers

### Error: "MongoDB connection" during build

**Fix:** This is normal! MongoDB connection happens at runtime, not build time. Ignore MongoDB errors during build.

---

## Step 4: Verify Your Files Are Correct

Make sure these files exist and are correct:

### ✅ `package.json`
- Has `"build": "next build"` script
- Has `"start": "node server.js"` script
- All dependencies listed

### ✅ `next.config.js`
- Exists and is valid
- Has webpack externals for Socket.IO

### ✅ `server.js`
- Exists in root directory
- Uses `process.env.PORT` for port

### ✅ `railway.json` (Optional but helpful)
- Already created in your project

---

## Step 5: Push Changes and Redeploy

1. **Commit all changes:**
   ```powershell
   git add .
   git commit -m "Fix Railway build configuration"
   git push
   ```

2. **Railway will automatically:**
   - Detect the push
   - Start a new deployment
   - Use your build settings

3. **Monitor the deployment:**
   - Go to Railway → Deployments
   - Watch the build logs in real-time
   - Wait for it to complete (2-5 minutes)

---

## Step 6: If Still Failing

### Get Detailed Error:

1. In Railway → Click failed deployment → Logs
2. Look for lines that say:
   - `Error:`
   - `Failed:`
   - `TypeError:`
   - `ModuleNotFoundError:`
3. Copy the **entire error message** (from the error line to the end of the stack trace)
4. Share it with me and I'll fix it

### Alternative: Try Render.com

If Railway keeps failing, try Render.com instead:

1. Go to https://render.com
2. Sign up with GitHub
3. New + → Web Service
4. Connect your repo
5. Settings:
   - Build: `npm install && npm run build`
   - Start: `node server.js`
6. Add environment variables
7. Deploy

---

## Step 7: Verify Build Works Locally First

Before deploying, test locally:

```powershell
# Install dependencies
npm install

# Build the app
npm run build

# If build succeeds, you're good to deploy!
# If build fails locally, fix it first
```

---

## Quick Checklist

- [ ] Build works locally (`npm run build` succeeds)
- [ ] All files committed and pushed to GitHub
- [ ] Railway build command set: `npm install && npm run build`
- [ ] Railway start command set: `node server.js`
- [ ] Checked Railway logs for specific error
- [ ] Environment variables added (MONGODB_URI, NEXTAUTH_SECRET, etc.)

---

**Still stuck? Share the exact error message from Railway logs!**

