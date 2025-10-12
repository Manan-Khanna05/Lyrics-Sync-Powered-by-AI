import { useState, useCallback } from 'react';
import { performAutoSync } from '../services/mlSync';
import { detectBeats } from '../services/beatDetection';
import { analyzeSpeech } from '../services/speechRecognition';

function useAutoSync() {
  const [isSyncing, setIsSyncing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  const startAutoSync = useCallback(async (
    audioBuffer,
    audioURL,
    lyricsArray,
    method = 'hybrid',
    accuracy = 'high'
  ) => {
    setIsSyncing(true);
    setProgress(0);
    setError(null);

    try {
      // Step 1: Detect beats
      setProgress(20);
      const beats = await detectBeats(audioBuffer, 0.8);

      // Step 2: Analyze speech
      setProgress(40);
      const speechData = await analyzeSpeech(audioURL, lyricsArray);

      // Step 3: Perform sync
      setProgress(60);
      const syncedLyrics = await performAutoSync(
        audioBuffer,
        lyricsArray,
        beats,
        speechData,
        method,
        accuracy
      );

      setProgress(100);
      setIsSyncing(false);

      return syncedLyrics;
    } catch (err) {
      setError(err.message);
      setIsSyncing(false);
      throw err;
    }
  }, []);

  return {
    startAutoSync,
    isSyncing,
    progress,
    error
  };
}

export default useAutoSync;