import { Queue } from 'bullmq';

const redisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
  maxRetriesPerRequest: null,
};

let audioQueue: Queue;

export function getAudioQueue() {
  if (!audioQueue) {
    audioQueue = new Queue('audio-processing', {
      connection: redisOptions,
    });
  }
  return audioQueue;
}
