# 🚀 Render Backend Deployment Guide

## ✅ Checklist Completed

- [x] Copy contracts/artifacts/ to backend/contracts/
- [x] Update relayer.js paths (supports both local & Render)
- [x] CORS configured for Vercel + Render
- [ ] Set environment variables on Render
- [ ] Update frontend API URL
- [ ] Test connection after deploy

---

## 📋 **Step-by-Step Deployment**

### **Step 1: Push to Git**

```bash
cd /home/aravinth/Downloads/SafeHaven-with-Blockchain-main

# Add all changes
git add backend/contracts/
git add backend/blockchain/relayer.js
git add backend/index.js
git add .env.example

# Commit
git commit -m "Prepare backend for Render deployment"

# Push to GitHub
git push
```

---

### **Step 2: Create Render Web Service**

1. **Login to Render**: https://dashboard.render.com
2. **Click "New +"** → **"Web Service"**
3. **Connect GitHub Repository**:
   - Repository: `SafeHaven-with-Blockchain-main`
   - Branch: `main` (or your branch)

4. **Configure Settings**:

| Setting | Value |
|---------|-------|
| **Name** | `safehaven-backend` |
| **Region** | Singapore (closest to India) |
| **Branch** | `main` |
| **Root Directory** | `backend` |
| **Runtime** | `Node` |
| **Build Command** | `npm install` |
| **Start Command** | `node index.js` |
| **Instance Type** | `Free` |

---

### **Step 3: Add Environment Variables**

Click **"Advanced"** → **"Add Environment Variable"** for each:

```env
# MongoDB Connection
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/safehaven?retryWrites=true&w=majority

# Blockchain Configuration
ADMIN_PRIVATE_KEY=your_admin_wallet_private_key
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your_infura_project_id

# CORS & URLs
FRONTEND_URL=https://safehaven-eta.vercel.app
BACKEND_URL=https://safehaven-backend.onrender.com
PORT=3000

# Optional: Admin Wallet
ADMIN_WALLET_ADDRESS=0xYourAdminWalletAddress
```

⚠️ **Important**: 
- Never commit `.env` file to Git
- Keep private keys secure!

---

### **Step 4: Deploy**

1. Click **"Create Web Service"**
2. Wait for deployment (2-5 minutes)
3. Copy your backend URL: `https://safehaven-backend.onrender.com`

---

### **Step 5: Test Backend**

Open in browser:
```
https://safehaven-backend.onrender.com
```

Expected response:
```json
{
  "name": "SafeHaven API",
  "version": "1.0.0",
  "status": "Running",
  "endpoints": {
    "health": "/api/health",
    "users": "/api/users",
    "blockchain": "/api/blockchain"
  }
}
```

Test health endpoint:
```
https://safehaven-backend.onrender.com/api/health
```

---

### **Step 6: Update Frontend**

Update frontend `.env` file:

```env
# Change this line:
VITE_API_BASE_URL=https://safehaven-backend.onrender.com/api

# Keep other values same
VITE_CONTRACT_ADDRESS=0x...
VITE_FORWARDER_ADDRESS=0x...
VITE_WALLETCONNECT_PROJECT_ID=your_project_id
```

Then deploy frontend to Vercel:

```bash
cd frontend
git add .env
git commit -m "Update backend API URL for production"
git push
```

Vercel will auto-deploy.

---

## 🔧 **Troubleshooting**

### **Issue: "Cannot find module"**

**Solution**: Make sure `backend/contracts/artifacts/` folder exists:

```bash
# Verify folder exists
ls backend/contracts/artifacts/contracts/TrustedForwarder.sol/TrustedForwarder.json

# If not found, copy again:
cp -r contracts/artifacts backend/contracts/
git add backend/contracts/
git commit -m "Add contract artifacts"
git push
```

---

### **Issue: "CORS Error"**

**Solution**: Check CORS configuration:

1. Verify `FRONTEND_URL` is set correctly in Render
2. Check browser console for exact error
3. Add frontend URL to `ALLOWED_ORIGINS` array in `backend/index.js`

---

### **Issue: "MongoDB Connection Failed"**

**Solution**:
1. Check MongoDB Atlas IP whitelist (allow `0.0.0.0/0` for all IPs)
2. Verify connection string is correct
3. Check MongoDB cluster is running

---

### **Issue: "Blockchain Not Initialized"**

**Solution**:
1. Verify `ADMIN_PRIVATE_KEY` is set
2. Check `SEPOLIA_RPC_URL` is valid
3. Ensure contract addresses are correct in `blockchain-deployment.json`

---

## 📊 **Render Dashboard Settings**

### **Auto-Deploy**
- ✅ Enabled by default
- Every `git push` will trigger deployment

### **Logs**
- View logs: Dashboard → Your Service → **Logs** tab
- Real-time streaming logs

### **Settings**
- **Auto-Deploy**: On
- **Health Check Path**: `/api/health`
- **Disk**: Not needed (using MongoDB Atlas)

---

## 🎯 **Final Architecture**

```
┌──────────────────────┐
│   Frontend (Vercel)  │
│  safehaven.vercel.app│
└──────────┬───────────┘
           │ HTTPS API
           ↓
┌──────────────────────┐
│   Backend (Render)   │
│ backend.onrender.com │
└──────────┬───────────┘
           │
           ↓
┌──────────────────────┐
│  MongoDB Atlas       │
│  (Cloud Database)    │
└──────────────────────┘
```

---

## ✅ **Post-Deployment Checklist**

- [ ] Backend URL accessible: `https://your-backend.onrender.com`
- [ ] Health check passes: `/api/health`
- [ ] Frontend can connect to backend
- [ ] WalletConnect works
- [ ] Can create danger zones
- [ ] Location updates work
- [ ] Alerts are created

---

## 🎉 **Success!**

Your SafeHaven backend is now live on Render!

**Next Steps:**
1. Test all features
2. Monitor logs in Render dashboard
3. Update documentation with production URLs
4. Share with users! 🚀

---

## 📞 **Support Links**

- Render Docs: https://render.com/docs
- MongoDB Atlas: https://www.mongodb.com/cloud/atlas
- Infura (RPC): https://infura.io/dashboard
