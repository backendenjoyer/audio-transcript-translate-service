# Spanish Speech-to-Text and Translation App

This is a full-stack application that records audio, transcribes it using OpenAI Whisper, and translates the result into Spanish using a Large Language Model.

The project is built with a modern, scalable architecture perfect for production-ready systems.

## Features

- **Audio Recording**: Record audio directly from the browser.
- **Stylish UI**: Modern, beautiful UI with animations and a "glassmorphism" effect.
- **Scalable Backend**: Asynchronous job processing using **Redis** and **BullMQ**.
- **Reliable Storage**: Audio files are temporarily stored in an S3-compatible object storage (**MinIO** for local development).
- **Real-time Updates**: Instant feedback to the user via **WebSockets**.
- **Speech-to-Text & Translation**: Powered by **OpenAI** Whisper and GPT models.
- **Dockerized**: Fully containerized with **Docker** for easy setup and deployment.
- **Tested**: The core business logic is covered by **Jest** unit tests.

## Project Structure

- `frontend/`: React application built with Vite.
- `backend/`: Node.js application with Express, BullMQ, and WebSocket support.
- `docker-compose.yml`: Docker configuration to run all services.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/) (v2+)
- An [OpenAI API key](https://platform.openai.com/api-keys)

### Installation and Setup

1.  **Clone the repository.**

2.  **Setup Backend Environment:**
    Navigate to the `backend` directory and create a `.env` file. Copy the contents below and add your OpenAI API key.

    ```env
    # backend/.env

    # Required: Your OpenAI API Key
    OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

    # --- Defaults for Docker ---
    # These can be left as is when running with Docker Compose

    # Redis
    REDIS_HOST=redis
    REDIS_PORT=6379

    # MinIO (S3)
    MINIO_ENDPOINT=minio
    MINIO_PORT=9000
    MINIO_ACCESS_KEY=minioadmin
    MINIO_SECRET_KEY=minioadmin
    MINIO_BUCKET=audio-files
    ```
    *Note: If running the backend locally (outside of Docker), change `REDIS_HOST` and `MINIO_ENDPOINT` to `localhost`.*

3.  **Run the application:**
    From the root directory, run the following command. This will build the images and start all services.

    ```bash
    docker compose up --build
    ```

    - Frontend is available at: **`http://localhost:5173`**
    - Backend server runs on: **`http://localhost:3000`**
    - MinIO console is at: **`http://localhost:9001`** (Use `minioadmin`/`minioadmin` to log in)

### Running Tests

To run the unit tests for the backend, navigate to the `backend` directory and run:
```bash
npm test
```

## How It Works

1.  The **Frontend** captures audio and establishes a WebSocket connection, receiving a unique `clientId`.
2.  The audio file and `clientId` are sent to the **Backend**.
3.  The backend uploads the file to **MinIO (S3)**.
4.  A new job is added to the **BullMQ** queue in **Redis**.
5.  A **Worker** process picks up the job, downloads the file from MinIO, and sends it to **OpenAI** for transcription and translation.
6.  The worker sends status updates and the final result back to the frontend via **WebSocket**.
7.  The temporary audio file is deleted from MinIO after processing.
