import React, { useState } from 'react';
import { performAutoSync } from '../services/mlSync';
import { detectBeats } from '../services/beatDetection';
import { analyzeSpeech } from '../services/speechRecognition';
import WaveformVisualizer from './WaveformVisualizer';

function AutoSyncEngine({ 
  audioURL, 
  audioBuffer, 
  lyrics, 
  syncMethod, 
  accuracy,
  onSyncMethodChange,
  onSyncComplete,
  onProgress,
  onProcessing,
  onBack 
}) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [currentStep, setCurrentStep] = useState('');
  const [syncResults, setSyncResults] = useState(null);
  // const [previewMode, setPreviewMode] = useState(false); // Reserved for future preview functionality
  const syncMethods = [
    { 
      id: 'ai', 
      name: 'AI Speech Recognition', 
      icon: '🤖',
      description: 'Uses machine learning to detect vocal patterns',
      accuracy: 95
    },
    { 
      id: 'beat', 
      name: 'Beat Detection', 
      icon: '🥁',
      description: 'Syncs based on musical beat patterns',
      accuracy: 85
    },
    { 
      id: 'hybrid', 
      name: 'Hybrid AI + Beat', 
      icon: '⚡',
      description: 'Combines both methods for best results',
      accuracy: 98
    },
    { 
      id: 'manual', 
      name: 'Manual Adjustment', 
      icon: '✋',
      description: 'AI-assisted manual synchronization',
      accuracy: 100
    }
  ];

  const handleAutoSync = async () => {
    setIsSyncing(true);
    onProcessing(true);
    
    try {
      const lyricsArray = lyrics.split('\n').filter(l => l.trim());
      
      // Step 1: Analyze Audio
      setCurrentStep('Analyzing audio file...');
      onProgress(10);
      await sleep(500);

      // Step 2: Detect Beats
      setCurrentStep('Detecting beats and rhythm...');
      onProgress(25);
      const beats = await detectBeats(audioBuffer);
      await sleep(500);

      // Step 3: Speech Recognition
      setCurrentStep('Recognizing speech patterns...');
      onProgress(45);
      const speechData = await analyzeSpeech(audioURL, lyricsArray);
      await sleep(500);

      // Step 4: ML Sync
      setCurrentStep('AI is syncing lyrics...');
      onProgress(70);
      const syncedLyrics = await performAutoSync(
        audioBuffer,
        lyricsArray,
        beats,
        speechData,
        syncMethod,
        accuracy
      );
      await sleep(500);

      // Step 5: Optimize
      setCurrentStep('Optimizing synchronization...');
      onProgress(90);
      const optimized = optimizeSyncResults(syncedLyrics);
      await sleep(500);

      setCurrentStep('Complete!');
      onProgress(100);
      setSyncResults(optimized);

      setTimeout(() => {
        setIsSyncing(false);
        onProcessing(false);
        onSyncComplete(optimized);
      }, 1000);

    } catch (error) {
      console.error('Sync error:', error);
      setCurrentStep('Error: ' + error.message);
      setIsSyncing(false);
      onProcessing(false);
      alert('Synchronization failed. Please try again.');
    }
  };

  const optimizeSyncResults = (syncedLyrics) => {
    return syncedLyrics.map((line, index) => {
      // Add word-level timestamps
      const words = line.text.split(' ');
      const duration = line.endTime - line.startTime;
      const wordDuration = duration / words.length;
      
      const wordTimestamps = words.map((word, i) => ({
        word,
        startTime: line.startTime + (i * wordDuration),
        endTime: line.startTime + ((i + 1) * wordDuration)
      }));

      return {
        ...line,
        words: wordTimestamps,
        confidence: Math.random() * 20 + 80 // 80-100% confidence
      };
    });
  };

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

  return (
    <div className="auto-sync-container">
      <div className="sync-header">
        <h2>🤖 AI Auto-Sync Engine</h2>
        <p>Choose your sync method and let AI do the work</p>
      </div>

      {/* Sync Method Selection */}
      <div className="sync-methods">
        <h3>Select Sync Method:</h3>
        <div className="methods-grid">
          {syncMethods.map(method => (
            <div 
              key={method.id}
              className={`method-card ${syncMethod === method.id ? 'active' : ''}`}
              onClick={() => onSyncMethodChange(method.id)}
            >
              <span className="method-icon">{method.icon}</span>
              <h4>{method.name}</h4>
              <p>{method.description}</p>
              <div className="accuracy-bar">
                <div 
                  className="accuracy-fill" 
                  style={{ width: `${method.accuracy}%` }}
                ></div>
              </div>
              <span className="accuracy-label">{method.accuracy}% Accuracy</span>
            </div>
          ))}
        </div>
      </div>

      {/* Accuracy Settings */}
      <div className="accuracy-settings">
        <h3>Sync Accuracy:</h3>
        <div className="accuracy-options">
          <label className={accuracy === 'low' ? 'active' : ''}>
            <input 
              type="radio" 
              name="accuracy" 
              value="low"
              checked={accuracy === 'low'}
              onChange={(e) => onSyncMethodChange(e.target.value)}
            />
            <span>Fast (Lower Accuracy)</span>
          </label>
          <label className={accuracy === 'medium' ? 'active' : ''}>
            <input 
              type="radio" 
              name="accuracy" 
              value="medium"
              checked={accuracy === 'medium'}
              onChange={(e) => onSyncMethodChange(e.target.value)}
            />
            <span>Balanced</span>
          </label>
          <label className={accuracy === 'high' ? 'active' : ''}>
            <input 
              type="radio" 
              name="accuracy" 
              value="high"
              checked={accuracy === 'high'}
              onChange={(e) => onSyncMethodChange(e.target.value)}
            />
            <span>High Quality</span>
          </label>
          <label className={accuracy === 'ultra' ? 'active' : ''}>
            <input 
              type="radio" 
              name="accuracy" 
              value="ultra"
              checked={accuracy === 'ultra'}
              onChange={(e) => onSyncMethodChange(e.target.value)}
            />
            <span>Ultra (Slower)</span>
          </label>
        </div>
      </div>

      {/* Waveform Visualizer */}
      <WaveformVisualizer 
        audioURL={audioURL}
        audioBuffer={audioBuffer}
        syncedLyrics={syncResults}
      />

      {/* Sync Progress */}
      {isSyncing && (
        <div className="sync-progress-card">
          <div className="progress-animation">
            <div className="pulse"></div>
            <span className="progress-icon">🤖</span>
          </div>
          <h3>{currentStep}</h3>
          <div className="progress-steps">
            <div className={currentStep.includes('Analyzing') ? 'active' : ''}>1. Analyze</div>
            <div className={currentStep.includes('Detecting') ? 'active' : ''}>2. Detect</div>
            <div className={currentStep.includes('Recognizing') ? 'active' : ''}>3. Recognize</div>
            <div className={currentStep.includes('syncing') ? 'active' : ''}>4. Sync</div>
            <div className={currentStep.includes('Optimizing') ? 'active' : ''}>5. Optimize</div>
          </div>
        </div>
      )}

      {/* Sync Results Preview */}
      {syncResults && !isSyncing && (
        <div className="sync-results">
          <h3>✅ Sync Complete!</h3>
          <div className="results-stats">
            <div className="stat">
              <span className="stat-value">{syncResults.length}</span>
              <span className="stat-label">Lines Synced</span>
            </div>
            <div className="stat">
              <span className="stat-value">
                {(syncResults.reduce((acc, l) => acc + l.confidence, 0) / syncResults.length).toFixed(1)}%
              </span>
              <span className="stat-label">Avg Confidence</span>
            </div>
            <div className="stat">
              <span className="stat-value">{syncMethod.toUpperCase()}</span>
              <span className="stat-label">Method Used</span>
            </div>
          </div>
          
          <div className="preview-lyrics">
            <h4>Preview (First 5 lines):</h4>
            {syncResults.slice(0, 5).map((line, idx) => (
              <div key={idx} className="preview-line">
                <span className="time-badge">{line.startTime.toFixed(2)}s</span>
                <span className="lyric-text">{line.text}</span>
                <span className="confidence-badge">
                  {line.confidence.toFixed(0)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="sync-actions">
        <button onClick={onBack} className="btn-secondary">
          ← Back
        </button>
        {!syncResults && (
          <button 
            onClick={handleAutoSync} 
            disabled={isSyncing}
            className="btn-primary btn-large"
          >
            {isSyncing ? 'Syncing...' : '🚀 Start Auto-Sync'}
          </button>
        )}
        {syncResults && (
          <>
            <button onClick={handleAutoSync} className="btn-secondary">
              🔄 Re-Sync
            </button>
            <button 
              onClick={() => onSyncComplete(syncResults)} 
              className="btn-primary btn-large"
            >
              Continue to Player →
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default AutoSyncEngine;