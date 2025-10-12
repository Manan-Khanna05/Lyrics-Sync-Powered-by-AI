// LRC file handling utilities

// Parse LRC file content
export function parseLRC(lrcContent) {
    const lines = lrcContent.split('\n');
    const syncedLyrics = [];
    let lineId = 0;
  
    const timePattern = /\[(\d{2}):(\d{2})\.?(\d{2,3})?\](.*)/;
  
    lines.forEach(line => {
      const trimmedLine = line.trim();
      if (!trimmedLine) return;
  
      const match = trimmedLine.match(timePattern);
  
      if (match) {
        const minutes = parseInt(match[1], 10);
        const seconds = parseInt(match[2], 10);
        const centiseconds = match[3] ? parseInt(match[3].padEnd(2, '0').slice(0, 2), 10) : 0;
        const text = match[4].trim();
  
        if (text) {
          const startTime = (minutes * 60) + seconds + (centiseconds / 100);
  
          syncedLyrics.push({
            text,
            startTime,
            endTime: null,
            id: lineId++,
            confidence: 1.0
          });
        }
      }
    });
  
    // Sort by start time
    syncedLyrics.sort((a, b) => a.startTime - b.startTime);
  
    // Calculate end times
    for (let i = 0; i < syncedLyrics.length - 1; i++) {
      syncedLyrics[i].endTime = syncedLyrics[i + 1].startTime;
    }
  
    // Set last lyric's end time
    if (syncedLyrics.length > 0) {
      syncedLyrics[syncedLyrics.length - 1].endTime = 
        syncedLyrics[syncedLyrics.length - 1].startTime + 5;
    }
  
    return syncedLyrics;
  }
  
  // Generate LRC file content
  export function generateLRC(syncedLyrics, metadata = {}) {
    let lrcContent = '';
  
    // Add metadata headers
    if (metadata.title) lrcContent += `[ti:${metadata.title}]\n`;
    if (metadata.artist) lrcContent += `[ar:${metadata.artist}]\n`;
    if (metadata.album) lrcContent += `[al:${metadata.album}]\n`;
    if (metadata.creator) lrcContent += `[by:${metadata.creator}]\n`;
    if (metadata.offset) lrcContent += `[offset:${metadata.offset}]\n`;
  
    lrcContent += '\n';
  
    // Add synced lyrics
    syncedLyrics.forEach(lyric => {
      const minutes = Math.floor(lyric.startTime / 60);
      const seconds = lyric.startTime % 60;
      const wholeSeconds = Math.floor(seconds);
      const centiseconds = Math.floor((seconds - wholeSeconds) * 100);
  
      const timestamp = `[${String(minutes).padStart(2, '0')}:${String(wholeSeconds).padStart(2, '0')}.${String(centiseconds).padStart(2, '0')}]`;
      lrcContent += `${timestamp}${lyric.text}\n`;
    });
  
    return lrcContent;
  }
  
  // Generate Enhanced LRC (with word-level timestamps)
  export function generateEnhancedLRC(syncedLyrics, metadata = {}) {
    let lrcContent = generateLRC(syncedLyrics, metadata);
    
    // Add word-level data as comments
    lrcContent += '\n// Word-level timestamps:\n';
    
    syncedLyrics.forEach((lyric, lineIndex) => {
      if (lyric.words && lyric.words.length > 0) {
        lrcContent += `// Line ${lineIndex + 1}: `;
        lyric.words.forEach(word => {
          const wordTime = `<${word.startTime.toFixed(2)}>${word.word}`;
          lrcContent += wordTime + ' ';
        });
        lrcContent += '\n';
      }
    });
    
    return lrcContent;
  }
  
  // Validate LRC format
  export function validateLRC(lrcContent) {
    const lines = lrcContent.split('\n');
    const timePattern = /\[(\d{2}):(\d{2})\.?(\d{2,3})?\]/;
  
    let hasValidTimestamp = false;
  
    for (const line of lines) {
      if (timePattern.test(line)) {
        hasValidTimestamp = true;
        break;
      }
    }
  
    return hasValidTimestamp;
  }
  
  // Convert timestamps to different format
  export function convertTimestampFormat(syncedLyrics, format = 'lrc') {
    switch (format) {
      case 'lrc':
        return generateLRC(syncedLyrics);
      
      case 'srt':
        return generateSRT(syncedLyrics);
      
      case 'ass':
        return generateASS(syncedLyrics);
      
      case 'json':
        return JSON.stringify(syncedLyrics, null, 2);
      
      default:
        return generateLRC(syncedLyrics);
    }
  }
  
  // Generate SRT subtitle format
  function generateSRT(syncedLyrics) {
    let srtContent = '';
  
    syncedLyrics.forEach((lyric, index) => {
      srtContent += `${index + 1}\n`;
      srtContent += `${formatSRTTime(lyric.startTime)} --> ${formatSRTTime(lyric.endTime)}\n`;
      srtContent += `${lyric.text}\n\n`;
    });
  
    return srtContent;
  }
  
  // Generate ASS subtitle format
  function generateASS(syncedLyrics) {
    let assContent = `[Script Info]\nTitle: AI Synced Lyrics\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,20,&H00FFFFFF,&H000000FF,&H00000000,&H00000000,0,0,0,0,100,100,0,0,1,2,2,2,10,10,10,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n`;
  
    syncedLyrics.forEach(lyric => {
      assContent += `Dialogue: 0,${formatASSTime(lyric.startTime)},${formatASSTime(lyric.endTime)},Default,,0,0,0,,${lyric.text}\n`;
    });
  
    return assContent;
  }
  
  function formatSRTTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const millis = Math.floor((seconds % 1) * 1000);
  
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(millis).padStart(3, '0')}`;
  }
  
  function formatASSTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const centisecs = Math.floor((seconds % 1) * 100);
  
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centisecs).padStart(2, '0')}`;
  }