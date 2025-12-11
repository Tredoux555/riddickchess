# Push to GitHub - Quick Steps

## Step 1: Create GitHub Repository

1. Go to https://github.com
2. Click **"+"** → **"New repository"**
3. Name: `riddickchess`
4. Make it **Public**
5. **DON'T** check "Initialize with README"
6. Click **"Create repository"**

## Step 2: Push Your Code

After creating the repo, run these commands (replace `YOUR_USERNAME`):

```powershell
git remote add origin https://github.com/YOUR_USERNAME/riddickchess.git
git branch -M main
git push -u origin main
```

**Note:** GitHub will ask for username and password. Use a **Personal Access Token** as the password:

### Create Personal Access Token:
1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. Click **"Generate new token"**
3. Name: "Deploy Token"
4. Check **"repo"** permission
5. Click **"Generate"**
6. **COPY THE TOKEN** (use it as password when pushing)

## Step 3: Railway Will Auto-Deploy

Once pushed to GitHub, Railway will automatically:
- Detect the new commit
- Start a new deployment
- Use your Dockerfile or nixpacks.toml

Check Railway dashboard → Deployments to see it building!

