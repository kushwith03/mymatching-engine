# MyMatching Backend

This is the backend repository for the MyMatching application.

## Prerequisites
Before running the application, you must set up your environment variables:
1. Copy `.env.example` to `.env`.
2. Fill in all required credentials, including **Google OAuth** and **Brevo SMTP** (for password reset emails).

## How to run locally

### Using Docker (Recommended)
1. Open a terminal in this folder (`mymatching-engine`).
2. Run `docker-compose up --build` to start the backend server, database, and Redis.
3. The API will be available at `http://localhost:4000`.

### Without Docker
1. Make sure you have a local instance of Redis running.
2. Open a terminal in this folder (`mymatching-engine`).
3. Run `npm install` to install dependencies.
4. Run `npm run dev` to start the backend server.
5. The API will be available at `http://localhost:4000`.
