# 🎵 AI Lyrics Sync Studio

An advanced, AI-powered lyrics synchronization application built with React. Automatically sync lyrics with audio files using machine learning, speech recognition, and beat detection.

![AI Lyrics Sync Studio](https://img.shields.io/badge/React-19.2.0-blue)
![License](https://img.shields.io/badge/License-MIT-green)
![Status](https://img.shields.io/badge/Status-Production%20Ready-brightgreen)

## ✨ Features

### Core Features
- 🤖 **AI-Powered Auto Sync** - Automatically synchronize lyrics using machine learning
- 🎤 **Speech Recognition** - Detect vocal segments and match them with lyrics
- 🥁 **Beat Detection** - Sync lyrics to musical beats
- ⚡ **Hybrid Mode** - Combine AI, speech, and beat detection for best results
- 📊 **Waveform Visualization** - Visual representation of audio with lyric markers

### Player Features
- 🎵 **Real-time Lyrics Display** - Synchronized lyrics playback
- 📝 **Multiple Highlight Modes** - Line-by-line, word-by-word, or character-by-character
- 🎤 **Karaoke Mode** - Fill animation for singing along
- 🎨 **Theme Support** - Dark and light themes
- ⚙️ **Playback Controls** - Speed control, volume, seeking
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile

### Export & Import
- 💾 **LRC Export** - Save synced lyrics in LRC format
- 📄 **Multiple Formats** - Support for LRC, SRT, ASS formats
- 💿 **Project Management** - Save and load projects
- 📥 **Import Support** - Import existing LRC files

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/Manan-Khanna05/Lyrics-Sync-Powered-by-AI.git

# Navigate to project directory
cd Lyrics-Sync-Powered-by-AI

# Install dependencies
npm install

# Start development server
npm start
```

The application will open at `http://localhost:3000`

## 🎯 Usage

1. **Upload Audio**: Upload your audio file (MP3, WAV, etc.)
2. **Add Lyrics**: Input or import your lyrics
3. **Auto-Sync**: Choose your preferred sync method:
   - **AI Speech Recognition** - Best for vocals
   - **Beat Detection** - Best for instrumental tracks
   - **Hybrid Mode** - Combines multiple methods
   - **Manual Sync** - AI-assisted manual synchronization
4. **Play & Enjoy**: Experience perfectly synchronized lyrics

## 🛠️ Technology Stack

- **Frontend**: React 19.2.0
- **Audio Processing**: Web Audio API
- **Machine Learning**: Custom ML algorithms for sync
- **Visualization**: Canvas-based waveform rendering
- **Styling**: Modern CSS with responsive design

## 📁 Project Structure

```
src/
├── components/          # React components
│   ├── AIPlayer.jsx    # Main audio player
│   ├── AudioUpload.jsx # File upload component
│   ├── AutoSyncEngine.jsx # Sync processing
│   ├── LyricsInput.jsx # Lyrics input/import
│   ├── LyricsTimeline.jsx # Timeline visualization
│   ├── SyncControls.jsx # Sync controls
│   └── WaveformVisualizer.jsx # Audio visualization
├── hooks/              # Custom React hooks
├── services/           # Core services
│   ├── audioAnalysis.js # Audio feature extraction
│   ├── beatDetection.js # Beat detection algorithms
│   ├── mlSync.js       # ML-based synchronization
│   └── speechRecognition.js # Speech processing
└── utils/              # Utility functions
```

## 🔧 Available Scripts

- `npm start` - Start development server
- `npm run build` - Build for production
- `npm test` - Run tests
- `npm run eject` - Eject from Create React App

## 🎨 Customization

The application supports extensive customization:

- **Themes**: Switch between dark and light modes
- **Visual Effects**: Enable neon mode, particle effects, beat visualization
- **Sync Accuracy**: Choose from low, medium, high, or ultra precision
- **Playback Speed**: Adjust playback rate for practice
- **Highlight Modes**: Line, word, or character-level highlighting

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Web Audio API for audio processing capabilities
- React community for excellent documentation
- Contributors and testers who helped improve the application

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/Manan-Khanna05/Lyrics-Sync-Powered-by-AI/issues) page
2. Create a new issue with detailed description
3. Contact the maintainers

---

**Made with ❤️ by [Manan Khanna](https://github.com/Manan-Khanna05)**

*Experience the future of lyrics synchronization with AI technology!*
