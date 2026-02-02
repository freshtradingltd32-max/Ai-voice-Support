# 🎯 Apex Hardware AI Voice Assistant

A production-ready AI voice support agent for hardware consultation, powered by Google's Gemini 2.0 Flash with Multimodal Live API.

## ✨ Features

- 🎤 **Real-time Voice Conversation** - Natural bidirectional voice chat
- 💻 **Hardware Expertise** - CPUs, RAM, and SSDs consultation
- 📊 **Live Summaries** - Real-time consultation summaries
- 🤖 **Powered by Gemini 2.0** - Latest multimodal AI technology
- 🎨 **Modern UI** - Beautiful, responsive interface
- 🔒 **Privacy-Focused** - Ethical AI practices

## 🚀 Quick Start

### 1. Prerequisites

- **Node.js 18+** - [Download](https://nodejs.org/)
- **Gemini API Key** - [Get Free Key](https://aistudio.google.com/app/apikey)

### 2. Installation

```bash
# Install dependencies
npm install
```

### 3. Configuration

1. Open the `.env` file
2. Replace `YOUR_API_KEY_HERE` with your actual Gemini API key:

```env
VITE_GEMINI_API_KEY=AIzaSyC1234567890abcdefghijklmnopqrstuvwxyz
```

### 4. Run

```bash
# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Test

1. Click **"Begin Voice Chat"**
2. Allow microphone access
3. Say "Hello"
4. Listen to Claude respond!

## 📁 Project Structure

```
apex-hardware-ai-voice-assistant/
├── src/
│   ├── App.tsx           # Main application
│   ├── main.tsx          # Entry point
│   ├── types.ts          # TypeScript types
│   └── constants.ts      # System instructions
├── .env                  # YOUR API KEY HERE
├── .env.example          # Template
├── index.html            # HTML template
├── package.json          # Dependencies
├── vite.config.ts        # Vite config
└── tsconfig.json         # TypeScript config
```

## 🎮 How to Use

1. **Start a conversation** - Click "Begin Voice Chat"
2. **Speak naturally** - Describe your hardware needs
3. **Get recommendations** - Receive expert advice
4. **View summary** - See recommendations in real-time

## 🔧 Customization

### Change AI Voice

Edit `src/App.tsx` line with `voice_name`:

```typescript
voice_name: 'Puck'  // Options: Puck, Charon, Kore, Fenrir, Aoede
```

### Modify System Instructions

Edit `src/constants.ts` to customize AI behavior.

### Change Theme

Modify Tailwind classes in `src/App.tsx`.

## 🌐 Browser Support

| Browser | Status |
|---------|--------|
| Chrome 90+ | ✅ Recommended |
| Edge 90+ | ✅ Recommended |
| Firefox 88+ | ⚠️ Limited |
| Safari 14+ | ⚠️ Limited |

## 🐛 Troubleshooting

### "API key not found" Error

1. Check `.env` file exists in project root
2. Verify API key is set correctly (no quotes, no spaces)
3. Restart dev server: `Ctrl+C` then `npm run dev`

### Microphone Not Working

1. Check browser permissions (click lock icon in address bar)
2. Allow microphone access
3. Use Chrome or Edge
4. Ensure you're on `http://localhost` or `https://`

### No Audio Output

1. Check system volume
2. Check browser isn't muted
3. Try with headphones
4. Check browser console (F12) for errors

### WebSocket Connection Fails

1. Verify API key is valid
2. Check internet connection
3. Ensure API has access to Gemini 2.0 Flash

## 📚 API Documentation

This app uses:
- **Gemini 2.0 Flash** - Latest multimodal model
- **Multimodal Live API** - Real-time voice interaction
- **WebSocket** - Bidirectional communication

## 🔒 Security

- API keys stored in local `.env` only
- `.gitignore` configured to protect sensitive files
- No server-side storage
- Direct client-to-Gemini communication

## 🏗️ Build for Production

```bash
# Build
npm run build

# Preview
npm run preview
```

Deploy the `dist` folder to any static hosting service.

## 💰 Cost

**Gemini API Pricing:**
- Free tier: Good for testing
- Paid tier: ~$0.35 per 1M tokens
- Voice features included

## 📄 License

MIT License - Use freely for commercial projects

## 🆘 Support

- Check browser console (F12) for errors
- Verify all prerequisites are met
- Ensure API key is valid
- Test microphone in other apps

## 🎉 Enjoy!

Built with ❤️ for Apex Hardware Inc

---

**Get your API key:** https://aistudio.google.com/app/apikey

**Report issues:** Check browser console for detailed error messages
