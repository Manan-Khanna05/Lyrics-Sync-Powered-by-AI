import React, { useState, useReducer } from 'react';
import AudioUpload from './components/AudioUpload';
import LyricsInput from './components/LyricsInput';
import AutoSyncEngine from './components/AutoSyncEngine';
import AIPlayer from './components/AIPlayer';
import { saveProject, loadProject } from './utlis/storage';

const initialState = {
  audioFile: null,
  audioURL: null,
  audioBuffer: null,
  lyrics: '',
  syncedLyrics: [],
  mode: 'upload', // upload, input, auto-sync, play
  syncMethod: 'ai', // ai, beat, manual, hybrid
  isProcessing: false,
  progress: 0,
  settings: {
    theme: 'dark',
    autoScroll: true,
    visualizer: 'waveform', // waveform, spectrum, particles
    syncAccuracy: 'high', // low, medium, high, ultra
    language: 'en',
    showTranslation: false,
    karaoke: true,
    highlightMode: 'word' // line, word, character
  }
};

function reducer(state, action) {
  switch (action.type) {
    case 'SET_AUDIO':
      return { 
        ...state, 
        audioFile: action.payload.file,
        audioURL: action.payload.url,
        audioBuffer: action.payload.buffer
      };
    
    case 'SET_LYRICS':
      return { ...state, lyrics: action.payload };
    
    case 'SET_SYNCED_LYRICS':
      return { ...state, syncedLyrics: action.payload };
    
    case 'SET_MODE':
      return { ...state, mode: action.payload };
    
    case 'SET_SYNC_METHOD':
      return { ...state, syncMethod: action.payload };
    
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload };
    
    case 'SET_PROGRESS':
      return { ...state, progress: action.payload };
    
    case 'UPDATE_SETTINGS':
      return { 
        ...state, 
        settings: { ...state.settings, ...action.payload } 
      };
    
    case 'LOAD_PROJECT':
      return { ...state, ...action.payload };
    
    case 'RESET':
      return initialState;
    
    default:
      return state;
  }
}

function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [notification, setNotification] = useState(null);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSaveProject = () => {
    const project = {
      lyrics: state.lyrics,
      syncedLyrics: state.syncedLyrics,
      settings: state.settings,
      syncMethod: state.syncMethod
    };
    saveProject(project);
    showNotification('✅ Project saved successfully!', 'success');
  };

  const handleLoadProject = () => {
    const project = loadProject();
    if (project) {
      dispatch({ type: 'LOAD_PROJECT', payload: project });
      showNotification('✅ Project loaded!', 'success');
    } else {
      showNotification('❌ No saved project found!', 'error');
    }
  };

  return (
    <div className={`app theme-${state.settings.theme}`}>
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <h1>🎵 AI Lyrics Sync Studio</h1>
          <span className="version-badge">v2.0 - Auto Sync</span>
        </div>
        
        <div className="header-controls">
          <button onClick={handleSaveProject} className="btn-icon" title="Save Project">
            💾
          </button>
          <button onClick={handleLoadProject} className="btn-icon" title="Load Project">
            📂
          </button>
          <button 
            onClick={() => dispatch({ 
              type: 'UPDATE_SETTINGS', 
              payload: { theme: state.settings.theme === 'dark' ? 'light' : 'dark' }
            })}
            className="btn-icon"
            title="Toggle Theme"
          >
            {state.settings.theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      {/* Notification */}
      {notification && (
        <div className={`notification notification-${notification.type}`}>
          {notification.message}
        </div>
      )}

      {/* Progress Bar */}
      {state.isProcessing && (
        <div className="processing-overlay">
          <div className="processing-content">
            <div className="spinner"></div>
            <h3>Processing Audio...</h3>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${state.progress}%` }}
              ></div>
            </div>
            <p>{Math.round(state.progress)}% Complete</p>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav className="mode-tabs">
        <button 
          className={state.mode === 'upload' ? 'active' : ''}
          onClick={() => dispatch({ type: 'SET_MODE', payload: 'upload' })}
        >
          <span className="step-number">1</span>
          Upload Audio
        </button>
        <button 
          className={state.mode === 'input' ? 'active' : ''}
          onClick={() => dispatch({ type: 'SET_MODE', payload: 'input' })}
          disabled={!state.audioFile}
        >
          <span className="step-number">2</span>
          Input Lyrics
        </button>
        <button 
          className={state.mode === 'auto-sync' ? 'active' : ''}
          onClick={() => dispatch({ type: 'SET_MODE', payload: 'auto-sync' })}
          disabled={!state.audioFile || !state.lyrics}
        >
          <span className="step-number">3</span>
          Auto Sync
        </button>
        <button 
          className={state.mode === 'play' ? 'active' : ''}
          onClick={() => dispatch({ type: 'SET_MODE', payload: 'play' })}
          disabled={state.syncedLyrics.length === 0}
        >
          <span className="step-number">4</span>
          Play
        </button>
      </nav>

      {/* Main Content */}
      <main className="app-main">
        {state.mode === 'upload' && (
          <AudioUpload 
            onUpload={async (file, url, buffer) => {
              dispatch({ 
                type: 'SET_AUDIO', 
                payload: { file, url, buffer } 
              });
              dispatch({ type: 'SET_MODE', payload: 'input' });
              showNotification('✅ Audio loaded successfully!', 'success');
            }}
            onProcessing={(isProcessing) => 
              dispatch({ type: 'SET_PROCESSING', payload: isProcessing })
            }
          />
        )}

        {state.mode === 'input' && (
          <LyricsInput 
            lyrics={state.lyrics}
            audioURL={state.audioURL}
            onLyricsChange={(lyrics) => dispatch({ type: 'SET_LYRICS', payload: lyrics })}
            onNext={() => dispatch({ type: 'SET_MODE', payload: 'auto-sync' })}
            onBack={() => dispatch({ type: 'SET_MODE', payload: 'upload' })}
          />
        )}

        {state.mode === 'auto-sync' && (
          <AutoSyncEngine 
            audioURL={state.audioURL}
            audioBuffer={state.audioBuffer}
            lyrics={state.lyrics}
            syncMethod={state.syncMethod}
            accuracy={state.settings.syncAccuracy}
            onSyncMethodChange={(method) => 
              dispatch({ type: 'SET_SYNC_METHOD', payload: method })
            }
            onSyncComplete={(syncedLyrics) => {
              dispatch({ type: 'SET_SYNCED_LYRICS', payload: syncedLyrics });
              dispatch({ type: 'SET_MODE', payload: 'play' });
              showNotification('✅ Lyrics synced successfully!', 'success');
            }}
            onProgress={(progress) => 
              dispatch({ type: 'SET_PROGRESS', payload: progress })
            }
            onProcessing={(isProcessing) => 
              dispatch({ type: 'SET_PROCESSING', payload: isProcessing })
            }
            onBack={() => dispatch({ type: 'SET_MODE', payload: 'input' })}
          />
        )}

        {state.mode === 'play' && (
          <AIPlayer 
            audioURL={state.audioURL}
            syncedLyrics={state.syncedLyrics}
            settings={state.settings}
            onSettingsChange={(settings) => 
              dispatch({ type: 'UPDATE_SETTINGS', payload: settings })
            }
            onEdit={() => dispatch({ type: 'SET_MODE', payload: 'auto-sync' })}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>Powered by AI • Made by Manan Khanna • v2.0</p>
        <p className="tech-stack">
          React • Web Audio API • Speech Recognition • ML Beat Detection
        </p>
      </footer>
    </div>
  );
}

export default App;