# Bitroot WebSocket Server Deployment

This directory contains the WebSocket notification server for Bitroot.

## Quick Deploy to Railway

### Option 1: Deploy via Railway Dashboard (Recommended)

1. **Sign up for Railway**
   - Go to https://railway.app
   - Sign up with GitHub

2. **Create New Project**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Or select "Empty Project" to deploy manually

3. **Deploy Files**
   If deploying manually:
   - Upload these files to a new GitHub repository
   - Or use Railway CLI (see below)

4. **Configure Environment Variables**
   In Railway dashboard, add:
   ```
   PORT=8081
   BACKEND_API_URL=https://api.bitroot.com.ng/api
   ALLOWED_ORIGINS=https://www.bitroot.com.ng,https://bitroot.com.ng
   NODE_ENV=production
   ```

5. **Get Your Railway URL**
   - Railway will give you a URL like: `bitroot-websocket-production.up.railway.app`
   - Copy this URL

6. **Set Up Custom Domain (Optional but Recommended)**
   - In Railway project settings, go to "Domains"
   - Click "Custom Domain"
   - Add: `ws.bitroot.com.ng`
   - Railway will give you CNAME records to add to your DNS

### Option 2: Deploy via Railway CLI

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize project
railway init

# Link to project (if already created)
railway link

# Deploy
railway up

# Set environment variables
railway variables set PORT=8081
railway variables set BACKEND_API_URL=https://api.bitroot.com.ng/api
railway variables set ALLOWED_ORIGINS=https://www.bitroot.com.ng,https://bitroot.com.ng
railway variables set NODE_ENV=production
```

## DNS Configuration

### After getting Railway URL:

1. **Go to your DNS provider** (where you manage bitroot.com.ng)

2. **Add CNAME record:**
   ```
   Type: CNAME
   Name: ws
   Value: your-railway-url.up.railway.app (or Railway's provided CNAME)
   TTL: 3600
   ```

3. **Wait for DNS propagation** (can take 5-60 minutes)

4. **Verify with:**
   ```bash
   nslookup ws.bitroot.com.ng
   ```

## Alternative: Deploy to Render

1. Go to https://render.com
2. Click "New +" → "Web Service"
3. Connect your GitHub repo or upload files
4. Configure:
   - **Name:** bitroot-websocket
   - **Environment:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `node websocket-server.js`
   - **Plan:** Free

5. Add environment variables (same as Railway)

6. Get your Render URL and set up DNS

## Testing Your Deployment

### Test WebSocket connection:
```bash
# Install wscat for testing
npm install -g wscat

# Test connection
wscat -c "wss://ws.bitroot.com.ng?token=YOUR_TOKEN&user_id=1"
```

### Check if server is running:
```bash
curl https://ws.bitroot.com.ng
```

## Files Needed for Deployment

Make sure you copy these files to this directory:
- ✅ websocket-server.js (main server file)
- ✅ notification-api-client.js (API client)
- ✅ logger.js (logging utility)
- ✅ package.json (already created)
- ✅ .env (create from .env.example)

## Troubleshooting

### Connection Fails
- Check Railway/Render logs
- Verify environment variables are set
- Ensure PORT is set correctly
- Check CORS origins match your frontend URL

### DNS Not Working
- Wait longer (DNS can take up to 48 hours)
- Clear your DNS cache: `ipconfig /flushdns` (Windows)
- Use different DNS checker: https://dnschecker.org

### Railway Logs
```bash
railway logs
```

## Next Steps After Deployment

1. Update Vercel environment variable:
   ```
   NEXT_PUBLIC_WS_HOST=ws.bitroot.com.ng
   ```

2. Redeploy your Vercel app

3. Test notifications on production site

## Cost

- **Railway:** Free tier includes 500 hours/month (enough for 1 server)
- **Render:** Free tier with auto-sleep after 15 mins inactivity
- **Railway Hobby Plan:** $5/month (recommended for production)
