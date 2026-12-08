# MyDesk – Notes Management System

MyDesk is a full-stack notes management application that I developed to make it easier for users to create, organize, search, and manage their personal notes.

I built this project using React for the frontend, FastAPI for the backend, and PostgreSQL for database management. I also implemented authentication, profile management, profile photo upload, and password reset functionality.

## Live Application

- **Live Link:** https://mydesk-frontend.vercel.app
- **Frontend:** https://mydesk-frontend.vercel.app
- **Backend API:** https://mydesk-api-yzog.onrender.com
- **API Documentation:** https://mydesk-api-yzog.onrender.com/docs

## Features

### Authentication
- User registration with name, email, password, and confirm password.
- User login with email and password.
- JWT-based authentication.
- Password hashing for secure password storage.
- Forgot password and reset password functionality.
- Change password functionality.

### Dashboard
- Displays the total number of notes.
- Displays recently created notes.
- Provides an overview of the user's notes.

### Notes Management
- Create new notes with a title and description.
- Edit existing notes.
- Delete notes.
- View notes in list or grid format.
- Search notes using title or description.
- Sort notes by newest first.

### Profile Management
- View account details.
- Update profile information.
- Upload and crop profile photos.
- Store profile photos using Cloudinary.

## Technologies Used

### Frontend
- React
- JavaScript
- HTML
- CSS
- Vite
- React Easy Crop

### Backend
- Python
- FastAPI
- SQLAlchemy
- Alembic
- JWT Authentication
- Bcrypt
- Resend

### Database and Services
- PostgreSQL
- Cloudinary
- Resend

### Deployment and Version Control
- Git and GitHub
- Render – Backend and PostgreSQL database
- Vercel – Frontend

## Project Structure

```text
mydesk-notes-management-system/
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── database.py
│   │   └── main.py
│   │
│   ├── migrations/
│   ├── alembic.ini
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   └── vercel.json
│
└── README.md
```

## Running the Project Locally

### 1. Clone the Repository

```bash
git clone https://github.com/Visuvanathan-K/mydesk-notes-management-system.git
```

```bash
cd mydesk-notes-management-system
```

### 2. Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
.\venv\Scripts\Activate.ps1
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Create a `.env` file inside the backend folder.

Add the following variables with your own configuration:

```env
DATABASE_URL=your_postgresql_database_url
SECRET_KEY=your_secret_key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

RESEND_API_KEY=your_resend_api_key
MAIL_FROM=MyDesk <onboarding@resend.dev>

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

FRONTEND_URL=http://localhost:5173
```

Make sure PostgreSQL is running and the database exists.

### 4. Run Database Migrations

```bash
alembic upgrade head
```

### 5. Start the Backend

```bash
uvicorn app.main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 6. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## Deployment

I deployed the application using the following services:

- **Vercel:** Deployed the React frontend.
- **Render:** Deployed the FastAPI backend and PostgreSQL database.
- **Cloudinary:** Used for profile photo storage.
- **Resend:** Used for password reset emails.

## What I Learned

While developing this project, I gained practical experience in:

- Building a full-stack application using React and FastAPI.
- Connecting a frontend application with REST APIs.
- Implementing JWT authentication and password hashing.
- Designing and managing PostgreSQL database tables.
- Using SQLAlchemy for database operations.
- Managing database schema changes using Alembic migrations.
- Implementing image upload and cropping functionality.
- Integrating Cloudinary and Resend services.
- Configuring environment variables and CORS.
- Deploying frontend and backend applications separately.

## Author

**Visuvanathan K**

- GitHub: https://github.com/Visuvanathan-K
- LinkedIn: https://www.linkedin.com/in/visuvanathan-k3108/
