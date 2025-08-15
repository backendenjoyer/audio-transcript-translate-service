import { useState, useEffect, useRef } from "react";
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
  const [progressMessage, setProgressMessage] = useState("");
  const [clientId, setClientId] = useState("");

  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    ws.current = new WebSocket("ws://localhost:3000");

    ws.current.onopen = () => console.log("WebSocket connected");
    ws.current.onclose = () => console.log("WebSocket disconnected");

    ws.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      switch (data.type) {
        case "clientId":
          setClientId(data.clientId);
          break;
        case "status":
          setProgressMessage(data.message);
          break;
        case "result":
          setTranscription(data.transcription);
          setTranslation(data.translation);
          setIsLoading(false);
          setProgressMessage("");
          break;
        case "error":
          setError(data.message);
          setIsLoading(false);
          setProgressMessage("");
          break;
      }
    };

    return () => {
      ws.current?.close();
    };
  }, []);

  const handleSendAudio = async () => {
    if (mediaBlobUrl && clientId) {
      setTranscription("");
      setTranslation("");
      setError("");
      setIsLoading(true);
      setProgressMessage("Загрузка аудио...");

      const audioBlob = await fetch(mediaBlobUrl).then((res) => res.blob());
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.wav");
      formData.append("clientId", clientId);

      try {
        await axios.post(
          "http://localhost:3000/transcribe",
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );
      } catch (error) {
        console.error("Error uploading audio:", error);
        setError("Ошибка при загрузке аудио. Попробуйте еще раз.");
        setIsLoading(false);
        setProgressMessage("");
      }
    }
  };

  const isRecording = status === 'recording';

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
            {!isRecording && !mediaBlobUrl && (
              <button onClick={startRecording} disabled={isLoading}>
                Начать запись
              </button>
            )}

            {isRecording && (
              <button onClick={stopRecording} disabled={isLoading}>
                Остановить запись
              </button>
            )}
          </div>
          <AnimatePresence>
            {mediaBlobUrl && (
              <motion.div
                className="audio-player"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ delay: 0.1 }}
              >
                <audio src={mediaBlobUrl} controls />
                <button onClick={handleSendAudio} disabled={isLoading || !clientId}>
                  {isLoading ? (
                    <ClipLoader color={"#f0f0f0"} size={20} />
                  ) : (
                    "Отправить"
                  )}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {isLoading && (
              <motion.div
                className="loader-container"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <p>{progressMessage}</p>
              </motion.div>
            )}
            {translation && !isLoading && (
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
