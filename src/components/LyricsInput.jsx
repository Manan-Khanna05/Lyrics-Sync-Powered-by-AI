import React, { useState } from 'react';
import { parseLRC } from '../utlis/IrcHandler';

function LyricsInput({ lyrics, audioURL, onLyricsChange, onNext, onBack }) {
  const [importMode, setImportMode] = useState('text');
  const [error, setError] = useState('');
  // const [lyricsSource, setLyricsSource] = useState('manual'); // Reserved for future source tracking // manual, paste, lrc, api

  const handleLRCImport = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const lrcContent = event.target.result;
          const parsed = parseLRC(lrcContent);
          const lyricsText = parsed.map(line => line.text).join('\n');
          onLyricsChange(lyricsText);
          setError('');
          alert(`✅ Imported ${parsed.length} lines from LRC file!`);
        } catch (err) {
          setError('Error parsing LRC file');
        }
      };
      reader.readAsText(file);
    }
  };

  const handleTextChange = (e) => {
    onLyricsChange(e.target.value);
    setError('');
  };

  const formatLyrics = () => {
    const lines = lyrics.split('\n');
    const formatted = lines
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n');
    onLyricsChange(formatted);
  };

  const clearLyrics = () => {
    if (window.confirm('Clear all lyrics?')) {
      onLyricsChange('');
    }
  };

  const splitByLines = () => {
    const lines = lyrics.split(/[.!?]\s+/);
    const formatted = lines
      .filter(line => line.trim().length > 0)
      .join('\n');
    onLyricsChange(formatted);
  };

  const lyricsLines = lyrics.split('\n').filter(l => l.trim()).length;
  const wordCount = lyrics.split(/\s+/).filter(w => w.length > 0).length;
  const estimatedDuration = (wordCount * 0.5).toFixed(1); // Rough estimate

  return (
    <div className="lyrics-input-container">
      <div className="lyrics-header">
        <h2>📝 Input Your Lyrics</h2>
        <p>Enter the lyrics line by line for accurate AI synchronization</p>
      </div>

      <div className="input-mode-selector">
        <button 
          className={importMode === 'text' ? 'active' : ''}
          onClick={() => setImportMode('text')}
        >
          ✏️ Type/Paste Lyrics
        </button>
        <button 
          className={importMode === 'lrc' ? 'active' : ''}
          onClick={() => setImportMode('lrc')}
        >
          📄 Import LRC
        </button>
      </div>

      {error && (
        <div className="error-message">
          <span className="error-icon">❌</span>
          {error}
        </div>
      )}

      {importMode === 'text' ? (
        <div className="text-input-section">
          <textarea
            value={lyrics}
            onChange={handleTextChange}
            placeholder="Enter your lyrics here...&#10;&#10;Example:&#10;Line one of the song&#10;Line two of the song&#10;Line three of the song&#10;&#10;Tip: Each line will be synced separately by AI"
            rows={16}
            className="lyrics-textarea"
            autoFocus
          />
          
          <div className="lyrics-stats-card">
            <div className="stat-item">
              <span className="stat-icon">📝</span>
              <div>
                <span className="stat-value">{lyricsLines}</span>
                <span className="stat-label">Lines</span>
              </div>
            </div>
            <div className="stat-item">
              <span className="stat-icon">📊</span>
              <div>
                <span className="stat-value">{wordCount}</span>
                <span className="stat-label">Words</span>
              </div>
            </div>
            <div className="stat-item">
              <span className="stat-icon">⏱️</span>
              <div>
                <span className="stat-value">{estimatedDuration}s</span>
                <span className="stat-label">Est. Duration</span>
              </div>
            </div>
            <div className="stat-item">
              <span className="stat-icon">🔤</span>
              <div>
                <span className="stat-value">{lyrics.length}</span>
                <span className="stat-label">Characters</span>
              </div>
            </div>
          </div>

          <div className="quick-actions">
            <h4>Quick Actions:</h4>
            <button onClick={formatLyrics} className="action-btn">
              🔧 Format & Clean
            </button>
            <button onClick={splitByLines} className="action-btn">
              ✂️ Split by Sentences
            </button>
            <button onClick={clearLyrics} className="action-btn danger">
              🗑️ Clear All
            </button>
          </div>
        </div>
      ) : (
        <div className="lrc-import-section">
          <input 
            type="file" 
            accept=".lrc" 
            onChange={handleLRCImport}
            id="lrc-file"
            style={{ display: 'none' }}
          />
          <label htmlFor="lrc-file" className="lrc-upload-area">
            <span className="upload-icon">📂</span>
            <h3>Choose LRC File</h3>
            <p>Import pre-synced lyrics with timestamps</p>
          </label>
          
          {lyrics && (
            <div className="imported-preview">
              <h4>Imported Lyrics:</h4>
              <div className="preview-content">
                {lyrics.split('\n').slice(0, 10).map((line, idx) => (
                  <p key={idx}>{line}</p>
                ))}
                {lyrics.split('\n').length > 10 && (
                  <p className="more-lines">... and {lyrics.split('\n').length - 10} more lines</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="ai-sync-preview">
        <h4>🤖 AI Will Automatically:</h4>
        <div className="ai-features-grid">
          <div className="ai-feature">
            <span className="feature-icon">🎤</span>
            <span>Detect vocal segments</span>
          </div>
          <div className="ai-feature">
            <span className="feature-icon">⏱️</span>
            <span>Match timing precisely</span>
          </div>
          <div className="ai-feature">
            <span className="feature-icon">🎵</span>
            <span>Analyze beat patterns</span>
          </div>
          <div className="ai-feature">
            <span className="feature-icon">✨</span>
            <span>Optimize sync quality</span>
          </div>
        </div>
      </div>

      <div className="lyrics-navigation">
        <button onClick={onBack} className="btn-secondary">
          ← Back to Upload
        </button>
        <button 
          onClick={onNext} 
          disabled={!lyrics.trim() || lyricsLines === 0}
          className="btn-primary btn-large"
        >
          Next: Auto Sync with AI →
        </button>
      </div>

      <div className="pro-tips">
        <h4>💡 Pro Tips:</h4>
        <ul>
          <li>Keep lines short and concise for better accuracy</li>
          <li>Match the lyrics exactly as sung in the audio</li>
          <li>Remove repeated chorus sections if needed</li>
          <li>AI works best with clear vocal recordings</li>
        </ul>
      </div>
    </div>
  );
}

export default LyricsInput;