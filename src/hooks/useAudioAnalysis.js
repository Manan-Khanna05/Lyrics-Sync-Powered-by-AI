import { useState, useEffect } from 'react';
import { analyzeAudioFeatures } from '../services/audioAnalysis';

function useAudioAnalysis(audioBuffer) {
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!audioBuffer) return;

    const analyze = async () => {
      setIsAnalyzing(true);
      setError(null);

      try {
        const features = await analyzeAudioFeatures(audioBuffer);
        setAnalysis(features);
      } catch (err) {
        setError(err.message);
        console.error('Analysis error:', err);
      } finally {
        setIsAnalyzing(false);
      }
    };

    analyze();
  }, [audioBuffer]);

  return { analysis, isAnalyzing, error };
}

export default useAudioAnalysis;