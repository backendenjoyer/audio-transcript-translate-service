import { useState } from "react";
import { useReactMediaRecorder } from "react-media-recorder";
import axios from "axios";
import "./App.css";

function App() {
  const { status, startRecording, stopRecording, mediaBlobUrl } =
    useReactMediaRecorder({ audio: true });

  const [transcription, setTranscription] = useState("");
  const [translation, setTranslation] = useState("");
  const [error, setError] = useState("");

  const handleSendAudio = async () => {
    if (mediaBlobUrl) {
      setTranscription("");
      setTranslation("");
      setError("");
      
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
      }
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Скажи что-нибудь</h1>
        <div className="recorder-container">
          <p>Статус: {status}</p>
          <div className="controls">
            <button onClick={startRecording}>Начать запись</button>
            <button onClick={stopRecording}>Остановить запись</button>
          </div>
          {mediaBlobUrl && (
            <div className="audio-player">
              <audio src={mediaBlobUrl} controls />
              <button onClick={handleSendAudio}>Отправить</button>
            </div>
          )}
          {transcription && (
            <div className="results">
              <h2>Распознанный текст:</h2>
              <p>{transcription}</p>
              <h2>Перевод:</h2>
              <p className="translation">{translation}</p>
            </div>
          )}
          {error && <p className="error">{error}</p>}
        </div>
      </header>
    </div>
  );
}

export default App;
