import { Worker, Job } from 'bullmq';
import OpenAI from 'openai';
import { File } from 'formdata-node';

import s3, { bucketName } from './s3';
import { sendMessageToClient } from './index';

const redisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null,
};

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

let worker: Worker;

export function createWorker() {
    if (!worker) {
        worker = new Worker('audio-processing', async (job: Job | undefined) => {
            if (!job) return;

            const { fileKey, clientId } = job.data;
        
            try {
              sendMessageToClient(clientId, { type: 'status', message: 'Начинаю обработку...' });
        
              const s3Object = await s3.getObject({ Bucket: bucketName, Key: fileKey }).promise();
              const audioBuffer = s3Object.Body as Buffer;
        
              const audioFile = new File([audioBuffer], fileKey, { type: 'audio/wav' });
        
              sendMessageToClient(clientId, { type: 'status', message: 'Транскрипция аудио...' });
              const transcription = await openai.audio.transcriptions.create({
                model: 'whisper-1',
                file: audioFile as any,
              });
        
              sendMessageToClient(clientId, { type: 'status', message: 'Перевод текста...' });
              const translationResponse = await openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: [
                  { role: 'system', content: 'You are a helpful assistant that translates text to Spanish.' },
                  { role: 'user', content: `Translate the following text to Spanish: ${transcription.text}` },
                ],
              });
        
              const translation = translationResponse.choices[0].message.content;
        
              sendMessageToClient(clientId, {
                type: 'result',
                transcription: transcription.text,
                translation: translation,
              });
        
              await s3.deleteObject({ Bucket: bucketName, Key: fileKey }).promise();
        
            } catch (error) {
              console.error('Worker error:', error);
              sendMessageToClient(clientId, { type: 'error', message: 'Произошла ошибка при обработке аудио.' });
            }
        }, { 
            connection: redisOptions,
            concurrency: 5,
          });
          
          worker.on('failed', (job, err) => {
            if (job) {
              console.error(`Job ${job.id} failed with error ${err.message}`);
            } else {
              console.error(`An unknown job failed with error ${err.message}`);
            }
          });
    }
    return worker;
}
