import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello from backend!');
});

app.post('/transcribe', upload.single('audio'), (req, res) => {
  if (!req.file) {
    return res.status(400).send('No audio file uploaded.');
  }

  // Здесь будет логика для STT и перевода
  console.log('Audio file received:', req.file.originalname);
  
  // Временный ответ
  res.json({
    transcription: 'Транскрипция (скоро)',
    translation: 'Перевод (скоро)',
  });
});

app.listen(port, () => {
  console.log(`Backend server is running at http://localhost:${port}`);
});
