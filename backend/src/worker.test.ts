// @ts-nocheck
import dotenv from 'dotenv';
dotenv.config();

import fs from 'fs/promises';
import path from 'path';
import { Job } from 'bullmq';

// --- Мокаем зависимости ---
jest.mock('./s3');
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
jest.mock('./index');


import s3 from './s3';
import { sendMessageToClient } from './index';
import { processAudioJob } from './job-processor'; // Импортируем нашу чистую функцию

const mockedS3 = s3 as jest.Mocked<typeof s3>;
const mockedSendMessage = sendMessageToClient as jest.Mock;

describe('Job Processor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should process an audio file, send notifications, and delete the file', async () => {
    const audioFilePath = path.join(__dirname, '..', 'test-assets', 'silent.wav');
    const audioBuffer = await fs.readFile(audioFilePath);
    const fileKey = 'test-file.wav';
    const clientId = 'test-client-id';

    const job = {
      data: { fileKey, clientId },
    } as Job;
    
    // Настраиваем мок S3
    mockedS3.getObject.mockReturnValue({
        promise: jest.fn().mockResolvedValue({ Body: audioBuffer }),
      } as any);
    mockedS3.deleteObject.mockReturnValue({
        promise: jest.fn().mockResolvedValue({}),
      } as any);

    // Вызываем нашу функцию
    await processAudioJob(job);

    // Проверяем результат
    expect(mockedSendMessage).toHaveBeenCalledTimes(4);
    expect(mockedSendMessage).toHaveBeenCalledWith(clientId, { type: 'status', message: 'Начинаю обработку...' });
    expect(mockedSendMessage).toHaveBeenCalledWith(clientId, {
        type: 'result',
        transcription: 'Silent audio',
        translation: 'Audio silencioso',
      });
    expect(mockedS3.deleteObject).toHaveBeenCalledWith({ Bucket: 'audio-files', Key: fileKey });
  });

  it('should handle errors correctly', async () => {
    const job = {
        data: { fileKey: 'error-file.wav', clientId: 'error-client-id' },
      } as Job;

    const testError = new Error('S3 Error');
    mockedS3.getObject.mockReturnValue({
        promise: jest.fn().mockRejectedValue(testError),
      } as any);

    await processAudioJob(job);

    expect(mockedSendMessage).toHaveBeenCalledTimes(2);
    expect(mockedSendMessage).toHaveBeenCalledWith('error-client-id', { type: 'error', message: 'Произошла ошибка при обработке аудио.' });
  });
});
