import React, { useState } from 'react';

function AudioUpload({ onUpload, onProcessing }) {
  const [dragActive, setDragActive] = useState(false);
  const [audioInfo, setAudioInfo] = useState(null);
  const [error, setError] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const analyzeAudio = async (file) => {
    setIsAnalyzing(true);
    onProcessing(true);

    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

      // Analyze audio properties
      const duration = audioBuffer.duration;
      const sampleRate = audioBuffer.sampleRate;
      const numberOfChannels = audioBuffer.numberOfChannels;
      
      // Calculate average volume
      const channelData = audioBuffer.getChannelData(0);
      let sum = 0;
      for (let i = 0; i < channelData.length; i++) {
        sum += Math.abs(channelData[i]);
      }
      const averageVolume = sum / channelData.length;

      return {
        buffer: audioBuffer,
        duration,
        sampleRate,
        numberOfChannels,
        averageVolume: (averageVolume * 100).toFixed(2)
      };
    } catch (error) {
      throw new Error('Failed to analyze audio');
    } finally {
      setIsAnalyzing(false);
      onProcessing(false);
    }
  };

  const validateAudioFile = (file) => {
    const validTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/ogg', 'audio/m4a', 'audio/flac'];
    const maxSize = 100 * 1024 * 1024; // 100MB

    if (!file.type.startsWith('audio/') && !validTypes.includes(file.type)) {
      setError('Please upload a valid audio file (MP3, WAV, OGG, M4A, FLAC)');
      return false;
    }

    if (file.size > maxSize) {
      setError('File size should be less than 100MB');
      return false;
    }

    setError('');
    return true;
  };

  const handleFile = async (file) => {
    if (validateAudioFile(file)) {
      const url = URL.createObjectURL(file);
      
      try {
        const analysis = await analyzeAudio(file);
        
        setAudioInfo({
            name: file.name,
            size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
            duration: formatDuration(analysis.duration),
            sampleRate: (analysis.sampleRate / 1000).toFixed(1) + ' kHz',
            channels: analysis.numberOfChannels === 2 ? 'Stereo' : 'Mono',
            averageVolume: analysis.averageVolume + '%',
            quality: getQualityRating(analysis)
          });
  
          onUpload(file, url, analysis.buffer);
        } catch (err) {
          setError('Error analyzing audio file: ' + err.message);
        }
      }
    };
  
    const handleDrop = (e) => {
      e.preventDefault();
      setDragActive(false);
      
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        handleFile(e.dataTransfer.files[0]);
      }
    };
  
    const handleChange = (e) => {
      if (e.target.files && e.target.files[0]) {
        handleFile(e.target.files[0]);
      }
    };
  
    const formatDuration = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = Math.floor(seconds % 60);
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };
  
    const getQualityRating = (analysis) => {
      if (analysis.sampleRate >= 44100 && analysis.numberOfChannels === 2) {
        return '🟢 High Quality';
      } else if (analysis.sampleRate >= 32000) {
        return '🟡 Medium Quality';
      }
      return '🔴 Low Quality';
    };
  
    return (
      <div className="upload-container">
        <div className="upload-header">
          <h2>🎵 Upload Your Audio File</h2>
          <p>AI will automatically sync your lyrics with the audio</p>
        </div>
  
        <div 
          className={`upload-area ${dragActive ? 'drag-active' : ''} ${isAnalyzing ? 'analyzing' : ''}`}
          onDragEnter={() => setDragActive(true)}
          onDragLeave={() => setDragActive(false)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <input 
            type="file" 
            id="audio-input"
            accept="audio/*" 
            onChange={handleChange}
            style={{ display: 'none' }}
            disabled={isAnalyzing}
          />
          <label htmlFor="audio-input" className="upload-label">
            {isAnalyzing ? (
              <>
                <div className="analyzing-spinner"></div>
                <h3>Analyzing Audio...</h3>
                <p>Please wait while we process your file</p>
              </>
            ) : (
              <>
                <div className="upload-icon">🎵</div>
                <h3>Drag & Drop Audio File</h3>
                <p>or click to browse</p>
                <div className="supported-formats">
                  <span className="format-badge">MP3</span>
                  <span className="format-badge">WAV</span>
                  <span className="format-badge">OGG</span>
                  <span className="format-badge">M4A</span>
                  <span className="format-badge">FLAC</span>
                </div>
                <p className="size-limit">Maximum size: 100MB</p>
              </>
            )}
          </label>
        </div>
  
        {error && (
          <div className="error-message">
            <span className="error-icon">❌</span>
            {error}
          </div>
        )}
  
        {audioInfo && !error && (
          <div className="audio-info-card">
            <div className="info-header">
              <h3>✅ Audio Loaded Successfully</h3>
              <div className="quality-badge">{audioInfo.quality}</div>
            </div>
            
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">📁 File Name</span>
                <span className="info-value">{audioInfo.name}</span>
              </div>
              <div className="info-item">
                <span className="info-label">💾 File Size</span>
                <span className="info-value">{audioInfo.size}</span>
              </div>
              <div className="info-item">
                <span className="info-label">⏱️ Duration</span>
                <span className="info-value">{audioInfo.duration}</span>
              </div>
              <div className="info-item">
                <span className="info-label">🎼 Sample Rate</span>
                <span className="info-value">{audioInfo.sampleRate}</span>
              </div>
              <div className="info-item">
                <span className="info-label">🔊 Channels</span>
                <span className="info-value">{audioInfo.channels}</span>
              </div>
              <div className="info-item">
                <span className="info-label">📊 Avg Volume</span>
                <span className="info-value">{audioInfo.averageVolume}</span>
              </div>
            </div>
  
            <div className="ai-features">
              <h4>🤖 AI Features Enabled:</h4>
              <div className="features-list">
                <span className="feature">✓ Beat Detection</span>
                <span className="feature">✓ Speech Recognition</span>
                <span className="feature">✓ Vocal Isolation</span>
                <span className="feature">✓ Smart Timing</span>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
  
  export default AudioUpload;