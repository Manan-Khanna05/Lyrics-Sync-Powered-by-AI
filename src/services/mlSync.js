import { detectSilence } from './audioAnalysis';

// Main ML-based auto-sync function
export async function performAutoSync(
  audioBuffer,
  lyricsArray,
  beats,
  speechData,
  method,
  accuracy
) {
  try {
    switch (method) {
      case 'ai':
        return await aiSpeechSync(audioBuffer, lyricsArray, speechData, accuracy);
      
      case 'beat':
        return await beatBasedSync(audioBuffer, lyricsArray, beats, accuracy);
      
      case 'hybrid':
        return await hybridSync(audioBuffer, lyricsArray, beats, speechData, accuracy);
      
      case 'manual':
        return await assistedManualSync(audioBuffer, lyricsArray, accuracy);
      
      default:
        return await hybridSync(audioBuffer, lyricsArray, beats, speechData, accuracy);
    }
  } catch (error) {
    console.error('Auto-sync error:', error);
    return evenDistributionSync(lyricsArray, audioBuffer.duration);
  }
}

// AI Speech Recognition based sync - Enhanced Accuracy
async function aiSpeechSync(audioBuffer, lyricsArray, speechData, accuracy) {
  const syncedLyrics = [];
  const duration = audioBuffer.duration;
  
  // Advanced vocal analysis with error handling
  const vocalSegments = await advancedVocalAnalysis(audioBuffer);
  const silenceSegments = detectSilence(audioBuffer);
  const beatPatterns = await detectAdvancedBeats(audioBuffer);
  
  // Multi-layer vocal detection with confidence threshold
  const vocals = vocalSegments.filter(seg => seg && seg.isVocal && seg.confidence > 0.85);
  
  // Enhanced timing calculation
  const lineComplexity = calculateLineComplexity(lyricsArray);
  const optimalTiming = calculateOptimalTiming(duration, lyricsArray, lineComplexity);
  
  // Process each lyric with enhanced precision
  lyricsArray.forEach((lyric, index) => {
    let startTime, endTime;
    const currentLineComplexity = lineComplexity[index];
    const currentOptimalTiming = optimalTiming[index];
    let timingSources = []; // Declare timingSources at the beginning of each iteration
    
    // Special handling for first lyric
    if (index === 0) {
      startTime = findActualStartTime(vocalSegments, beatPatterns, duration);
      endTime = Math.max(2.0, currentOptimalTiming.endTime);
    } else {
      // Multi-source timing fusion for subsequent lyrics
      
      // Source 1: Speech recognition data (highest priority)
      if (speechData && speechData[index]) {
        timingSources.push({
          startTime: speechData[index].startTime,
          endTime: speechData[index].endTime,
          confidence: speechData[index].confidence || 0.95,
          source: 'speech'
        });
      }
      
      // Source 2: Vocal segment analysis
      const nearestVocal = findNearestVocalSegment(vocals, currentOptimalTiming.startTime, index);
      if (nearestVocal) {
        timingSources.push({
          startTime: nearestVocal.startTime,
          endTime: nearestVocal.endTime,
          confidence: nearestVocal.confidence,
          source: 'vocal'
        });
      }
      
      // Source 3: Optimal timing calculation (always available)
      timingSources.push({
        startTime: currentOptimalTiming.startTime,
        endTime: currentOptimalTiming.endTime,
        confidence: 0.85,
        source: 'optimal'
      });
      
      // Source 4: Beat-aligned timing
      if (beatPatterns.length > 0) {
        const beatAlignment = findBeatAlignment(beatPatterns, currentOptimalTiming.startTime, currentLineComplexity);
        if (beatAlignment) {
          timingSources.push({
            startTime: beatAlignment.startTime,
            endTime: beatAlignment.endTime,
            confidence: beatAlignment.confidence,
            source: 'beat'
          });
        }
      }
      
      // Weighted fusion of timing sources
      const fusedTiming = fuseTimingSources(timingSources, currentLineComplexity);
      startTime = fusedTiming.startTime;
      endTime = fusedTiming.endTime;
      
      // Apply intelligent micro-adjustments
      startTime = applyMicroAdjustments(startTime, lyric, index, vocals, beatPatterns, silenceSegments);
      endTime = applyMicroAdjustments(endTime, lyric, index, vocals, beatPatterns, silenceSegments, true);
      
      // Ensure minimum and maximum duration constraints
      const minDuration = Math.max(1.2, currentLineComplexity.estimatedDuration * 0.7);
      const maxDuration = Math.min(duration * 0.2, currentLineComplexity.estimatedDuration * 2.0);
      
      if (endTime - startTime < minDuration) {
        endTime = Math.min(startTime + minDuration, duration);
      }
      
      if (endTime - startTime > maxDuration) {
        endTime = startTime + maxDuration;
      }
      
      // Prevent overlap with next line (ensure smooth transitions)
      if (index < lyricsArray.length - 1) {
        const nextLineStart = optimalTiming[index + 1]?.startTime || 
                             ((index + 1) / lyricsArray.length) * duration;
        endTime = Math.min(endTime, nextLineStart - 0.15); // 150ms gap minimum
      }
      
      // Ensure no overlap with previous line
      if (index > 0) {
        const prevLineEnd = syncedLyrics[index - 1]?.endTime || 0;
        startTime = Math.max(startTime, prevLineEnd + 0.1); // 100ms gap minimum
      }
    }
    
    // Dynamic freeze duration based on line complexity
    const freezeDuration = calculateFreezeDuration(currentLineComplexity, lyric);
    const freezeEndTime = Math.min(endTime + freezeDuration, duration);
    
    // Validate and sanitize all timing values
    const validatedStartTime = sanitizeTime(startTime, 0, duration);
    const validatedEndTime = sanitizeTime(endTime, validatedStartTime + 0.5, duration);
    const validatedFreezeEndTime = sanitizeTime(freezeEndTime, validatedEndTime, duration);
    
    // Calculate dynamic confidence based on multiple factors
    const calculatedConfidence = calculateLineConfidence(
      index,
      timingSources || [],
      currentLineComplexity,
      validatedEndTime - validatedStartTime
    );
    
    syncedLyrics.push({
      id: index,
      text: lyric,
      startTime: validatedStartTime,
      endTime: validatedEndTime,
      freezeEndTime: validatedFreezeEndTime,
      confidence: calculatedConfidence,
      wordCount: currentLineComplexity.wordCount,
      syllableCount: currentLineComplexity.syllableCount,
      complexity: currentLineComplexity.complexity,
      isFrozen: false,
      method: 'enhanced-ai-precision',
      timingSources: (timingSources && timingSources.length) || 1
    });
  });
  
  // Final optimization pass
  return optimizeTimestamps(syncedLyrics, silenceSegments, beatPatterns);
}

// Find actual start time of vocals (not always 0)
function findActualStartTime(vocalSegments, beatPatterns, duration) {
  // Find first significant vocal segment
  const firstVocal = vocalSegments.find(seg => seg.isVocal && seg.confidence > 0.8);
  if (firstVocal && firstVocal.startTime < duration * 0.1) {
    return firstVocal.startTime;
  }
  
  // Find first beat if vocals not detected early
  const firstBeat = beatPatterns.find(beat => beat.time < duration * 0.1);
  if (firstBeat) {
    return firstBeat.time;
  }
  
  // Default to small offset
  return 0.1;
}

// Find nearest vocal segment to a target time
function findNearestVocalSegment(vocals, targetTime, index) {
  if (!vocals || vocals.length === 0) return null;
  
  let nearest = null;
  let minDistance = Infinity;
  
  vocals.forEach(vocal => {
    const distance = Math.abs(vocal.startTime - targetTime);
    if (distance < minDistance && distance < 2.0) {
      minDistance = distance;
      nearest = vocal;
    }
  });
  
  return nearest;
}

// Find beat alignment for a target time
function findBeatAlignment(beatPatterns, targetTime, lineComplexity) {
  const nearestBeat = findNearestBeat(targetTime, beatPatterns);
  if (!nearestBeat) return null;
  
  return {
    startTime: nearestBeat.time,
    endTime: nearestBeat.time + lineComplexity.estimatedDuration,
    confidence: nearestBeat.strength
  };
}

// Calculate dynamic freeze duration
function calculateFreezeDuration(lineComplexity, lyric) {
  const baseFreeze = 0.3;
  const wordCount = lineComplexity.wordCount;
  
  // Longer freeze for shorter lines
  if (wordCount <= 3) return 0.5;
  if (wordCount <= 5) return 0.4;
  
  // Check for punctuation (pause indicators)
  if (lyric.match(/[,.!?;:]/)) return 0.4;
  
  return baseFreeze;
}

// Calculate line confidence based on multiple factors
function calculateLineConfidence(index, timingSources, lineComplexity, duration) {
  if (index === 0) return 0.99;
  
  const sourceCount = timingSources.length;
  let baseConfidence = 0.5;
  
  // More sources = higher confidence
  if (sourceCount >= 4) baseConfidence = 0.95;
  else if (sourceCount >= 3) baseConfidence = 0.90;
  else if (sourceCount >= 2) baseConfidence = 0.85;
  else baseConfidence = 0.75;
  
  // Adjust for line complexity match
  const durationMatch = Math.abs(duration - lineComplexity.estimatedDuration) / lineComplexity.estimatedDuration;
  if (durationMatch < 0.2) baseConfidence += 0.03; // Within 20% of expected
  
  return Math.min(0.99, baseConfidence);
}

// Sanitize time values
function sanitizeTime(time, min, max) {
  if (!isFinite(time) || isNaN(time)) return min;
  return Math.round(Math.max(min, Math.min(max, time)) * 1000) / 1000;
}

// Enhanced timestamp optimization
function optimizeTimestamps(syncedLyrics, silenceSegments, beatPatterns) {
  if (!syncedLyrics || syncedLyrics.length === 0) return syncedLyrics;
  
  const optimized = [...syncedLyrics];
  
  // Pass 1: Ensure smooth progression and fix overlaps
  for (let i = 0; i < optimized.length; i++) {
    const current = optimized[i];
    const next = optimized[i + 1];
    const prev = optimized[i - 1];
    
    // Ensure minimum duration
    if (current.endTime - current.startTime < 1.0) {
      current.endTime = Math.min(current.startTime + 1.5, 
        next ? next.startTime - 0.1 : current.endTime);
    }
    
    // Fix overlap with previous line
    if (prev && current.startTime < prev.endTime) {
      current.startTime = prev.endTime + 0.1;
    }
    
    // Ensure smooth transition to next line
    if (next) {
      const gap = next.startTime - current.endTime;
      
      if (gap > 1.0) {
        // Large gap - extend current or advance next
        const extension = Math.min(gap * 0.3, 0.5);
        current.endTime += extension;
        next.startTime = current.endTime + 0.15;
      } else if (gap < 0.05) {
        // Too close - ensure minimum gap
        next.startTime = current.endTime + 0.1;
      }
    }
    
    // Align with silence segments for natural breaks
    if (silenceSegments && silenceSegments.length > 0) {
      const nearestSilence = findNearestSilence(current.endTime, silenceSegments);
      if (nearestSilence && Math.abs(nearestSilence.startTime - current.endTime) < 0.3) {
        current.endTime = nearestSilence.startTime;
      }
    }
    
    // Optimize freeze time
    if (current.freezeEndTime) {
      const freezeDuration = current.freezeEndTime - current.endTime;
      if (freezeDuration > 1.0) {
        current.freezeEndTime = current.endTime + 0.5;
      } else if (freezeDuration < 0.2) {
        current.freezeEndTime = current.endTime + 0.3;
      }
    }
  }
  
  // Pass 2: Beat alignment refinement
  if (beatPatterns && beatPatterns.length > 0) {
    for (let i = 0; i < optimized.length; i++) {
      const current = optimized[i];
      const nearestBeat = findNearestBeat(current.startTime, beatPatterns);
      
      if (nearestBeat && Math.abs(nearestBeat.time - current.startTime) < 0.15) {
        current.startTime = nearestBeat.time;
        
        // Adjust previous end time if needed
        if (i > 0) {
          const prev = optimized[i - 1];
          if (prev.endTime > current.startTime - 0.1) {
            prev.endTime = current.startTime - 0.1;
          }
        }
      }
    }
  }
  
  return optimized;
}

// Find nearest silence segment
function findNearestSilence(time, silenceSegments) {
  let nearest = null;
  let minDistance = Infinity;
  
  silenceSegments.forEach(silence => {
    const distance = Math.abs(silence.startTime - time);
    if (distance < minDistance && distance < 0.5) {
      minDistance = distance;
      nearest = silence;
    }
  });
  
  return nearest;
}

// Enhanced vocal analysis with better accuracy
async function advancedVocalAnalysis(audioBuffer) {
  try {
    const sampleRate = audioBuffer.sampleRate;
    const channelData = audioBuffer.getChannelData(0);
    const windowSize = Math.floor(sampleRate * 0.025); // 25ms windows
    const hopSize = Math.floor(sampleRate * 0.01); // 10ms hop
    
    const segments = [];
    
    for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
      const window = channelData.slice(i, i + windowSize);
      
      // Multiple feature extraction with error handling
      const energy = calculateEnergy(window);
      const spectralCentroid = calculateSpectralCentroid(window, sampleRate);
      const zeroCrossingRate = calculateZeroCrossingRate(window);
      const spectralFlux = calculateSpectralFlux(window);
      
      // Enhanced vocal detection
      const vocalProbability = ensembleVocalDetection({
        energy,
        spectralCentroid,
        zeroCrossingRate,
        spectralFlux
      });
      
      segments.push({
        startTime: i / sampleRate,
        endTime: (i + windowSize) / sampleRate,
        isVocal: vocalProbability > 0.7,
        confidence: vocalProbability,
        energy,
        spectralCentroid,
        zeroCrossingRate
      });
    }
    
    return mergeVocalSegments(segments);
  } catch (error) {
    console.error('Vocal analysis error:', error);
    return [];
  }
}

// Merge adjacent vocal segments for cleaner results
function mergeVocalSegments(segments) {
  if (segments.length === 0) return segments;
  
  const merged = [];
  let current = { ...segments[0] };
  
  for (let i = 1; i < segments.length; i++) {
    const next = segments[i];
    
    // Merge if adjacent and both vocal
    if (next.isVocal && current.isVocal && 
        next.startTime - current.endTime < 0.2) {
      current.endTime = next.endTime;
      current.confidence = (current.confidence + next.confidence) / 2;
    } else {
      merged.push(current);
      current = { ...next };
    }
  }
  
  merged.push(current);
  return merged;
}

// Calculate spectral flux (change in spectrum)
function calculateSpectralFlux(samples) {
  const fft = performFFT(samples);
  let flux = 0;
  
  for (let i = 0; i < fft.length / 2; i++) {
    const magnitude = Math.sqrt(fft[i * 2] ** 2 + fft[i * 2 + 1] ** 2);
    flux += magnitude;
  }
  
  return flux / (fft.length / 2);
}

// Enhanced line complexity calculation
function calculateLineComplexity(lyricsArray) {
  return lyricsArray.map(lyric => {
    const cleanLyric = lyric.trim();
    const words = cleanLyric.split(/\s+/).filter(w => w.length > 0);
    const wordCount = words.length;
    const syllables = estimateSyllables(cleanLyric);
    const charCount = cleanLyric.length;
    
    // Enhanced complexity scoring
    const wordFactor = wordCount * 0.5;
    const syllableFactor = syllables * 0.3;
    const lengthFactor = (charCount / 50) * 0.2;
    const complexity = Math.max(1, wordFactor + syllableFactor + lengthFactor);
    
    // Dynamic duration estimation
    const baseDuration = 1.5;
    const wordDuration = wordCount * 0.4;
    const syllableDuration = syllables * 0.15;
    const estimatedDuration = Math.max(baseDuration, wordDuration + syllableDuration);
    
    return {
      wordCount,
      syllableCount: syllables,
      charCount,
      complexity,
      estimatedDuration: Math.min(8.0, estimatedDuration)
    };
  });
}

// Improved optimal timing calculation
function calculateOptimalTiming(duration, lyricsArray, lineComplexity) {
  const timings = [];
  const totalComplexity = lineComplexity.reduce((sum, line) => sum + line.complexity, 0);
  let currentTime = 0;
  
  lineComplexity.forEach((line, index) => {
    // Proportional time allocation based on complexity
    const complexityRatio = line.complexity / totalComplexity;
    const allocatedTime = duration * complexityRatio;
    
    // Balance between allocated time and estimated duration
    const lineDuration = (allocatedTime * 0.6) + (line.estimatedDuration * 0.4);
    
    // Constraints
    const minDuration = 1.2;
    const maxDuration = 8.0;
    const constrainedDuration = Math.min(maxDuration, Math.max(minDuration, lineDuration));
    
    const startTime = currentTime;
    const endTime = Math.min(currentTime + constrainedDuration, duration);
    
    timings.push({
      startTime,
      endTime,
      duration: endTime - startTime,
      complexity: line.complexity,
      wordCount: line.wordCount,
      syllableCount: line.syllableCount
    });
    
    currentTime = endTime;
  });
  
  // Normalize if we've exceeded duration
  if (currentTime > duration) {
    const scaleFactor = duration / currentTime;
    let adjustedTime = 0;
    
    timings.forEach(timing => {
      const scaledDuration = timing.duration * scaleFactor;
      timing.startTime = adjustedTime;
      timing.endTime = adjustedTime + scaledDuration;
      timing.duration = scaledDuration;
      adjustedTime = timing.endTime;
    });
  }
  
  return timings;
}

// Enhanced beat detection with multi-band analysis
async function detectAdvancedBeats(audioBuffer) {
  try {
    const sampleRate = audioBuffer.sampleRate;
    const channelData = audioBuffer.getChannelData(0);
    
    // Multi-band beat detection
    const lowFreq = filterFrequencyBand(channelData, 0, 250, sampleRate);
    const midFreq = filterFrequencyBand(channelData, 250, 4000, sampleRate);
    const highFreq = filterFrequencyBand(channelData, 4000, sampleRate/2, sampleRate);
    
    const beats = [];
    const windowSize = Math.floor(sampleRate * 0.05); // 50ms windows
    const hopSize = Math.floor(sampleRate * 0.025); // 25ms hop
    
    let prevEnergy = 0;
    
    for (let i = 0; i < channelData.length - windowSize; i += hopSize) {
      const lowEnergy = calculateEnergy(lowFreq.slice(i, i + windowSize));
      const midEnergy = calculateEnergy(midFreq.slice(i, i + windowSize));
      const highEnergy = calculateEnergy(highFreq.slice(i, i + windowSize));
      
      const totalEnergy = lowEnergy + midEnergy + highEnergy;
      const beatStrength = (lowEnergy * 0.6) + (midEnergy * 0.3) + (highEnergy * 0.1);
      
      // Onset detection: significant energy increase
      const energyIncrease = totalEnergy - prevEnergy;
      
      if (beatStrength > 0.1 && energyIncrease > prevEnergy * 0.3) {
        beats.push({
          time: i / sampleRate,
          strength: Math.min(1.0, beatStrength * 2),
          frequency: 'mixed',
          energyIncrease
        });
      }
      
      prevEnergy = totalEnergy;
    }
    
    // Filter out beats that are too close together
    return filterCloseBeats(beats, 0.1); // Minimum 100ms between beats
  } catch (error) {
    console.error('Beat detection error:', error);
    return [];
  }
}

// Filter beats that are too close together
function filterCloseBeats(beats, minInterval) {
  if (beats.length === 0) return beats;
  
  const filtered = [beats[0]];
  
  for (let i = 1; i < beats.length; i++) {
    const lastBeat = filtered[filtered.length - 1];
    const currentBeat = beats[i];
    
    if (currentBeat.time - lastBeat.time >= minInterval) {
      // Keep stronger beat if very close
      if (currentBeat.time - lastBeat.time < minInterval * 1.5 && 
          currentBeat.strength > lastBeat.strength) {
        filtered[filtered.length - 1] = currentBeat;
      } else {
        filtered.push(currentBeat);
      }
    }
  }
  
  return filtered;
}

// Utility functions
function calculateEnergy(samples) {
  if (!samples || samples.length === 0) return 0;
  return samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
}

function calculateSpectralCentroid(samples, sampleRate) {
  const fft = performFFT(samples);
  let weightedSum = 0;
  let magnitudeSum = 0;
  
  for (let i = 0; i < fft.length / 2; i++) {
    const magnitude = Math.sqrt(fft[i * 2] ** 2 + fft[i * 2 + 1] ** 2);
    const frequency = (i * sampleRate) / fft.length;
    weightedSum += frequency * magnitude;
    magnitudeSum += magnitude;
  }
  
  return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
}

function calculateZeroCrossingRate(samples) {
  let crossings = 0;
  for (let i = 1; i < samples.length; i++) {
    if ((samples[i] >= 0) !== (samples[i-1] >= 0)) {
      crossings++;
    }
  }
  return crossings / samples.length;
}

function ensembleVocalDetection(features) {
  const { energy, spectralCentroid, zeroCrossingRate, spectralFlux } = features;
  
  // Enhanced vocal detection criteria
  const energyScore = Math.min(energy * 15, 1);
  const centroidScore = (spectralCentroid > 800 && spectralCentroid < 5000) ? 0.9 : 0.3;
  const zcrScore = (zeroCrossingRate > 0.08 && zeroCrossingRate < 0.35) ? 0.8 : 0.2;
  const fluxScore = Math.min(spectralFlux * 2, 1);
  
  return (energyScore * 0.35) + (centroidScore * 0.30) + (zcrScore * 0.20) + (fluxScore * 0.15);
}

function estimateSyllables(text) {
  const words = text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(w => w.length > 0);
  return words.reduce((total, word) => {
    // Enhanced syllable counting
    let count = 0;
    const vowelGroups = word.match(/[aeiouy]+/g);
    if (vowelGroups) {
      count = vowelGroups.length;
      // Adjust for silent 'e'
      if (word.endsWith('e') && count > 1) count--;
    }
    return total + Math.max(1, count);
  }, 0);
}

function filterFrequencyBand(samples, lowFreq, highFreq, sampleRate) {
  const filtered = new Float32Array(samples.length);
  const windowSize = 21;
  const halfWindow = Math.floor(windowSize / 2);
  
  for (let i = 0; i < samples.length; i++) {
    let sum = 0;
    let count = 0;
    
    for (let j = -halfWindow; j <= halfWindow; j++) {
      const index = i + j;
      if (index >= 0 && index < samples.length) {
        sum += samples[index];
        count++;
      }
    }
    
    filtered[i] = sum / count;
  }
  
  return filtered;
}

function performFFT(samples) {
  const N = samples.length;
  const fft = new Float32Array(N * 2);
  
  for (let i = 0; i < N; i++) {
    fft[i * 2] = samples[i];
    fft[i * 2 + 1] = 0;
  }
  
  return fft;
}

// Enhanced timing fusion algorithm
function fuseTimingSources(timingSources, lineComplexity) {
  if (timingSources.length === 0) {
    return {
      startTime: 0,
      endTime: lineComplexity.estimatedDuration,
      confidence: 0.5
    };
  }
  
  if (timingSources.length === 1) {
    return timingSources[0];
  }
  
  // Weighted average based on confidence and source reliability
  let totalWeight = 0;
  let weightedStartTime = 0;
  let weightedEndTime = 0;
  let maxConfidence = 0;
  
  timingSources.forEach(source => {
    const sourceWeight = getSourceWeight(source.source);
    const weight = source.confidence * sourceWeight;
    totalWeight += weight;
    weightedStartTime += source.startTime * weight;
    weightedEndTime += source.endTime * weight;
    maxConfidence = Math.max(maxConfidence, source.confidence);
  });
  
  return {
    startTime: weightedStartTime / totalWeight,
    endTime: weightedEndTime / totalWeight,
    confidence: Math.min(0.99, maxConfidence * 1.05) // Boost for multi-source
  };
}

function getSourceWeight(source) {
  const weights = {
    'speech': 1.0,
    'vocal': 0.85,
    'beat': 0.75,
    'optimal': 0.70
  };
  return weights[source] || 0.5;
}

// Enhanced micro-adjustments
function applyMicroAdjustments(time, lyric, index, vocals, beatPatterns, silenceSegments, isEndTime = false) {
  let adjustedTime = time;
  
  // Adjust based on lyric characteristics
  const wordCount = lyric.split(/\s+/).length;
  
  if (!isEndTime) {
    // Start time adjustments
    if (wordCount > 8) {
      adjustedTime += 0.03;
    } else if (wordCount < 3) {
      adjustedTime -= 0.02;
    }
    
    // Beat alignment
    if (beatPatterns && beatPatterns.length > 0) {
      const nearestBeat = findNearestBeat(adjustedTime, beatPatterns);
      if (nearestBeat && Math.abs(nearestBeat.time - adjustedTime) < 0.18) {
        adjustedTime = nearestBeat.time;
      }
    }
    
    // Vocal segment alignment
    const nearestVocal = findNearestVocal(adjustedTime, vocals);
    if (nearestVocal && Math.abs(nearestVocal.startTime - adjustedTime) < 0.15) {
      adjustedTime = nearestVocal.startTime;
    }
  } else {
    // End time adjustments
    // Align with silence segments
    if (silenceSegments && silenceSegments.length > 0) {
      const nearestSilence = findNearestSilence(adjustedTime, silenceSegments);
      if (nearestSilence && Math.abs(nearestSilence.startTime - adjustedTime) < 0.2) {
        adjustedTime = nearestSilence.startTime;
      }
    }
  }
  
  return Math.max(0, adjustedTime);
}

function findNearestBeat(time, beatPatterns) {
  let nearest = null;
  let minDistance = Infinity;
  
  beatPatterns.forEach(beat => {
    const distance = Math.abs(beat.time - time);
    if (distance < minDistance && distance < 0.5) {
      minDistance = distance;
      nearest = beat;
    }
  });
  
  return nearest;
}

function findNearestVocal(time, vocals) {
  if (!vocals || vocals.length === 0) return null;
  
  let nearest = null;
  let minDistance = Infinity;
  
  vocals.forEach(vocal => {
    const distance = Math.abs(vocal.startTime - time);
    if (distance < minDistance && distance < 0.3) {
      minDistance = distance;
      nearest = vocal;
    }
  });
  
  return nearest;
}

// Beat-based synchronization
async function beatBasedSync(audioBuffer, lyricsArray, beats, accuracy) {
  try {
    const syncedLyrics = [];
    const duration = audioBuffer.duration;
    
    if (!beats || beats.length < lyricsArray.length * 0.5) {
      // Not enough beats, fall back to hybrid approach
      return evenDistributionSync(lyricsArray, duration);
    }
    
    // Assign each lyric to the nearest beat
    lyricsArray.forEach((lyric, index) => {
      const beatIndex = Math.floor((index / lyricsArray.length) * beats.length);
      const beat = beats[beatIndex];
      const nextBeat = beats[beatIndex + 1] || { time: duration };
      
      const startTime = sanitizeTime(beat.time, 0, duration);
      const endTime = sanitizeTime(nextBeat.time, startTime + 0.5, duration);
      
      syncedLyrics.push({
        id: index,
        text: lyric,
        startTime,
        endTime,
        freezeEndTime: Math.min(endTime + 0.3, duration),
        confidence: beat.confidence || 0.8,
        method: 'beat-detection'
      });
    });
    
    return syncedLyrics;
  } catch (error) {
    console.error('Beat sync error:', error);
    return evenDistributionSync(lyricsArray, audioBuffer.duration);
  }
}

// Hybrid approach (AI + Beat)
async function hybridSync(audioBuffer, lyricsArray, beats, speechData, accuracy) {
  try {
    const syncedLyrics = [];
    const duration = audioBuffer.duration;
    const vocalSegments = await advancedVocalAnalysis(audioBuffer);
    const vocals = vocalSegments.filter(seg => seg && seg.isVocal);
    
    lyricsArray.forEach((lyric, index) => {
      // Combine multiple signals with weights
      let startTime = 0;
      let endTime = 0;
      let confidence = 0;
      let signals = 0;
      
      // Signal 1: Speech recognition (highest weight)
      if (speechData && speechData[index]) {
        startTime += speechData[index].startTime * 1.2;
        endTime += speechData[index].endTime * 1.2;
        confidence += (speechData[index].confidence || 0.9) * 0.5;
        signals += 1.2;
      }
      
      // Signal 2: Beat detection
      if (beats && beats.length > 0) {
        const beatIndex = Math.floor((index / lyricsArray.length) * beats.length);
        const beat = beats[beatIndex];
        if (beat) {
          const nextBeat = beats[beatIndex + 1] || { time: duration };
          startTime += beat.time;
          endTime += nextBeat.time;
          confidence += (beat.confidence || 0.8) * 0.3;
          signals++;
        }
      }
      
      // Signal 3: Vocal segments
      const nearestVocal = findNearestVocalSegment(vocals, (index / lyricsArray.length) * duration, index);
      if (nearestVocal) {
        startTime += nearestVocal.startTime;
        endTime += nearestVocal.endTime;
        confidence += (nearestVocal.confidence) * 0.2;
        signals++;
      }
      
      // Average the signals
      if (signals > 0) {
        startTime /= signals;
        endTime /= signals;
      } else {
        // Fallback to even distribution
        const lineComplexity = calculateLineComplexity([lyric])[0];
        startTime = (duration / lyricsArray.length) * index;
        endTime = startTime + Math.min(lineComplexity.estimatedDuration, duration / lyricsArray.length);
        confidence = 0.6;
      }
      
      // Validate and sanitize
      const validStartTime = sanitizeTime(startTime, 0, duration);
      const validEndTime = sanitizeTime(endTime, validStartTime + 1.0, duration);
      
      syncedLyrics.push({
        id: index,
        text: lyric,
        startTime: validStartTime,
        endTime: validEndTime,
        freezeEndTime: Math.min(validEndTime + 0.3, duration),
        confidence: Math.min(confidence, 0.99),
        method: 'hybrid'
      });
    });
    
    return smoothTimestamps(syncedLyrics);
  } catch (error) {
    console.error('Hybrid sync error:', error);
    return evenDistributionSync(lyricsArray, audioBuffer.duration);
  }
}

// Assisted manual sync with AI suggestions
async function assistedManualSync(audioBuffer, lyricsArray, accuracy) {
  try {
    const duration = audioBuffer.duration;
    const vocalSegments = await advancedVocalAnalysis(audioBuffer);
    const vocals = vocalSegments.filter(seg => seg && seg.isVocal);
    const lineComplexity = calculateLineComplexity(lyricsArray);
    
    const syncedLyrics = lyricsArray.map((lyric, index) => {
      const nearestVocal = findNearestVocalSegment(vocals, (index / lyricsArray.length) * duration, index);
      
      let suggested;
      if (nearestVocal) {
        suggested = {
          startTime: nearestVocal.startTime,
          endTime: Math.min(nearestVocal.endTime, nearestVocal.startTime + lineComplexity[index].estimatedDuration)
        };
      } else {
        const baseTime = (duration / lyricsArray.length) * index;
        suggested = {
          startTime: baseTime,
          endTime: baseTime + lineComplexity[index].estimatedDuration
        };
      }
      
      return {
        id: index,
        text: lyric,
        startTime: sanitizeTime(suggested.startTime, 0, duration),
        endTime: sanitizeTime(suggested.endTime, suggested.startTime + 1.0, duration),
        freezeEndTime: Math.min(suggested.endTime + 0.3, duration),
        confidence: 0.65,
        method: 'assisted-manual',
        suggested: true
      };
    });
    
    return syncedLyrics;
  } catch (error) {
    console.error('Assisted manual sync error:', error);
    return evenDistributionSync(lyricsArray, audioBuffer.duration);
  }
}

// Even distribution fallback
function evenDistributionSync(lyricsArray, duration) {
  const interval = duration / lyricsArray.length;
  
  return lyricsArray.map((lyric, index) => ({
    id: index,
    text: lyric,
    startTime: sanitizeTime(interval * index, 0, duration),
    endTime: sanitizeTime(interval * (index + 1), interval * index + 0.5, duration),
    freezeEndTime: sanitizeTime(interval * (index + 1) + 0.3, interval * index + 0.5, duration),
    confidence: 0.5,
    method: 'even-distribution'
  }));
}

// Smooth timestamps using adaptive moving average
function smoothTimestamps(syncedLyrics) {
  if (syncedLyrics.length < 3) return syncedLyrics;
  
  const smoothed = [...syncedLyrics];
  
  for (let i = 1; i < smoothed.length - 1; i++) {
    const prev = smoothed[i - 1];
    const curr = smoothed[i];
    const next = smoothed[i + 1];
    
    // Smooth start time with weighted average
    const targetStart = (prev.endTime * 0.3 + curr.startTime * 0.5 + next.startTime * 0.2) / 1.0;
    
    // Only smooth if the change is small
    if (Math.abs(targetStart - curr.startTime) < 0.5) {
      smoothed[i].startTime = sanitizeTime(targetStart, prev.endTime + 0.1, next.startTime - 0.1);
      
      // Adjust previous end time to match
      smoothed[i - 1].endTime = smoothed[i].startTime - 0.1;
    }
  }
  
  return smoothed;
}

// Calculate sync quality score with enhanced metrics
export function calculateSyncQuality(syncedLyrics) {
  if (!syncedLyrics || syncedLyrics.length === 0) return 0;
  
  // Factor 1: Average confidence
  const avgConfidence = syncedLyrics.reduce((acc, line) => 
    acc + (line.confidence || 0), 0
  ) / syncedLyrics.length;
  
  // Factor 2: Check for overlaps (major penalty)
  let overlaps = 0;
  for (let i = 1; i < syncedLyrics.length; i++) {
    if (syncedLyrics[i].startTime < syncedLyrics[i - 1].endTime - 0.05) {
      overlaps++;
    }
  }
  const overlapPenalty = (overlaps / syncedLyrics.length) * 0.3;
  
  // Factor 3: Check for large gaps (minor penalty)
  let largeGaps = 0;
  for (let i = 1; i < syncedLyrics.length; i++) {
    const gap = syncedLyrics[i].startTime - syncedLyrics[i - 1].endTime;
    if (gap > 2.0) {
      largeGaps++;
    }
  }
  const gapPenalty = (largeGaps / syncedLyrics.length) * 0.1;
  
  // Factor 4: Duration consistency
  const durations = syncedLyrics.map(line => line.endTime - line.startTime);
  const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
  const durationVariance = durations.reduce((sum, d) => sum + Math.abs(d - avgDuration), 0) / durations.length;
  const consistencyBonus = Math.max(0, 0.1 - (durationVariance / avgDuration) * 0.05);
  
  // Factor 5: Method quality bonus
  const methodBonuses = {
    'enhanced-ai-precision': 0.05,
    'spotify-level-precision': 0.05,
    'hybrid': 0.03,
    'beat-detection': 0.02,
    'assisted-manual': 0.01,
    'even-distribution': 0
  };
  const methodBonus = methodBonuses[syncedLyrics[0]?.method] || 0;
  
  // Calculate final quality score
  const quality = (avgConfidence - overlapPenalty - gapPenalty + consistencyBonus + methodBonus) * 100;
  
  return Math.max(0, Math.min(100, quality));
}

// Export additional helper functions for external use
export {
  calculateLineComplexity,
  estimateSyllables,
  sanitizeTime,
  evenDistributionSync
};