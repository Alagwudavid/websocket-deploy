# 🚀 Deploy WebSocket Server to Production

## Complete Step-by-Step Guide

### ✅ Prerequisites (Already Done)
- [x] All deployment files prepared in `websocket-deploy/` folder
- [x] WebSocket server code ready
- [x] Package.json configured

---

## 📋 Deployment Process

### Method 1: Railway (Recommended - FREE)

#### Step 1: Create Railway Account
1. Go to **https://railway.app**
2. Click **"Start a New Project"** or **"Login with GitHub"**
3. Sign up/login

#### Step 2: Create New Project
1. Click **"New Project"**
2. Select **"Empty Project"** or **"Deploy from GitHub"**

#### Step 3A: Deploy via GitHub (Recommended)
1. **Push websocket-deploy folder to a GitHub repo:**
   ```powershell
   cd websocket-deploy
   git init
   git add .
   git commit -m "WebSocket server deployment"
   git remote add origin https://github.com/YOUR_USERNAME/bitroot-websocket
   git push -u origin main
   ```

2. **In Railway:**
   - Select "Deploy from GitHub repo"
   - Choose your `bitroot-websocket` repository
   - Railway will auto-detect Node.js and deploy

#### Step 3B: Deploy via Railway CLI
```powershell
# Install Railway CLI
npm install -g @railway/cli

# Navigate to deployment folder
cd websocket-deploy

# Login to Railway
railway login

# Initialize and deploy
railway init
railway up
```

#### Step 4: Configure Environment Variables in Railway
1. Go to your Railway project dashboard
2. Click on your service
3. Go to **"Variables"** tab
4. Add these variables:
   ```
   PORT = 8081
   BACKEND_API_URL = https://api.bitroot.com.ng/api
   ALLOWED_ORIGINS = https://www.bitroot.com.ng,https://bitroot.com.ng
   NODE_ENV = production
   ```
5. Click **"Save"**

#### Step 5: Get Your Railway URL
Railway will automatically generate a URL like:
```
bitroot-websocket-production.up.railway.app
```

**Test it:**
```powershell
# Test if server is running
curl https://bitroot-websocket-production.up.railway.app

# Or in browser - should see connection attempt in Railway logs
```

---

### 🌐 Setup Custom Domain (ws.bitroot.com.ng)

#### Step 6: Add Custom Domain in Railway
1. In Railway project dashboard, go to **"Settings"**
2. Scroll to **"Domains"** section
3. Click **"Custom Domain"**
4. Enter: `ws.bitroot.com.ng`
5. Railway will show you DNS records to add

#### Step 7: Update DNS Settings
Go to your domain registrar (where you manage bitroot.com.ng):

**Add CNAME Record:**
```
Type:  CNAME
Name:  ws
Value: [Your Railway URL or provided CNAME]
TTL:   3600 (or Auto)
```

**Example:**
```
ws.bitroot.com.ng  →  bitroot-websocket-production.up.railway.app
```

#### Step 8: Wait for DNS Propagation
- **Time:** Usually 5-30 minutes, can take up to 48 hours
- **Check status:** https://dnschecker.org (enter `ws.bitroot.com.ng`)

**Verify DNS:**
```powershell
nslookup ws.bitroot.com.ng
```

---

### 🔗 Connect to Vercel (Your Frontend)

#### Step 9: Update Vercel Environment Variable
1. Go to **https://vercel.com**
2. Open your **bitroot** project
3. Go to **Settings → Environment Variables**
4. Find `NEXT_PUBLIC_WS_HOST`
5. Update value to: `ws.bitroot.com.ng`
6. Click **"Save"**

#### Step 10: Redeploy Vercel
1. Go to **Deployments** tab
2. Click **"Redeploy"** on latest deployment
   - OR -
3. Push a new commit to trigger auto-deploy

---

### ✅ Testing

#### Test 1: Check Railway Logs
In Railway dashboard:
1. Click on your service
2. Go to **"Deployments"** tab
3. Click **"View Logs"**
4. You should see: `🚀 WebSocket notification server ready (production)`

#### Test 2: Test WebSocket Connection
```powershell
# Install wscat (WebSocket testing tool)
npm install -g wscat

# Test connection (replace YOUR_AUTH_TOKEN with real token)
wscat -c "wss://ws.bitroot.com.ng?token=YOUR_AUTH_TOKEN&user_id=1"
```

**Expected response:**
```
Connected (press CTRL+C to quit)
< {"type":"initial_data","notifications":[],"unread_count":0}
```

#### Test 3: Test from Your Production Website
1. Go to **https://www.bitroot.com.ng**
2. Login to your account
3. Open browser DevTools (F12)
4. Go to **Console** tab
5. Look for:
   ```
   ✅ [WebSocket] Connected successfully for user: X
   ```

---

## 🔍 Troubleshooting

### Railway Deployment Issues

**Problem:** Build fails
```
Solution: Check Railway logs for errors
- Ensure all dependencies in package.json
- Check Node version compatibility
```

**Problem:** Server starts but immediately crashes
```
Solution: 
- Check environment variables are set correctly
- Review Railway logs for error messages
- Ensure PORT environment variable is set
```

### DNS Issues

**Problem:** ws.bitroot.com.ng not resolving
```
Solution:
1. Wait longer (DNS can take 24-48 hours)
2. Clear DNS cache: ipconfig /flushdns
3. Check CNAME record is correct
4. Use dnschecker.org to verify propagation
```

**Problem:** SSL/TLS certificate errors
```
Solution:
- Railway automatically provides SSL certificates
- Wait 5-10 minutes after adding custom domain
- Railway will auto-renew certificates
```

### WebSocket Connection Issues

**Problem:** Connection fails with error 1006
```
Solution:
1. Check Railway server is running (check logs)
2. Verify NEXT_PUBLIC_WS_HOST is correct in Vercel
3. Ensure DNS has propagated
4. Check CORS settings in Railway environment variables
```

**Problem:** "Authentication failed"
```
Solution:
1. Verify BACKEND_API_URL is correct in Railway
2. Check token is valid (not expired)
3. Review Railway logs for auth errors
```

---

## 📊 Monitoring & Maintenance

### Railway Dashboard
- **View Logs:** Real-time server logs
- **Metrics:** CPU, Memory, Network usage
- **Deployments:** History of all deployments

### Upgrade Railway Plan (Optional)
**Free Tier:**
- ✅ 500 hours/month execution time
- ✅ 512 MB RAM
- ✅ 1 GB Disk
- ⚠️ Sleeps after 5 minutes inactivity

**Hobby Plan ($5/month):**
- ✅ Unlimited hours
- ✅ No sleep
- ✅ Better performance
- ✅ Priority support

---

## 🎯 Production Checklist

Before going live:
- [ ] Railway server deployed and running
- [ ] Custom domain configured (ws.bitroot.com.ng)
- [ ] DNS propagated and verified
- [ ] Environment variables set in Railway
- [ ] Vercel environment variable updated
- [ ] WebSocket connection tested from production
- [ ] Notifications working end-to-end
- [ ] Railway monitoring/alerts configured (optional)
- [ ] Consider upgrading to Railway Hobby plan (for no sleep)

---

## 🆘 Need Help?

### Railway Support
- Documentation: https://docs.railway.app
- Discord: https://discord.gg/railway
- Twitter: @Railway

### Check Logs
```powershell
# Via Railway CLI
railway logs

# Or use Railway dashboard → View Logs
```

### Common Commands
```powershell
# Check Railway status
railway status

# Open Railway dashboard
railway open

# View environment variables
railway variables

# Restart service
railway restart
```

---

## 🎉 You're Done!

Once completed, your architecture will be:
```
Frontend:  www.bitroot.com.ng (Vercel)
    ↓
WebSocket: ws.bitroot.com.ng (Railway)
    ↓
Backend:   api.bitroot.com.ng (Your Laravel API)
```

Real-time notifications will now work in production! 🚀
