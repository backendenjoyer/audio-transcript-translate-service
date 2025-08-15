// @ts-nocheck
import dotenv from 'dotenv';
dotenv.config();

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';

const execPromise = promisify(exec);

jest.mock('openai', () => {
  const mockTranscription = { text: 'Silent audio' };
  const mockTranslation = { choices: [{ message: { content: 'Audio silencioso' } }] };
  return jest.fn().mockImplementation(() => ({
    audio: {
      transcriptions: { create: jest.fn().mockResolvedValue(mockTranscription) },
    },
    chat: {
      completions: { create: jest.fn().mockResolvedValue(mockTranslation) },
    },
  }));
});

jest.mock('./index', () => ({
    sendMessageToClient: jest.fn(),
}));
const mockedSendMessage = require('./index').sendMessageToClient;


describe('Integration Test: Audio Processing Worker', () => {
  let audioQueue;
  let worker;
  let s3;
  
  beforeAll(async () => {
    console.log('Starting Redis and MinIO containers...');
    await execPromise('docker compose up -d redis minio');
    await new Promise(res => setTimeout(res, 5000));
    console.log('Containers started.');
  });

  afterAll(async () => {
    if (audioQueue) await audioQueue.close();
    if (worker) await worker.close();
    
    console.log('Stopping containers...');
    await execPromise('docker compose down');
    console.log('Containers stopped.');
  });
  
  it('should process an audio file from S3 and send result via WebSocket', async () => {
    // Инициализируем зависимости внутри теста
    s3 = require('./s3').default;
    const { getAudioQueue } = require('./queue');
    const { createWorker } = require('./worker-setup');
    audioQueue = getAudioQueue();
    worker = createWorker();

    await s3.createBucket({ Bucket: 'audio-files' }).promise().catch(err => {
        if (err.code !== 'BucketAlreadyOwnedByYou') throw err;
    });

    const audioFilePath = path.join(__dirname, '..', 'test-assets', 'silent.wav');
    const audioBuffer = await fs.readFile(audioFilePath);
    const fileKey = 'integration-test-silent.wav';
    const clientId = 'integration-test-client';

    await s3.putObject({
      Bucket: 'audio-files',
      Key: fileKey,
      Body: audioBuffer,
    }).promise();

    let resultResolver;
    const resultPromise = new Promise(resolve => {
        resultResolver = resolve;
    });

    mockedSendMessage.mockImplementation((id, message) => {
        if (id === clientId && message.type === 'result') {
            resultResolver(message);
        }
    });

    await audioQueue.add('process-audio', { fileKey, clientId });

    const result = await resultPromise;
    
    expect(result).toEqual({
        type: 'result',
        transcription: 'Silent audio',
        translation: 'Audio silencioso',
    });

    await expect(
        s3.headObject({ Bucket: 'audio-files', Key: fileKey }).promise()
    ).rejects.toThrow();
  });
});
