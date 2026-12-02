# Institute Student Management System

Separated **FastAPI + SQLite** backend and **React (JavaScript)** monochromatic frontend.

## Project Structure

```text
student-management-demo/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, Swagger UI, CORS, /health
│   │   ├── database.py          # SQLite engine & SessionLocal
│   │   ├── models.py            # SQLAlchemy ORM models & relationships
│   │   ├── schemas.py           # Pydantic validation schemas
│   │   ├── auth.py              # JWT auth + /api/v1/auth endpoints
│   │   ├── services.py          # Business logic (enrollments, fees, grading, reports)
│   │   └── routers/
│   │       ├── students.py      # Students CRUD & combined report
│   │       ├── academics.py     # Courses, Batches & Enrollments
│   │       └── activities.py    # Attendance, Fees & Examinations
│   ├── tests/
│   │   ├── conftest.py
│   │   └── test_api.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api.js
│   │   ├── index.css            # Monochromatic, zero-gradient UI
│   │   ├── App.jsx
│   │   └── components/
│   ├── package.json
│   └── .env.example
└── README.md
```

## Where to View the Backend & Frontend

### 1. Backend (FastAPI + Swagger UI)
```bash
cd backend
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- **API Base URL**: `http://127.0.0.1:8000/api/v1`
- **Swagger UI**: `http://127.0.0.1:8000/docs`
- **Health Check**: `http://127.0.0.1:8000/health`

### 2. Frontend (React JavaScript)
```bash
cd frontend
npm install
npm run dev
```
- **Frontend URL**: `http://127.0.0.1:5173`

## Running Backend Tests

```bash
cd backend
python -m pytest -v
```

## Deploying to AWS EC2 (Ubuntu)

1. Open port **8000** (and **5173** if hosting Vite dev, or **80** for built static files) in your EC2 Security Group.
2. Run the backend on EC2:
   ```bash
   cd backend
   python3 -m venv venv && source venv/bin/activate
   pip install -r requirements.txt
   uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
3. View Swagger at **`http://<EC2-PUBLIC-IP>:8000/docs`**.
4. Point `frontend/.env` (`VITE_API_URL=http://<EC2-PUBLIC-IP>:8000/api/v1`) to your EC2 backend.
