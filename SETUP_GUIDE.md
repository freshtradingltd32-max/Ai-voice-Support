# 📖 Complete Setup Guide

## Step-by-Step Installation

### Step 1: Install Node.js

1. Go to https://nodejs.org/
2. Download the LTS version (18.x or higher)
3. Run the installer
4. Verify installation:
   ```bash
   node --version
   npm --version
   ```

### Step 2: Get Gemini API Key

1. Visit https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the key (starts with `AIza...`)

### Step 3: Install Dependencies

```bash
# Open terminal in project folder
npm install
```

This will install:
- React 18.3
- TypeScript 5.6
- Vite 5.4
- Lucide React (icons)

### Step 4: Configure API Key

1. Open the `.env` file in a text editor
2. Find this line:
   ```
   VITE_GEMINI_API_KEY=YOUR_API_KEY_HERE
   ```
3. Replace `YOUR_API_KEY_HERE` with your actual API key
4. Save the file

**Example:**
```env
VITE_GEMINI_API_KEY=AIzaSyC1234567890abcdefghijklmnopqrstuvwxyz
```

**Important:**
- No quotes around the key
- No spaces around the `=` sign
- Don't share this file publicly

### Step 5: Start Development Server

```bash
npm run dev
```

You should see:
```
  VITE v5.4.11  ready in 500 ms

  ➜  Local:   http://localhost:3000/
  ➜  Network: use --host to expose
```

### Step 6: Open in Browser

1. Open Chrome or Edge
2. Go to http://localhost:3000
3. You should see the Apex Hardware interface

### Step 7: Test Voice Chat

1. Click **"Begin Voice Chat"** button
2. Browser will ask for microphone permission
3. Click **"Allow"**
4. Say "Hello" or "Hi"
5. You should hear Claude respond

## ✅ Success Checklist

- [ ] Node.js installed and verified
- [ ] Gemini API key obtained
- [ ] Dependencies installed (`npm install` completed)
- [ ] `.env` file has your API key
- [ ] Development server running (`npm run dev`)
- [ ] Page loads at http://localhost:3000
- [ ] No errors in browser console (F12)
- [ ] Microphone permission granted
- [ ] Can hear AI voice responses

## 🔍 Verification

### Check API Key is Loaded

1. Open browser console (F12)
2. Type: `import.meta.env.VITE_GEMINI_API_KEY`
3. Should show your API key (not "YOUR_API_KEY_HERE")

### Check Microphone Access

1. Click "Begin Voice Chat"
2. Look for microphone icon in browser address bar
3. Should say "Allowed" or show green indicator

### Check Audio Output

1. Start voice chat
2. Say something
3. Check "Live Transcript" panel
4. Your words should appear
5. AI response should play through speakers

## 🚨 Common Issues

### Issue: "npm install" fails

**Solution:**
```bash
# Clear cache
npm cache clean --force

# Try again
npm install
```

### Issue: Port 3000 already in use

**Solution:**
```bash
# Kill process on port 3000
# On Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# On Mac/Linux:
lsof -ti:3000 | xargs kill
```

Or use different port:
```bash
npm run dev -- --port 3001
```

### Issue: API key not found

**Solutions:**
1. Verify `.env` file exists in project root
2. Check filename is exactly `.env` (not `.env.txt`)
3. Restart dev server after editing `.env`
4. Check no typos in variable name

### Issue: Microphone permission denied

**Solutions:**
1. Click lock icon in browser address bar
2. Set microphone to "Allow"
3. Refresh the page
4. Try in Chrome or Edge (not Firefox/Safari)

### Issue: No audio output

**Solutions:**
1. Check system volume
2. Check browser isn't muted (right-click tab)
3. Try with headphones
4. Check browser console for errors

## 📱 Testing on Different Devices

### Desktop (Recommended)
- Windows 10/11 with Chrome/Edge
- macOS with Chrome/Edge
- Linux with Chrome/Chromium

### Mobile (Limited Support)
- May work on Android Chrome
- iOS Safari has limitations
- Desktop experience recommended

## 🔄 Updating

To update dependencies:

```bash
npm update
```

To reinstall everything:

```bash
rm -rf node_modules package-lock.json
npm install
```

## 📊 Development Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |

## 🎓 Next Steps

Once everything works:

1. **Customize** - Edit `src/constants.ts` for different prompts
2. **Style** - Modify Tailwind classes in `src/App.tsx`
3. **Deploy** - Build and deploy to Vercel/Netlify
4. **Extend** - Add more features and tools

## 💡 Tips

1. **Use headphones** - Prevents echo/feedback
2. **Quiet environment** - Better speech recognition
3. **Clear speech** - Speak naturally and clearly
4. **Chrome/Edge** - Best browser compatibility
5. **Check console** - F12 for debugging info

## 🆘 Still Stuck?

1. Check all steps completed
2. Verify API key is valid at https://aistudio.google.com/
3. Check browser console (F12) for specific errors
4. Try in incognito/private mode
5. Disable browser extensions

## 📞 Quick Reference

**API Key:** https://aistudio.google.com/app/apikey  
**Local URL:** http://localhost:3000  
**Stop Server:** Press `Ctrl+C` in terminal  
**Restart:** `npm run dev`

---

**You're all set! Enjoy your AI voice assistant! 🎉**
