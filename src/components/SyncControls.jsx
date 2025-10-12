import React from 'react';

function SyncControls({
  isPlaying,
  currentTime,
  duration,
  volume,
  playbackSpeed,
  onPlayPause,
  onSeek,
  onVolumeChange,
  onSpeedChange
}) {

  const formatTime = (seconds) => {
    if (isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProgressClick = (e) => {
    const progressBar = e.currentTarget;
    const rect = progressBar.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    onSeek(newTime);
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="sync-controls-container">
      {/* Progress Bar */}
      <div className="progress-section" onClick={handleProgressClick}>
        <div className="progress-bar-track">
          <div
            className="progress-bar-fill"
            style={{ width: `${progressPercentage}%` }}
          />
          <div
            className="progress-handle"
            style={{ left: `${progressPercentage}%` }}
          />
        </div>
        <div className="time-display">
          <span className="current-time">{formatTime(currentTime)}</span>
          <span className="duration-time">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Main Controls */}
      <div className="main-controls">
        {/* Previous 10s */}
        <button
          onClick={() => onSeek(Math.max(0, currentTime - 10))}
          className="control-btn"
          title="Rewind 10s"
        >
          ⏪
        </button>

        {/* Play/Pause */}
        <button
          onClick={onPlayPause}
          className="control-btn play-pause-btn"
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? '⏸️' : '▶️'}
        </button>

        {/* Next 10s */}
        <button
          onClick={() => onSeek(Math.min(duration, currentTime + 10))}
          className="control-btn"
          title="Forward 10s"
        >
          ⏩
        </button>

        {/* Volume Control */}
        <div className="volume-control">
          <span className="volume-icon">
            {volume === 0 ? '🔇' : volume < 0.5 ? '🔉' : '🔊'}
          </span>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="volume-slider"
          />
          <span className="volume-value">{Math.round(volume * 100)}%</span>
        </div>

        {/* Playback Speed */}
        <div className="speed-control">
          <span className="speed-icon">⚡</span>
          <select
            value={playbackSpeed}
            onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
            className="speed-select"
          >
            <option value="0.25">0.25x</option>
            <option value="0.5">0.5x</option>
            <option value="0.75">0.75x</option>
            <option value="1.0">1.0x</option>
            <option value="1.25">1.25x</option>
            <option value="1.5">1.5x</option>
            <option value="1.75">1.75x</option>
            <option value="2.0">2.0x</option>
          </select>
        </div>

        {/* Loop Toggle */}
        <button className="control-btn" title="Loop">
          🔁
        </button>

        {/* Shuffle */}
        <button className="control-btn" title="Shuffle">
          🔀
        </button>
      </div>
    </div>
  );
}

export default SyncControls;