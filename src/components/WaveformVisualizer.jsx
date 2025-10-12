import React, { useEffect, useRef } from 'react';

function WaveformVisualizer({ audioURL, audioBuffer, syncedLyrics, currentTime, onSeek }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    if (!audioURL && !audioBuffer) return;

    const drawWaveform = async () => {
      try {
        let buffer = audioBuffer;
        
        if (!buffer && audioURL) {
          const response = await fetch(audioURL);
          const arrayBuffer = await response.arrayBuffer();
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          buffer = await audioContext.decodeAudioData(arrayBuffer);
        }

        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const width = canvas.width;
        const height = canvas.height;

        const data = buffer.getChannelData(0);
        const step = Math.ceil(data.length / width);
        const amp = height / 2;

        // Clear canvas
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg-tertiary') || '#1a1a2e';
        ctx.fillRect(0, 0, width, height);

        // Draw waveform
        ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#00d4ff';
        ctx.lineWidth = 2;
        ctx.beginPath();

        for (let i = 0; i < width; i++) {
          let min = 1.0;
          let max = -1.0;

          for (let j = 0; j < step; j++) {
            const datum = data[(i * step) + j];
            if (datum < min) min = datum;
            if (datum > max) max = datum;
          }

          const yMin = (1 + min) * amp;
          const yMax = (1 + max) * amp;

          if (i === 0) {
            ctx.moveTo(i, yMin);
          } else {
            ctx.lineTo(i, yMin);
          }
          ctx.lineTo(i, yMax);
        }

        ctx.stroke();

        // Draw lyric markers
        if (syncedLyrics && syncedLyrics.length > 0) {
          const duration = buffer.duration;
          
          syncedLyrics.forEach(line => {
            const x = (line.startTime / duration) * width;
            
            // Draw marker line
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
            
            // Draw dot
            ctx.fillStyle = '#00d4ff';
            ctx.beginPath();
            ctx.arc(x, height / 2, 4, 0, 2 * Math.PI);
            ctx.fill();
          });
        }

        // Draw progress line
        if (currentTime && buffer.duration) {
          const progressX = (currentTime / buffer.duration) * width;
          ctx.strokeStyle = '#ff6b6b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(progressX, 0);
          ctx.lineTo(progressX, height);
          ctx.stroke();
        }

      } catch (error) {
        console.error('Error drawing waveform:', error);
      }
    };

    drawWaveform();
  }, [audioURL, audioBuffer, syncedLyrics, currentTime]);

  useEffect(() => {
    // Animate progress line
    const animate = () => {
      const canvas = canvasRef.current;
      if (!canvas || !audioBuffer || currentTime === undefined) return;

      const ctx = canvas.getContext('2d');
      const width = canvas.width;
      const height = canvas.height;
      const duration = audioBuffer.duration;
      const progressX = (currentTime / duration) * width;

      // Redraw only progress line area
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(progressX, 0);
      ctx.lineTo(progressX, height);
      ctx.stroke();

      animationRef.current = requestAnimationFrame(animate);
    };

    if (currentTime !== undefined) {
      animate();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [currentTime, audioBuffer]);

  const handleCanvasClick = (e) => {
    if (!onSeek || !audioBuffer) return;

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / canvas.width;
    const newTime = percentage * audioBuffer.duration;

    onSeek(newTime);
  };

  return (
    <div className="waveform-visualizer" ref={containerRef}>
      <canvas
        ref={canvasRef}
        width={1200}
        height={150}
        onClick={handleCanvasClick}
        className="waveform-canvas"
      />
      <div className="waveform-hint">
        <span>🎵 Click on waveform to seek</span>
        <span>● Markers show lyric positions</span>
      </div>
    </div>
  );
}

export default WaveformVisualizer;