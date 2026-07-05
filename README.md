# Cloud-Based Event & Meeting Scheduler

A full-stack web application designed for organizing events and scheduling virtual meeting sessions. The app integrates with PostgreSQL for persistent storage, AWS S3 for hosting meeting attachments, and AWS SNS for broadcasting email notification alerts to participants.

## 🚀 Tech Stack

*   **Frontend:** React.js, Tailwind CSS (Vite build system), Axios, Lucide Icons
*   **Backend:** Node.js, Express.js, Multer
*   **Database:** PostgreSQL (pg pool connection with automatic schema generation)
*   **Authentication:** JSON Web Tokens (JWT) + bcryptjs password hashing
*   **Cloud Hosting:** AWS S3 (file uploads), AWS SNS (email notifications)

---

## 📁 Folder Structure

```
event-scheduler/
├── backend/
│   ├── src/
│   │   ├── config/ (db.js, aws.js)
│   │   ├── controllers/ (authController.js, eventController.js, meetingController.js, dashboardController.js)
│   │   ├── middleware/ (authMiddleware.js, errorMiddleware.js)
│   │   ├── routes/ (authRoutes.js, eventRoutes.js, meetingRoutes.js, dashboardRoutes.js)
│   │   └── utils/ (s3Upload.js, snsNotify.js)
│   ├── .env
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   └── test-api.js (Integration API test suite)
├── frontend/
│   ├── src/
│   │   ├── api/ (axios.js)
│   │   ├── components/ (Navbar.jsx, ProtectedRoute.jsx, StatCard.jsx)
│   │   ├── context/ (AuthContext.jsx)
│   │   ├── pages/ (Login.jsx, Register.jsx, Dashboard.jsx, EventList.jsx, EventDetail.jsx, EventForm.jsx, MeetingForm.jsx)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
└── README.md
```

---

## 🛠️ Installation & Setup

### Prerequisites
*   [Node.js](https://nodejs.org/) (v18 or higher recommended)
*   [PostgreSQL](https://www.postgresql.org/) (Running locally or hosted on RDS)
*   An active AWS Account (if testing live cloud uploads & alerts)

### 1. Database Setup
1.  Ensure PostgreSQL is running.
2.  Create a blank database called `event_scheduler` (or use a database of your choice):
    ```sql
    CREATE DATABASE event_scheduler;
    ```
3.  Configure database credentials in the backend `.env` file (see below). The application will automatically generate all necessary tables (`users`, `events`, `meetings`, `participants`, `attachments`) on startup.

### 2. Backend Configuration
1.  Navigate to the backend directory:
    ```bash
    cd event-scheduler/backend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure environment variables. Copy the `.env.example` to `.env`:
    ```bash
    cp .env.example .env
    ```
4.  Open `.env` and fill in your values:
    *   **PostgreSQL credentials:** Set `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
    *   **AWS Credentials (Optional):** Enter your `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET_NAME`, and `SNS_TOPIC_ARN`.
    *   *Note:* If AWS parameters are left blank, the application will activate a **mock fallback storage and logging mechanism**, allowing you to test file uploads and meeting creation workflows locally without AWS.

### 3. Frontend Configuration
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Ensure the server API endpoint points to `http://localhost:5000/api` (this is configured by default in `src/api/axios.js`).

---

## 🏃 Running the Application

### Start Backend Server
From the `backend` folder:
```bash
# Starts node with nodemon hot-reload
npm run dev
```

### Start Frontend Dev Server
From the `frontend` folder:
```bash
# Launches Vite dev server at http://localhost:5173
npm run dev
```

---

## 🧪 Testing and Verification

### 1. Automated Integration Test
We have provided an API test script that validates all REST endpoints (Auth, Event, Meeting, Dashboard).
1.  Ensure the backend server is running on `http://localhost:5000`.
2.  From the `backend` directory, run:
    ```bash
    node test-api.js
    ```
3.  The console will log step-by-step success outputs for registration, profile fetches, event edits, and meeting scheduling.

### 2. AWS SNS Email Alert Test
1.  In your AWS Console, navigate to **Simple Notification Service (SNS)** and create a **Standard Topic**.
2.  Add subscribers to the topic (e.g. subscribe your email address).
3.  *Important:* Go to your email inbox and click **"Confirm Subscription"** in the message received from AWS SNS.
4.  Copy the **Topic ARN** and paste it as `SNS_TOPIC_ARN` in your backend `.env` file.
5.  In the scheduler application, create a meeting and invite participants. AWS SNS will dynamically subscribe their emails and broadcast alert messages whenever meetings are scheduled, updated, or cancelled.

### 3. AWS S3 File Storage Test
1.  Create an **S3 Bucket** in the AWS console.
2.  Ensure that the user credentials set in `.env` have policies allowing `s3:PutObject` actions.
3.  Add the bucket name as `AWS_S3_BUCKET_NAME` in the backend `.env`.
4.  Upload files on any Meeting detail panel. They will be stored in S3 and resolve via public S3 resource URLs.
