import { Worker } from 'bullmq';
import OpenAI from 'openai';
import { Readable } from 'stream';

import s3, { bucketName } from './s3';
import { sendMessageToClient } from './index';

const redisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
};

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const worker = new Worker(
  'audio-processing',
  async (job) => {
    const { fileKey, clientId } = job.data;

    try {
      sendMessageToClient(clientId, { type: 'status', message: 'Начинаю обработку...' });

      const s3Object = await s3.getObject({ Bucket: bucketName, Key: fileKey }).promise();
      const audioBuffer = s3Object.Body as Buffer;

      const audioStream = new Readable();
      audioStream.push(audioBuffer);
      audioStream.push(null);
      // @ts-ignore
      audioStream.path = fileKey;

      sendMessageToClient(clientId, { type: 'status', message: 'Транскрипция аудио...' });
      const transcription = await openai.audio.transcriptions.create({
        model: 'whisper-1',
        file: audioStream,
      });

      sendMessageToClient(clientId, { type: 'status', message: 'Перевод текста...' });
      const translationResponse = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that translates text to Spanish.',
          },
          { role: 'user', content: `Translate the following text to Spanish: ${transcription.text}` },
        ],
      });

      const translation = translationResponse.choices[0].message.content;

      sendMessageToClient(clientId, {
        type: 'result',
        transcription: transcription.text,
        translation: translation,
      });

      // Удаляем файл из S3 после обработки
      await s3.deleteObject({ Bucket: bucketName, Key: fileKey }).promise();

    } catch (error) {
      console.error('Worker error:', error);
      sendMessageToClient(clientId, { type: 'error', message: 'Произошла ошибка при обработке аудио.' });
    }
  },
  { connection: redisOptions }
);

console.log('Worker is running...');

worker.on('failed', (job, err) => {
  console.error(`Job ${job.id} failed with error ${err.message}`);
});
