import { useState } from "react";
import { useReactMediaRecorder } from "react-media-recorder";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { ClipLoader } from "react-spinners";
import "./App.css";

function App() {
  const { status, startRecording, stopRecording, mediaBlobUrl } =
    useReactMediaRecorder({ audio: true });

  const [transcription, setTranscription] = useState("");
  const [translation, setTranslation] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSendAudio = async () => {
    if (mediaBlobUrl) {
      setTranscription("");
      setTranslation("");
      setError("");
      setIsLoading(true);

      const audioBlob = await fetch(mediaBlobUrl).then((res) => res.blob());
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.wav");

      try {
        const response = await axios.post(
          "http://localhost:3000/transcribe",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
        setTranscription(response.data.transcription);
        setTranslation(response.data.translation);
      } catch (error) {
        console.error("Error uploading audio:", error);
        setError("Ошибка при обработке аудио. Попробуйте еще раз.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <motion.h1
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          Скажи что-нибудь
        </motion.h1>
        <motion.div
          className="recorder-container"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <p>Статус: {status}</p>
          <div className="controls">
            <button onClick={startRecording} disabled={isLoading}>
              Начать запись
            </button>
            <button onClick={stopRecording} disabled={isLoading}>
              Остановить запись
            </button>
          </div>
          {mediaBlobUrl && (
            <div className="audio-player">
              <audio src={mediaBlobUrl} controls />
              <button onClick={handleSendAudio} disabled={isLoading}>
                {isLoading ? (
                  <ClipLoader color={"#282c34"} size={20} />
                ) : (
                  "Отправить"
                )}
              </button>
            </div>
          )}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                className="loader-container"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <p>Обработка аудио...</p>
              </motion.div>
            )}
            {transcription && (
              <motion.div
                className="results"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <h2>Распознанный текст:</h2>
                <p>{transcription}</p>
                <h2>Перевод:</h2>
                <p className="translation">{translation}</p>
              </motion.div>
            )}
          </AnimatePresence>
          {error && <p className="error">{error}</p>}
        </motion.div>
      </header>
    </div>
  );
}

export default App;
