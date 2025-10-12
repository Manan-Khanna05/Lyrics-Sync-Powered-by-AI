import React, { useState, useRef, useEffect, useCallback } from 'react';
import WaveformVisualizer from './WaveformVisualizer';
import SyncControls from './SyncControls';
import { generateLRC } from '../utlis/IrcHandler';

function AIPlayer({ audioURL, syncedLyrics, settings, onSettingsChange, onEdit }) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(1.0);
  const [currentLineIndex, setCurrentLineIndex] = useState(-1);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [isFrozen, setIsFrozen] = useState(false);
  const [nextLineIndex, setNextLineIndex] = useState(-1);
  const [fadeState, setFadeState] = useState('normal'); // normal, fading-out, fading-in
  const [particleEffects, setParticleEffects] = useState(false);
  const [neonMode, setNeonMode] = useState(false);
  const [beatVisualizer, setBeatVisualizer] = useState(false);
  const [lyricsSpeed, setLyricsSpeed] = useState(1.0);
  const [wordProgress, setWordProgress] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [accuracy] = useState(100);
  const [showStats, setShowStats] = useState(false);
  const [achievements, setAchievements] = useState([]);
  const [showAchievement, setShowAchievement] = useState(null);
  const [audioReady, setAudioReady] = useState(false);
  
  const audioRef = useRef(null);
  const lastValidTimeRef = useRef(0);
  const stuckCountRef = useRef(0);
  const lyricsContainerRef = useRef(null);
  const freezeTimeoutRef = useRef(null);

  useEffect(() => {
    if (audioURL && audioRef.current) {
      audioRef.current.src = audioURL;
      audioRef.current.playbackRate = settings.playbackSpeed || 1.0;
      audioRef.current.volume = volume;
      setAudioReady(false); // Reset audio ready state when URL changes
      
      // Enhanced audio synchronization
      audioRef.current.addEventListener('loadedmetadata', () => {
        if (audioRef.current) {
          // Set precise timing for better sync
          audioRef.current.currentTime = 0;
          setCurrentTime(0);
          setCurrentLineIndex(-1);
          setIsFrozen(false);
          setFadeState('normal');
        }
      });
      
      // Handle audio can play event (only once)
      let canPlayTriggered = false;
      audioRef.current.addEventListener('canplay', () => {
        if (!canPlayTriggered) {
          console.log('Audio can play - ready for playback');
          canPlayTriggered = true;
          if (audioRef.current) {
            audioRef.current.currentTime = 0;
          }
        }
      });
      
      // Clean up previous event listeners to prevent conflicts
      const timeUpdateHandler = () => {
        if (audioRef.current && syncedLyrics.length > 0) {
          const currentTime = audioRef.current.currentTime;
          
          // Validate currentTime is finite
          if (!isFinite(currentTime) || isNaN(currentTime)) {
            console.warn('Invalid currentTime detected, resetting to 0');
            audioRef.current.currentTime = 0;
            setCurrentTime(0);
            stuckCountRef.current = 0;
            return;
          }
          
          // Detect if audio is stuck (same time for multiple updates)
          if (Math.abs(currentTime - lastValidTimeRef.current) < 0.01) {
            stuckCountRef.current += 1;
            
            // If stuck for more than 5 consecutive updates, reset
            if (stuckCountRef.current > 5) {
              console.warn('Audio appears to be stuck, attempting reset');
              audioRef.current.currentTime = lastValidTimeRef.current + 0.1;
              stuckCountRef.current = 0;
            }
          } else {
            stuckCountRef.current = 0;
            lastValidTimeRef.current = currentTime;
          }
          
          setCurrentTime(currentTime);
        }
      };
      
      audioRef.current.addEventListener('timeupdate', timeUpdateHandler);
      
      // Store cleanup function
      audioRef.current._cleanupTimeUpdate = () => {
        audioRef.current?.removeEventListener('timeupdate', timeUpdateHandler);
      };
    }
  }, [audioURL, settings.playbackSpeed, volume, syncedLyrics]);

  useEffect(() => {
    // Improved line detection with better progression logic
    if (!syncedLyrics || syncedLyrics.length === 0) {
      setCurrentLineIndex(-1);
      setNextLineIndex(-1);
      return;
    }

    let lineIndex = -1;
    let isFrozenState = false;
    
    // Find the current line with improved logic
    for (let i = 0; i < syncedLyrics.length; i++) {
      const line = syncedLyrics[i];
      const nextLine = syncedLyrics[i + 1];
      
      // Validate line timing data
      if (!isFinite(line.startTime) || !isFinite(line.endTime)) {
        console.warn(`Invalid timing data for line ${i}:`, line);
        continue;
      }
      
      const freezeEndTime = line.freezeEndTime || line.endTime;
      
      // Check if we're in the freeze period (after line ends but before freeze ends)
      if (currentTime >= line.endTime && currentTime < freezeEndTime) {
        lineIndex = i;
        isFrozenState = true;
        break;
      }
      
      // Check if we're in the normal line period
      if (currentTime >= line.startTime && currentTime < line.endTime) {
        lineIndex = i;
        isFrozenState = false;
        break;
      }
      
      // Check if we're between lines (transition period) - show next line preview
      if (nextLine && currentTime >= line.endTime && currentTime < nextLine.startTime) {
        lineIndex = i + 1; // Show next line during transition
        isFrozenState = false;
        break;
      }
    }

    // Update freeze state
    setIsFrozen(isFrozenState);
    
    // Handle freeze timeout only when entering freeze state
    if (isFrozenState && lineIndex >= 0) {
      const currentLine = syncedLyrics[lineIndex];
      const freezeEndTime = currentLine.freezeEndTime || currentLine.endTime;
      
      // Clear any existing timeout
      if (freezeTimeoutRef.current) {
        clearTimeout(freezeTimeoutRef.current);
      }
      
      // Set freeze timeout
      const remainingFreezeTime = Math.max(0, (freezeEndTime - currentTime) * 1000);
      if (remainingFreezeTime > 0) {
        freezeTimeoutRef.current = setTimeout(() => {
          setIsFrozen(false);
          setFadeState('fading-out');
          
          // Start fade-in for next line after fade-out
          setTimeout(() => {
            setFadeState('fading-in');
            setTimeout(() => setFadeState('normal'), 300);
          }, 300);
        }, remainingFreezeTime);
      }
    } else {
      // Clear timeout when not frozen
      if (freezeTimeoutRef.current) {
        clearTimeout(freezeTimeoutRef.current);
        freezeTimeoutRef.current = null;
      }
      setFadeState('normal');
    }

    // Debug logging for line progression
    if (lineIndex !== currentLineIndex) {
      console.log(`Line changed from ${currentLineIndex} to ${lineIndex} at time ${currentTime.toFixed(2)}s`);
    }
    
    setCurrentLineIndex(lineIndex);
    setNextLineIndex(lineIndex < syncedLyrics.length - 1 ? lineIndex + 1 : -1);

    // Handle word-level synchronization if available
    if (lineIndex >= 0 && syncedLyrics[lineIndex] && syncedLyrics[lineIndex].words) {
      const words = syncedLyrics[lineIndex].words;
      if (Array.isArray(words) && words.length > 0) {
        const wordIndex = words.findIndex((word, idx) => {
          if (!word || !isFinite(word.startTime)) return false;
          const nextWord = words[idx + 1];
          return currentTime >= word.startTime && (!nextWord || !isFinite(nextWord.startTime) || currentTime < nextWord.startTime);
        });
        
        setCurrentWordIndex(wordIndex);
        
        // Optimized word progress calculation
        if (wordIndex >= 0 && words[wordIndex]) {
          const currentWord = words[wordIndex];
          const nextWord = words[wordIndex + 1];
          
          if (isFinite(currentWord.startTime)) {
            const wordDuration = (nextWord && isFinite(nextWord.startTime)) ? 
              nextWord.startTime - currentWord.startTime : 0.5;
            const wordProgress = nextWord && isFinite(nextWord.startTime) ? 
              Math.min(1, Math.max(0, (currentTime - currentWord.startTime) / wordDuration)) : 1;
            
            setWordProgress(wordProgress);
            
            // Character-level precision for ultra-smooth animation
            if (currentWord.word) {
              const charCount = currentWord.word.length;
              const charIndex = Math.floor(wordProgress * charCount);
              setCurrentCharIndex(charIndex);
            }
          }
        }
      }
    } else {
      // Reset word-level states when no words available
      setCurrentWordIndex(-1);
      setWordProgress(0);
      setCurrentCharIndex(0);
    }
  }, [currentTime, syncedLyrics, isFrozen]);

  useEffect(() => {
    if (settings.autoScroll && lyricsContainerRef.current && currentLineIndex >= 0) {
      const container = lyricsContainerRef.current;
      const activeElement = container.querySelector('.lyric-line.active');
      
      if (activeElement) {
        const containerHeight = container.clientHeight;
        const elementTop = activeElement.offsetTop;
        const elementHeight = activeElement.offsetHeight;
        const scrollPosition = elementTop - (containerHeight / 2) + (elementHeight / 2);
        
        container.scrollTo({
          top: scrollPosition,
          behavior: 'smooth'
        });
      }
    }
  }, [currentLineIndex, settings.autoScroll]);

  // Removed handleTimeUpdate as it's now handled in the useEffect

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const togglePlayPause = async () => {
    if (!audioRef.current) return;
    
    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
        console.log('Audio paused');
      } else {
        // Reset states when starting playback
        setCurrentLineIndex(-1);
        setIsFrozen(false);
        setFadeState('normal');
        setCurrentWordIndex(-1);
        setWordProgress(0);
        setCurrentCharIndex(0);
        
        // Clear any existing timeouts
        if (freezeTimeoutRef.current) {
          clearTimeout(freezeTimeoutRef.current);
          freezeTimeoutRef.current = null;
        }
        
        // Ensure audio is at the beginning
        audioRef.current.currentTime = 0;
        setCurrentTime(0);
        lastValidTimeRef.current = 0;
        stuckCountRef.current = 0;
        
        console.log('Attempting to play audio...');
        
        try {
          await audioRef.current.play();
          setIsPlaying(true);
          console.log('Audio started playing successfully');
        } catch (playError) {
          console.error('Play failed, trying alternative method:', playError);
          
          // Alternative: try to load and play
          try {
            audioRef.current.load();
            await new Promise(resolve => setTimeout(resolve, 100));
            await audioRef.current.play();
            setIsPlaying(true);
            console.log('Audio started playing after reload');
          } catch (retryError) {
            console.error('Retry play failed:', retryError);
            setIsPlaying(false);
          }
        }
      }
    } catch (error) {
      console.error('Audio playback error:', error);
      setIsPlaying(false);
    }
  };

  const handleSeek = (time) => {
    if (audioRef.current && isFinite(time) && time >= 0) {
      try {
        // Validate time is within audio duration
        const maxTime = audioRef.current.duration || 0;
        const safeTime = Math.max(0, Math.min(time, maxTime));
        
        if (isFinite(safeTime)) {
          audioRef.current.currentTime = safeTime;
          setCurrentTime(safeTime);
        }
      } catch (error) {
        console.warn('Failed to seek to time:', time, error);
        // Reset to safe position
        audioRef.current.currentTime = 0;
        setCurrentTime(0);
      }
    }
  };

  const handleLineClick = (line) => {
    if (line && isFinite(line.startTime)) {
      handleSeek(line.startTime);
    } else {
      console.warn('Invalid line or startTime:', line);
    }
  };

  const handleExportLRC = () => {
    const lrcContent = generateLRC(syncedLyrics, {
      title: 'AI Synced Lyrics',
      artist: 'Unknown',
      album: 'Unknown',
      creator: 'AI Lyrics Sync Studio'
    });

    const blob = new Blob([lrcContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'lyrics-ai-synced.lrc';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Cleanup on unmount
  useEffect(() => {
    const audioElement = audioRef.current;
    
    return () => {
      // Clear freeze timeout
      if (freezeTimeoutRef.current) {
        clearTimeout(freezeTimeoutRef.current);
      }
      
      // Clean up audio event listeners
      if (audioElement && audioElement._cleanupTimeUpdate) {
        audioElement._cleanupTimeUpdate();
      }
      
      // Pause audio if playing
      if (audioElement && !audioElement.paused) {
        audioElement.pause();
      }
    };
  }, []);

  // Achievement system helper function
  const showAchievementNotification = (title, description) => {
    setShowAchievement({ title, description });
    setTimeout(() => setShowAchievement(null), 3000);
  };

  const checkAchievements = useCallback(() => {
    const newAchievements = [];
    
    // First Line Achievement
    if (currentLineIndex === 0 && !achievements.includes('first-line')) {
      newAchievements.push('first-line');
      showAchievementNotification('🎵 First Line!', 'You sang your first line!');
    }
    
    // Streak Achievements
    if (streak === 5 && !achievements.includes('streak-5')) {
      newAchievements.push('streak-5');
      showAchievementNotification('🔥 Hot Streak!', '5 lines in a row!');
    }
    
    if (streak === 10 && !achievements.includes('streak-10')) {
      newAchievements.push('streak-10');
      showAchievementNotification('⚡ On Fire!', '10 lines in a row!');
    }
    
    if (maxStreak >= 20 && !achievements.includes('streak-20')) {
      newAchievements.push('streak-20');
      showAchievementNotification('🏆 Legendary!', '20+ line streak!');
    }
    
    // Score Achievements
    if (score >= 1000 && !achievements.includes('score-1k')) {
      newAchievements.push('score-1k');
      showAchievementNotification('💯 Score Master!', '1000+ points!');
    }
    
    if (score >= 5000 && !achievements.includes('score-5k')) {
      newAchievements.push('score-5k');
      showAchievementNotification('🎯 Score Legend!', '5000+ points!');
    }
    
    // Visual Effects Achievements
    if (neonMode && !achievements.includes('neon-master')) {
      newAchievements.push('neon-master');
      showAchievementNotification('💫 Neon Master!', 'You activated neon mode!');
    }
    
    if (particleEffects && !achievements.includes('particle-master')) {
      newAchievements.push('particle-master');
      showAchievementNotification('✨ Particle Master!', 'You activated particles!');
    }
    
    setAchievements(prev => [...prev, ...newAchievements]);
  }, [currentLineIndex, streak, maxStreak, achievements, particleEffects, neonMode, score]);

  // Gamification and Achievement System
  useEffect(() => {
    if (currentLineIndex >= 0) {
      // Update score based on timing accuracy
      const currentLine = syncedLyrics[currentLineIndex];
      if (currentLine) {
        const timingAccuracy = currentLine.confidence || 0.95;
        const points = Math.floor(timingAccuracy * 100);
        setScore(prev => prev + points);
        
        // Update streak
        if (timingAccuracy > 0.9) {
          setStreak(prev => {
            const newStreak = prev + 1;
            setMaxStreak(prevMax => Math.max(prevMax, newStreak));
            return newStreak;
          });
        } else {
          setStreak(0);
        }
        
        // Check for achievements
        checkAchievements();
      }
    }
  }, [currentLineIndex, syncedLyrics, checkAchievements]);


  const getAchievementIcon = (achievement) => {
    const icons = {
      'first-line': '🎵',
      'streak-5': '🔥',
      'streak-10': '⚡',
      'streak-20': '🏆',
      'score-1k': '💯',
      'score-5k': '🎯',
      'neon-master': '💫',
      'particle-master': '✨'
    };
    return icons[achievement] || '🏅';
  };

  // Calculate sync quality for real-time adjustments
  const calculateSyncQuality = (currentTime, line) => {
    const startTime = line.startTime;
    const endTime = line.endTime;
    const lineDuration = endTime - startTime;
    
    // Calculate how well we're synced to this line
    let syncScore = 1.0;
    
    if (currentTime < startTime) {
      // Before line starts - check how close we are
      const distance = startTime - currentTime;
      syncScore = Math.max(0, 1 - (distance / 0.5)); // 500ms tolerance
    } else if (currentTime > endTime) {
      // After line ends - check how close we are
      const distance = currentTime - endTime;
      syncScore = Math.max(0, 1 - (distance / 0.5)); // 500ms tolerance
    } else {
      // Within line - perfect sync
      const progress = (currentTime - startTime) / lineDuration;
      syncScore = 1.0 - Math.abs(progress - 0.5) * 0.2; // Slight penalty for being at edges
    }
    
    return Math.max(0, Math.min(1, syncScore));
  };

  const renderLyricLine = (line, index) => {
    const isActive = index === currentLineIndex;
    const isPast = index < currentLineIndex;
    const isFuture = index > currentLineIndex;
    const isNext = index === nextLineIndex;
    const isFrozenLine = isActive && isFrozen;

    // Fade state classes
    const fadeClass = isActive ? `fade-${fadeState}` : '';
    const freezeClass = isFrozenLine ? 'frozen' : '';
    const nextPreviewClass = isNext && fadeState === 'fading-in' ? 'next-preview' : '';

    if (settings.highlightMode === 'word' && line.words) {
      return (
        <div
          key={index}
          className={`lyric-line word-mode ${isActive ? 'active' : ''} ${isPast ? 'past' : ''} ${isFuture ? 'future' : ''} ${fadeClass} ${freezeClass} ${nextPreviewClass} ${neonMode ? 'neon-mode' : ''} ${particleEffects ? 'particle-mode' : ''}`}
          onClick={() => handleLineClick(line)}
          style={{
            '--word-progress': wordProgress,
            '--char-index': currentCharIndex,
            '--lyrics-speed': lyricsSpeed
          }}
        >
          {line.words.map((word, wordIdx) => {
            const isCurrentWord = isActive && wordIdx === currentWordIndex;
            const isPastWord = isActive && wordIdx < currentWordIndex;
            const wordProgressValue = isCurrentWord ? wordProgress : (isPastWord ? 1 : 0);
            
            return (
              <span
                key={wordIdx}
                className={`word ${isCurrentWord ? 'active-word' : ''} ${isPastWord ? 'past-word' : ''} ${beatVisualizer && isCurrentWord ? 'beat-pulse' : ''}`}
                style={{
                  '--word-progress': wordProgressValue,
                  '--word-delay': wordIdx * 0.1
                }}
              >
                {word.word.split('').map((char, charIdx) => (
                  <span
                    key={charIdx}
                    className={`char ${isCurrentWord && charIdx <= currentCharIndex ? 'active-char' : ''} ${isCurrentWord && charIdx < currentCharIndex ? 'past-char' : ''}`}
                    style={{
                      '--char-delay': charIdx * 0.05,
                      '--char-progress': isCurrentWord ? Math.max(0, Math.min(1, (wordProgress * word.word.length - charIdx))) : 0
                    }}
                  >
                    {char}
                  </span>
                ))}{' '}
              </span>
            );
          })}
          {isFrozenLine && <div className="freeze-indicator">⏸️ FREEZE</div>}
          {particleEffects && isActive && <div className="particle-container"></div>}
          {neonMode && isActive && <div className="neon-glow"></div>}
        </div>
      );
    }

    if (settings.highlightMode === 'character' && isActive) {
      const progress = line.endTime ? ((currentTime - line.startTime) / (line.endTime - line.startTime)) : 0;
      const charIndex = Math.floor(line.text.length * progress);

      return (
        <div
          key={index}
          className={`lyric-line char-mode ${isActive ? 'active' : ''} ${isPast ? 'past' : ''} ${fadeClass} ${freezeClass} ${nextPreviewClass}`}
          onClick={() => handleLineClick(line)}
        >
          {line.text.split('').map((char, charIdx) => (
            <span
              key={charIdx}
              className={charIdx < charIndex ? 'active-char' : ''}
            >
              {char}
            </span>
          ))}
          {isFrozenLine && <div className="freeze-indicator">⏸️ FREEZE</div>}
        </div>
      );
    }

    // Default line mode with enhanced effects
    return (
      <div
        key={index}
        className={`lyric-line ${isActive ? 'active' : ''} ${isPast ? 'past' : ''} ${isFuture ? 'future' : ''} ${fadeClass} ${freezeClass} ${nextPreviewClass}`}
        onClick={() => handleLineClick(line)}
      >
        <span className="line-text">{line.text}</span>
        {isActive && settings.karaoke && !isFrozenLine && (
          <div
            className="karaoke-fill"
            style={{
              width: line.endTime
                ? `${((currentTime - line.startTime) / (line.endTime - line.startTime)) * 100}%`
                : '100%'
            }}
          />
        )}
        {isFrozenLine && <div className="freeze-indicator">⏸️ FREEZE</div>}
        {isNext && fadeState === 'fading-in' && (
          <div className="next-preview-overlay">
            <span className="next-text">{line.text}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="ai-player-container">
      <audio
        ref={audioRef}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => {
          console.log('Audio play event triggered - audio is now playing');
          setIsPlaying(true);
        }}
        onPause={() => {
          console.log('Audio pause event triggered');
          setIsPlaying(false);
        }}
        onEnded={() => {
          console.log('Audio ended');
          setIsPlaying(false);
          setCurrentLineIndex(-1);
          setCurrentWordIndex(-1);
          setCurrentTime(0);
          setIsFrozen(false);
          setFadeState('normal');
          
          // Clear any timeouts
          if (freezeTimeoutRef.current) {
            clearTimeout(freezeTimeoutRef.current);
            freezeTimeoutRef.current = null;
          }
        }}
        onError={(e) => {
          console.error('Audio error:', e);
          setIsPlaying(false);
        }}
        onCanPlay={() => {
          if (!audioReady) {
            console.log('Audio can play - ready for playback');
            setAudioReady(true);
          }
        }}
        preload="auto"
        controls={false}
        crossOrigin="anonymous"
      />

      {/* Player Header */}
      <div className="player-header">
        <div className="header-info">
          <h2>🎵 AI Synced Player</h2>
          <p>Enjoy perfectly synchronized lyrics</p>
        </div>
        <div className="header-actions">
          <button 
            onClick={() => setShowStats(!showStats)} 
            className="btn-secondary"
            title="Show Stats"
          >
            📊 Stats
          </button>
          <button 
            onClick={() => {
              if (audioRef.current) {
                audioRef.current.load();
                console.log('Audio reloaded');
              }
            }} 
            className="btn-secondary"
            title="Reload Audio"
          >
            🔄 Reload
          </button>
          <button 
            onClick={() => {
              // Reset all states
              setCurrentLineIndex(-1);
              setIsFrozen(false);
              setFadeState('normal');
              setCurrentTime(0);
              if (audioRef.current) {
                audioRef.current.currentTime = 0;
              }
              console.log('States reset');
            }} 
            className="btn-secondary"
            title="Reset Lyrics"
          >
            🔄 Reset
          </button>
          <button 
            onClick={() => {
              // Perfect sync - force re-sync with current time
              if (audioRef.current && syncedLyrics.length > 0) {
                const currentTime = audioRef.current.currentTime;
                console.log('Perfect sync triggered at:', currentTime);
                
                // Find the correct line for current time
                for (let i = 0; i < syncedLyrics.length; i++) {
                  const line = syncedLyrics[i];
                  if (currentTime >= line.startTime && currentTime < line.endTime) {
                    setCurrentLineIndex(i);
                    setIsFrozen(false);
                    setFadeState('normal');
                    break;
                  }
                }
              }
            }} 
            className="btn-primary"
            title="Perfect Sync"
          >
            🎯 Perfect Sync
          </button>
          <button 
            onClick={async () => {
              // Force play audio
              if (audioRef.current) {
                console.log('Force playing audio...');
                try {
                  audioRef.current.currentTime = 0;
                  await audioRef.current.play();
                  setIsPlaying(true);
                  console.log('Audio force play successful');
                } catch (error) {
                  console.error('Force play failed:', error);
                }
              }
            }} 
            className="btn-primary"
            title="Force Play"
          >
            ▶️ Force Play
          </button>
          <button onClick={onEdit} className="btn-secondary">
            ✏️ Re-Sync
          </button>
          <button onClick={handleExportLRC} className="btn-primary">
            💾 Export LRC
          </button>
        </div>
      </div>

      {/* Gamification Stats Panel */}
      {showStats && (
        <div className="stats-panel">
          <div className="stats-header">
            <h3>🎮 Performance Stats</h3>
            <button onClick={() => setShowStats(false)} className="close-btn">×</button>
          </div>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">🏆</div>
              <div className="stat-content">
                <div className="stat-value">{score.toLocaleString()}</div>
                <div className="stat-label">Total Score</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🔥</div>
              <div className="stat-content">
                <div className="stat-value">{streak}</div>
                <div className="stat-label">Current Streak</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">⚡</div>
              <div className="stat-content">
                <div className="stat-value">{maxStreak}</div>
                <div className="stat-label">Best Streak</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon">🎯</div>
              <div className="stat-content">
                <div className="stat-value">{accuracy.toFixed(1)}%</div>
                <div className="stat-label">Accuracy</div>
              </div>
            </div>
          </div>
          <div className="achievements-section">
            <h4>🏅 Achievements ({achievements.length})</h4>
            <div className="achievements-grid">
              {achievements.map((achievement, index) => (
                <div key={index} className="achievement-badge">
                  {getAchievementIcon(achievement)}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Achievement Notification */}
      {showAchievement && (
        <div className="achievement-notification">
          <div className="achievement-content">
            <div className="achievement-icon">🏆</div>
            <div className="achievement-text">
              <div className="achievement-title">{showAchievement.title}</div>
              <div className="achievement-desc">{showAchievement.description}</div>
            </div>
          </div>
        </div>
      )}

      {/* Waveform Visualizer */}
      <WaveformVisualizer
        audioURL={audioURL}
        syncedLyrics={syncedLyrics}
        currentTime={currentTime}
        onSeek={handleSeek}
      />

      {/* Main Content Area */}
      <div className="player-main">
        {/* Lyrics Display */}
        <div className="lyrics-section">
          <div className="lyrics-display" ref={lyricsContainerRef}>
            {syncedLyrics.length === 0 ? (
              <div className="no-lyrics">
                <p>No lyrics available</p>
              </div>
            ) : (
              <div className="lyrics-list">
                {syncedLyrics.map((line, index) => renderLyricLine(line, index))}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="info-sidebar">
          <div className="current-line-info">
            <h4>Current Line:</h4>
            {currentLineIndex >= 0 ? (
              <div className="current-display">
                <p className="current-text">{syncedLyrics[currentLineIndex].text}</p>
                <div className="line-stats">
                  <span>Confidence: {syncedLyrics[currentLineIndex].confidence?.toFixed(0)}%</span>
                  <span>Line {currentLineIndex + 1} of {syncedLyrics.length}</span>
                </div>
              </div>
            ) : (
              <p className="waiting">Waiting for lyrics...</p>
            )}
          </div>

          <div className="next-line-preview">
            <h4>Next Line:</h4>
            {nextLineIndex >= 0 ? (
              <div className="next-line-container">
                <p className={`next-line-text ${fadeState === 'fading-in' ? 'fade-in' : ''}`}>
                  {syncedLyrics[nextLineIndex]?.text}
                </p>
                {fadeState === 'fading-in' && (
                  <div className="next-line-glow">✨ Coming Up</div>
                )}
              </div>
            ) : (
              <p className="end-message">End of lyrics</p>
            )}
          </div>

          <div className="sync-quality">
            <h4>Sync Quality:</h4>
            <div className="quality-meter">
              <div 
                className="quality-fill" 
                style={{ 
                  width: `${syncedLyrics.reduce((acc, l) => acc + (l.confidence || 85), 0) / syncedLyrics.length}%` 
                }}
              ></div>
            </div>
            <span className="quality-label">
              {(syncedLyrics.reduce((acc, l) => acc + (l.confidence || 85), 0) / syncedLyrics.length).toFixed(1)}% Accurate
            </span>
            
            {/* Real-time sync indicator */}
            {currentLineIndex >= 0 && (
              <div className="realtime-sync">
                <div className="sync-indicator">
                  <span className="sync-dot"></span>
                  <span>Real-time Sync: {calculateSyncQuality(currentTime, syncedLyrics[currentLineIndex]).toFixed(1)}%</span>
                </div>
              </div>
            )}
            
            {/* Audio Debug Info */}
            <div className="audio-debug">
              <h4>Audio Status:</h4>
              <div className="debug-info">
                <span>Ready State: {audioRef.current?.readyState || 'N/A'}</span>
                <span>Duration: {duration.toFixed(2)}s</span>
                <span>Current: {currentTime.toFixed(2)}s</span>
                <span>Playing: {isPlaying ? 'Yes' : 'No'}</span>
                <span>Volume: {(volume * 100).toFixed(0)}%</span>
              </div>
            </div>
            
            {/* Perfect Sync Indicator */}
            <div className="perfect-sync-indicator">
              <h4>🎯 Perfect Sync Status:</h4>
              <div className="sync-status">
                <div className={`sync-status-item ${currentLineIndex >= 0 ? 'active' : 'inactive'}`}>
                  <span className="status-icon">🎵</span>
                  <span>Line Detection: {currentLineIndex >= 0 ? 'Perfect' : 'Waiting'}</span>
                </div>
                <div className={`sync-status-item ${!isFrozen ? 'active' : 'inactive'}`}>
                  <span className="status-icon">⚡</span>
                  <span>Flow Status: {isFrozen ? 'Frozen' : 'Smooth'}</span>
                </div>
                <div className={`sync-status-item ${isPlaying ? 'active' : 'inactive'}`}>
                  <span className="status-icon">▶️</span>
                  <span>Playback: {isPlaying ? 'Active' : 'Paused'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Playback Controls */}
      <SyncControls
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        volume={volume}
        playbackSpeed={settings.playbackSpeed || 1.0}
        onPlayPause={togglePlayPause}
        onSeek={handleSeek}
        onVolumeChange={setVolume}
        onSpeedChange={(speed) => onSettingsChange({ playbackSpeed: speed })}
      />

      {/* Modern Settings Panel */}
      <div className="modern-settings-panel">
        <div className="settings-header">
          <h3>🎛️ Modern Controls</h3>
          <div className="settings-tabs">
            <button className="tab active">Visual</button>
            <button className="tab">Audio</button>
            <button className="tab">Effects</button>
          </div>
        </div>

        <div className="settings-content">
          {/* Visual Settings */}
          <div className="settings-section">
            <h4>🎨 Visual Effects</h4>
            <div className="modern-controls-grid">
              <div className="control-item">
                <label className="modern-switch">
                  <input
                    type="checkbox"
                    checked={neonMode}
                    onChange={(e) => setNeonMode(e.target.checked)}
                  />
                  <span className="slider"></span>
                  <span className="label">Neon Mode</span>
                </label>
              </div>
              
              <div className="control-item">
                <label className="modern-switch">
                  <input
                    type="checkbox"
                    checked={particleEffects}
                    onChange={(e) => setParticleEffects(e.target.checked)}
                  />
                  <span className="slider"></span>
                  <span className="label">Particle Effects</span>
                </label>
              </div>

              <div className="control-item">
                <label className="modern-switch">
                  <input
                    type="checkbox"
                    checked={beatVisualizer}
                    onChange={(e) => setBeatVisualizer(e.target.checked)}
                  />
                  <span className="slider"></span>
                  <span className="label">Beat Visualizer</span>
                </label>
              </div>

              <div className="control-item">
                <label className="modern-switch">
                  <input
                    type="checkbox"
                    checked={settings.autoScroll}
                    onChange={(e) => onSettingsChange({ autoScroll: e.target.checked })}
                  />
                  <span className="slider"></span>
                  <span className="label">Auto-scroll</span>
                </label>
              </div>
            </div>
          </div>

          {/* Performance Settings */}
          <div className="settings-section">
            <h4>⚡ Performance</h4>
            <div className="slider-control">
              <label>Lyrics Speed: {lyricsSpeed}x</label>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={lyricsSpeed}
                onChange={(e) => setLyricsSpeed(parseFloat(e.target.value))}
                className="modern-slider"
              />
            </div>
            
            <div className="highlight-mode-selector">
              <label>Highlight Mode:</label>
              <div className="mode-buttons">
                <button 
                  className={settings.highlightMode === 'line' ? 'active' : ''}
                  onClick={() => onSettingsChange({ highlightMode: 'line' })}
                >
                  📝 Line
                </button>
                <button 
                  className={settings.highlightMode === 'word' ? 'active' : ''}
                  onClick={() => onSettingsChange({ highlightMode: 'word' })}
                >
                  🔤 Word
                </button>
                <button 
                  className={settings.highlightMode === 'character' ? 'active' : ''}
                  onClick={() => onSettingsChange({ highlightMode: 'character' })}
                >
                  ✨ Character
                </button>
              </div>
            </div>
          </div>

          {/* Visualizer Settings */}
          <div className="settings-section">
            <h4>🎵 Visualizer</h4>
            <div className="visualizer-options">
              <select
                value={settings.visualizer}
                onChange={(e) => onSettingsChange({ visualizer: e.target.value })}
                className="modern-select"
              >
                <option value="waveform">🌊 Waveform</option>
                <option value="spectrum">📊 Spectrum</option>
                <option value="particles">✨ Particles</option>
                <option value="neon">💫 Neon Bars</option>
              </select>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AIPlayer;