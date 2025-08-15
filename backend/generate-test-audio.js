const fs = require('fs');
const path = require('path');

function writeWavHeader(buffer, sampleRate, numChannels, bitDepth, dataLength) {
  let offset = 0;

  // RIFF chunk descriptor
  buffer.write('RIFF', offset, 4, 'ascii');
  offset += 4;
  buffer.writeUInt32LE(36 + dataLength, offset);
  offset += 4;
  buffer.write('WAVE', offset, 4, 'ascii');
  offset += 4;

  // "fmt " sub-chunk
  buffer.write('fmt ', offset, 4, 'ascii');
  offset += 4;
  buffer.writeUInt32LE(16, offset); // Sub-chunk size (16 for PCM)
  offset += 4;
  buffer.writeUInt16LE(1, offset); // Audio format (1 for PCM)
  offset += 2;
  buffer.writeUInt16LE(numChannels, offset);
  offset += 2;
  buffer.writeUInt32LE(sampleRate, offset);
  offset += 4;
  buffer.writeUInt32LE(sampleRate * numChannels * (bitDepth / 8), offset); // Byte rate
  offset += 4;
  buffer.writeUInt16LE(numChannels * (bitDepth / 8), offset); // Block align
  offset += 2;
  buffer.writeUInt16LE(bitDepth, offset);
  offset += 2;

  // "data" sub-chunk
  buffer.write('data', offset, 4, 'ascii');
  offset += 4;
  buffer.writeUInt32LE(dataLength, offset);
}

// --- Config ---
const durationSeconds = 1;
const sampleRate = 16000; // Common for speech recognition
const numChannels = 1;
const bitDepth = 16;
const outputDir = path.join(__dirname, 'test-assets');
const outputFile = path.join(outputDir, 'silent.wav');
// ---

const dataLength = durationSeconds * sampleRate * numChannels * (bitDepth / 8);
const headerLength = 44;
const totalLength = headerLength + dataLength;

const buffer = Buffer.alloc(totalLength);

// Write header
writeWavHeader(buffer, sampleRate, numChannels, bitDepth, dataLength);

// Write silent audio data (zeros)
// Buffer is already zero-filled by Buffer.alloc()

// Save the file
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir);
}
fs.writeFileSync(outputFile, buffer);

console.log(`Generated silent WAV file at: ${outputFile}`);
