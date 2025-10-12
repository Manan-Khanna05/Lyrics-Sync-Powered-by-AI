import React from 'react';

function LyricsTimeline({ syncedLyrics, currentTime, onSeek }) {
  const duration = syncedLyrics.length > 0
    ? syncedLyrics[syncedLyrics.length - 1].endTime || 300
    : 300;

  return (
    <div className="lyrics-timeline">
      <div className="timeline-track">
        {syncedLyrics.map((line, index) => {
          const startPercent = (line.startTime / duration) * 100;
          const endPercent = ((line.endTime || line.startTime + 5) / duration) * 100;
          const width = endPercent - startPercent;
          const isActive = currentTime >= line.startTime &&
                          currentTime < (line.endTime || line.startTime + 5);

          return (
            <div
              key={index}
              className={`timeline-segment ${isActive ? 'active' : ''}`}
              style={{
                left: `${startPercent}%`,
                width: `${width}%`
              }}
              onClick={() => onSeek(line.startTime)}
              title={line.text}
            >
              <span className="segment-label">{index + 1}</span>
            </div>
          );
        })}
        <div
          className="timeline-progress"
          style={{ width: `${(currentTime / duration) * 100}%` }}
        />
      </div>
    </div>
  );
}

export default LyricsTimeline;