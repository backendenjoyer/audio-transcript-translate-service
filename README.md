# Spanish Speech-to-Text and Translation App

This is a full-stack application that records audio, transcribes it using OpenAI Whisper, and translates the result into Spanish using a Large Language Model.

## Features

- **Audio Recording**: Record audio directly from the browser.
- **Speech-to-Text**: Transcribe audio using OpenAI Whisper.
- **Translation**: Translate the transcribed text into Spanish.
- **Scalable Architecture**: Built with a scalable architecture using Redis, BullMQ, and S3 (MinIO).
- **Real-time Updates**: Real-time updates on the frontend using WebSockets.
- **Dockerized**: Fully containerized with Docker for easy setup and deployment.

## Project Structure

- `frontend/`: React application built with Vite.
- `backend/`: Node.js application with Express, BullMQ, and WebSocket support.
- `docker-compose.yml`: Docker configuration to run all services.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v20+)
- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/)
- An [OpenAI API key](https://platform.openai.com/api-keys)

### Installation and Setup

1.  **Clone the repository:**

    ```bash
    git clone <repository_url>
    cd <repository_directory>
    ```

2.  **Backend Setup:**

    Navigate to the `backend` directory and create a `.env` file. Copy the contents from the example below:

    ```bash
    # backend/.env

    # OpenAI API Key
    OPENAI_API_KEY=your_openai_api_key

    # Redis Configuration
    # Use 'redis' as the host when running with Docker
    REDIS_HOST=localhost

    # MinIO/S3 Configuration
    # Use 'minio' as the host when running with Docker
    MINIO_ENDPOINT=localhost
    MINIO_ACCESS_KEY=minioadmin
    MINIO_SECRET_KEY=minioadmin
    MINIO_PORT=9000
    MINIO_BUCKET=audio-files
    ```

3.  **Frontend Setup:**

    The frontend does not require a `.env` file for basic setup, as the WebSocket and API endpoints are hardcoded to `localhost`. For production, you would typically use environment variables to configure these endpoints.

4.  **Run the application:**

    From the root directory, run:

    ```bash
    docker-compose up --build
    ```

    - The frontend will be available at `http://localhost:5173`.
    - The backend server will be running on `http://localhost:3000`.
    - MinIO console will be available at `http://localhost:9001`.

## How It Works

1.  The **frontend** captures audio and establishes a WebSocket connection with the backend, receiving a unique `clientId`.
2.  The audio file and `clientId` are sent to the **backend** via an HTTP POST request.
3.  The backend uploads the audio file to **S3 (MinIO)**.
4.  A new job, containing the S3 file key and `clientId`, is added to the **BullMQ** queue.
5.  A **worker** process picks up the job from the queue.
6.  The worker downloads the file from S3, sends it to **OpenAI Whisper** for transcription, and then to a **GPT model** for translation.
7.  Throughout the process, the worker sends status updates to the frontend via the **WebSocket** connection.
8.  Once completed, the final result is sent to the frontend, and the audio file is deleted from S3.

---

_This project was created with the help of an AI assistant._
