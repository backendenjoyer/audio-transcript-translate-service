import { Worker } from 'bullmq';
import { processAudioJob } from './job-processor';

const redisOptions = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
};

const worker = new Worker('audio-processing', processAudioJob, { 
  connection: redisOptions,
  concurrency: 5, // Обрабатывать до 5 задач одновременно
});

worker.on('failed', (job, err) => {
  if (job) {
    console.error(`Job ${job.id} failed with error ${err.message}`);
  } else {
    console.error(`An unknown job failed with error ${err.message}`);
  }
});

export default worker;
