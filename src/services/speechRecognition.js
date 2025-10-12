// AI Speech Recognition Service
export async function analyzeSpeech(audioURL, lyricsArray) {
    try {
      // Simulated AI speech recognition
      // In production, this would connect to Google Speech-to-Text, AWS Transcribe, etc.
      
      const audioElement = new Audio(audioURL);
      await new Promise(resolve => {
        audioElement.addEventListener('loadedmetadata', resolve);
      });
  
      const duration = audioElement.duration;
      const avgLineLength = 3; // Average seconds per line
      
      const speechData = lyricsArray.map((lyric, index) => {
        // Simulate speech detection with intelligent distribution
        const startTime = (duration / lyricsArray.length) * index;
        const endTime = startTime + avgLineLength;
        
        return {
          text: lyric,
          startTime,
          endTime,
          confidence: 0.85 + Math.random() * 0.15, // 85-100% confidence
          detected: true
        };
      });
  
      return speechData;
    } catch (error) {
      console.error('Speech recognition error:', error);
      throw error;
    }
  }
  
  // Web Speech API fallback (works in Chrome)
  export function useLiveSpeechRecognition(onResult) {
    if (!('webkitSpeechRecognition' in window)) {
      console.warn('Speech recognition not supported');
      return null;
    }
  
    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
  
    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      const transcript = results
        .map(result => result[0].transcript)
        .join(' ');
      
      onResult(transcript);
    };
  
    return recognition;
  }
  
  // Match spoken words with lyrics
  export function matchSpeechToLyrics(spokenText, lyrics) {
    const words = spokenText.toLowerCase().split(/\s+/);
    const matches = [];
  
    lyrics.forEach((line, index) => {
      const lineWords = line.toLowerCase().split(/\s+/);
      let matchScore = 0;
  
      lineWords.forEach(word => {
        if (words.includes(word)) {
          matchScore++;
        }
      });
  
      const confidence = matchScore / lineWords.length;
      
      if (confidence > 0.6) {
        matches.push({
          lineIndex: index,
          line: line,
          confidence
        });
      }
    });
  
    return matches;
  } 