// Advanced Audio Analysis
export async function analyzeAudioFeatures(audioBuffer) {
    const channelData = audioBuffer.getChannelData(0);
    // const sampleRate = audioBuffer.sampleRate; // Reserved for future use
  
    return {
      rms: calculateRMS(channelData),
      peakAmplitude: calculatePeakAmplitude(channelData),
      zeroCrossingRate: calculateZeroCrossingRate(channelData),
      spectralCentroid: await calculateSpectralCentroid(audioBuffer),
      duration: audioBuffer.duration
    };
  }
  
  // Root Mean Square (average volume)
  function calculateRMS(channelData) {
    let sum = 0;
    for (let i = 0; i < channelData.length; i++) {
      sum += channelData[i] * channelData[i];
    }
    return Math.sqrt(sum / channelData.length);
  }
  
  // Peak amplitude
  function calculatePeakAmplitude(channelData) {
    let peak = 0;
    for (let i = 0; i < channelData.length; i++) {
      const abs = Math.abs(channelData[i]);
      if (abs > peak) peak = abs;
    }
    return peak;
  }
  
  // Zero crossing rate (useful for voice detection)
  function calculateZeroCrossingRate(channelData) {
    let crossings = 0;
    for (let i = 1; i < channelData.length; i++) {
      if ((channelData[i - 1] >= 0 && channelData[i] < 0) ||
          (channelData[i - 1] < 0 && channelData[i] >= 0)) {
        crossings++;
      }
    }
    return crossings / channelData.length;
  }
  
  // Spectral centroid (brightness of sound)
  async function calculateSpectralCentroid(audioBuffer) {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
  
    // const bufferLength = analyser.frequencyBinCount; // Reserved for future use
    // const dataArray = new Uint8Array(bufferLength); // Reserved for future use
  
    // This is a simplified version
    return 0.5; // Placeholder
  }
  
  // Detect silence segments
  export function detectSilence(audioBuffer, threshold = 0.01) {
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const windowSize = Math.floor(sampleRate * 0.1); // 100ms windows
  
    const silenceSegments = [];
    let silenceStart = null;
  
    for (let i = 0; i < channelData.length; i += windowSize) {
      let energy = 0;
      const end = Math.min(i + windowSize, channelData.length);
  
      for (let j = i; j < end; j++) {
        energy += Math.abs(channelData[j]);
      }
  
      const avgEnergy = energy / (end - i);
      const time = i / sampleRate;
  
      if (avgEnergy < threshold) {
        if (silenceStart === null) {
          silenceStart = time;
        }
      } else {
        if (silenceStart !== null) {
          silenceSegments.push({
            start: silenceStart,
            end: time,
            duration: time - silenceStart
          });
          silenceStart = null;
        }
      }
    }
  
    return silenceSegments;
  }
  
  // Segment audio into vocal and non-vocal parts
  export function segmentVocals(audioBuffer) {
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const windowSize = Math.floor(sampleRate * 0.5); // 500ms windows
  
    const segments = [];
    
    for (let i = 0; i < channelData.length; i += windowSize) {
      const end = Math.min(i + windowSize, channelData.length);
      const segment = channelData.slice(i, end);
      
      const zcr = calculateZeroCrossingRate(segment);
      const rms = calculateRMS(segment);
      
      // Simple heuristic: vocals typically have moderate ZCR and RMS
      const isVocal = zcr > 0.02 && zcr < 0.15 && rms > 0.01;
      
      segments.push({
        startTime: i / sampleRate,
        endTime: end / sampleRate,
        isVocal,
        confidence: isVocal ? (rms * 100) : 0
      });
    }
  
    return segments;
  }