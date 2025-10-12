// Beat Detection Service using Web Audio API
export async function detectBeats(audioBuffer, sensitivity = 0.8) {
    try {
      const channelData = audioBuffer.getChannelData(0);
      const sampleRate = audioBuffer.sampleRate;
      const windowSize = Math.floor(sampleRate / 10); // 100ms windows
      
      const beats = [];
      let maxEnergy = 0;
  
      // Calculate energy for each window
      const energyArray = [];
      for (let i = 0; i < channelData.length; i += windowSize) {
        let energy = 0;
        const end = Math.min(i + windowSize, channelData.length);
        
        for (let j = i; j < end; j++) {
          energy += Math.abs(channelData[j]);
        }
        
        energyArray.push(energy);
        if (energy > maxEnergy) {
          maxEnergy = energy;
        }
      }
  
      // Detect beats where energy exceeds threshold
      let lastBeatTime = -1;
      const threshold = maxEnergy * sensitivity;
  
      energyArray.forEach((energy, index) => {
        if (energy > threshold) {
          const timestamp = (index * windowSize) / sampleRate;
          
          // Avoid detecting same beat multiple times (min 300ms apart)
          if (timestamp - lastBeatTime > 0.3) {
            beats.push({
              time: timestamp,
              energy: energy,
              confidence: energy / maxEnergy
            });
            lastBeatTime = timestamp;
          }
        }
      });
  
      return beats;
    } catch (error) {
      console.error('Beat detection error:', error);
      return [];
    }
  }
  
  // Detect tempo (BPM)
  export function detectTempo(beats) {
    if (beats.length < 2) return 0;
  
    const intervals = [];
    for (let i = 1; i < beats.length; i++) {
      intervals.push(beats[i].time - beats[i - 1].time);
    }
  
    // Calculate average interval
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const bpm = 60 / avgInterval;
  
    return Math.round(bpm);
  }
  
  // Advanced onset detection using spectral flux
  export async function detectOnsets(audioBuffer) {
      // const audioContext = new (window.AudioContext || window.webkitAudioContext)(); // Reserved for future use
    const offlineContext = new OfflineAudioContext(
      1,
      audioBuffer.length,
      audioBuffer.sampleRate
    );
  
    const source = offlineContext.createBufferSource();
    source.buffer = audioBuffer;
  
    const analyser = offlineContext.createAnalyser();
    analyser.fftSize = 2048;
  
    source.connect(analyser);
    analyser.connect(offlineContext.destination);
  
    source.start(0);
  
    const renderedBuffer = await offlineContext.startRendering();
    const data = renderedBuffer.getChannelData(0);
  
    // Simple onset detection
    const onsets = [];
    const windowSize = 512;
    let previousEnergy = 0;
  
    for (let i = 0; i < data.length - windowSize; i += windowSize) {
      let energy = 0;
      for (let j = i; j < i + windowSize; j++) {
        energy += data[j] * data[j];
      }
  
      const energyDiff = energy - previousEnergy;
      if (energyDiff > 0.1) { // Threshold for onset
        onsets.push({
          time: i / audioBuffer.sampleRate,
          strength: energyDiff
        });
      }
  
      previousEnergy = energy;
    }
  
    return onsets;
  }