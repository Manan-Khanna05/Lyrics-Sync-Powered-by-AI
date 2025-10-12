// Audio processing utilities

// Load audio file and decode
export async function loadAudioFile(file) {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      return audioBuffer;
    } catch (error) {
      console.error('Error loading audio:', error);
      throw new Error('Failed to load audio file');
    }
  }
  
  // Convert audio buffer to WAV blob
  export function audioBufferToWav(audioBuffer) {
    const numberOfChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
  
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numberOfChannels * bytesPerSample;
  
    const data = [];
    for (let i = 0; i < audioBuffer.numberOfChannels; i++) {
      data.push(audioBuffer.getChannelData(i));
    }
  
    const interleaved = interleave(data);
    const dataLength = interleaved.length * bytesPerSample;
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);
  
    // WAV header
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);
  
    // Write audio data
    floatTo16BitPCM(view, 44, interleaved);
  
    return new Blob([buffer], { type: 'audio/wav' });
  }
  
  function interleave(channelData) {
    const length = channelData[0].length;
    const numberOfChannels = channelData.length;
    const result = new Float32Array(length * numberOfChannels);
  
    let offset = 0;
    for (let i = 0; i < length; i++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        result[offset++] = channelData[channel][i];
      }
    }
  
    return result;
  }
  
  function writeString(view, offset, string) {
    for (let i = 0; i < string.length; i++) {
      view.setUint8(offset + i, string.charCodeAt(i));
    }
  }
  
  function floatTo16BitPCM(view, offset, input) {
    for (let i = 0; i < input.length; i++, offset += 2) {
      const s = Math.max(-1, Math.min(1, input[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
  }
  
  // Extract audio segment
  export function extractSegment(audioBuffer, startTime, endTime) {
    const sampleRate = audioBuffer.sampleRate;
    const startSample = Math.floor(startTime * sampleRate);
    const endSample = Math.floor(endTime * sampleRate);
    const length = endSample - startSample;
  
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const segment = audioContext.createBuffer(
      audioBuffer.numberOfChannels,
      length,
      sampleRate
    );
  
    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
      const sourceData = audioBuffer.getChannelData(channel);
      const segmentData = segment.getChannelData(channel);
      
      for (let i = 0; i < length; i++) {
        segmentData[i] = sourceData[startSample + i] || 0;
      }
    }
  
    return segment;
  }
  
  // Normalize audio levels
  export function normalizeAudio(audioBuffer) {
    const numberOfChannels = audioBuffer.numberOfChannels;
    let max = 0;
  
    // Find maximum amplitude
    for (let channel = 0; channel < numberOfChannels; channel++) {
      const data = audioBuffer.getChannelData(channel);
      for (let i = 0; i < data.length; i++) {
        const abs = Math.abs(data[i]);
        if (abs > max) max = abs;
      }
    }
  
    // Normalize
    if (max > 0) {
      const factor = 1 / max;
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const data = audioBuffer.getChannelData(channel);
        for (let i = 0; i < data.length; i++) {
          data[i] *= factor;
        }
      }
    }
  
    return audioBuffer;
  }
  
  // Apply fade in/out
  export function applyFade(audioBuffer, fadeInDuration = 0.5, fadeOutDuration = 0.5) {
    const sampleRate = audioBuffer.sampleRate;
    const fadeInSamples = Math.floor(fadeInDuration * sampleRate);
    const fadeOutSamples = Math.floor(fadeOutDuration * sampleRate);
    const totalSamples = audioBuffer.length;
  
    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
      const data = audioBuffer.getChannelData(channel);
  
      // Fade in
      for (let i = 0; i < fadeInSamples; i++) {
        data[i] *= (i / fadeInSamples);
      }
  
      // Fade out
      for (let i = 0; i < fadeOutSamples; i++) {
        const index = totalSamples - fadeOutSamples + i;
        data[index] *= (1 - (i / fadeOutSamples));
      }
    }
  
    return audioBuffer;
  } 