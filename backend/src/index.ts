import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import http from 'http';
import WebSocket from 'ws';

import s3, { bucketName } from './s3';
import { getAudioQueue } from './queue';

dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const clients = new Map<string, WebSocket>();

wss.on('connection', (ws) => {
  const clientId = uuidv4();
  clients.set(clientId, ws);
  console.log(`Client connected: ${clientId}`);

  ws.send(JSON.stringify({ type: 'clientId', clientId }));

  ws.on('close', () => {
    clients.delete(clientId);
    console.log(`Client disconnected: ${clientId}`);
  });
});

export const sendMessageToClient = (clientId: string, message: any) => {
  const client = clients.get(clientId);
  if (client && client.readyState === WebSocket.OPEN) {
    client.send(JSON.stringify(message));
  }
};


const port = process.env.PORT || 3000;
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

app.post('/transcribe', upload.single('audio'), async (req, res) => {
  if (!req.file) {
    return res.status(400).send('No audio file uploaded.');
  }

  const clientId = req.body.clientId;
  if (!clientId || !clients.has(clientId)) {
    return res.status(400).send('Invalid or missing clientId.');
  }

  const fileKey = `${uuidv4()}-${req.file.originalname}`;

  try {
    await s3.putObject({
      Bucket: bucketName,
      Key: fileKey,
      Body: req.file.buffer,
      ContentType: req.file.mimetype,
    }).promise();

    const audioQueue = getAudioQueue();
    await audioQueue.add('process-audio', { fileKey, clientId });

    res.status(202).json({ message: 'Аудио принято в обработку.', fileKey });
  } catch (error) {
    console.error('Error uploading to S3 or adding to queue:', error);
    res.status(500).send('Ошибка при обработке файла.');
  }
});

if (require.main === module) {
  server.listen(port, () => {
    console.log(`Backend server is running at http://localhost:${port}`);
  });
}
