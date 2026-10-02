# Smart Food Waste Redistribution System

A multi-service web application for redistributing safe surplus food from donors such as restaurants, hotels, hostels, canteens and events to recipient organizations such as NGOs, shelters, food banks and community kitchens.

## 1. Project Status

The repository architecture baseline is complete and has been committed to GitHub.

### Completed

- GitHub repository and `main` branch setup
- Root architecture
- React/Vite frontend foundation
- Node/Express backend foundation
- MySQL database schema and seed data
- Python AI-service skeleton
- Documentation structure
- Environment templates
- Node dependency lock files

### Current development starting point

The next feature-development phase starts with **Authentication & Authorization**.

---

# 2. System Architecture

```text
Smart-Food-Waste-Redistribution-System/
│
├── frontend/              # React + Vite user interface
├── backend/               # Node.js + Express REST API
├── ai-service/            # Python AI service
├── database/              # MySQL schema, seed data and migrations
├── docs/                  # API, diagrams and report documentation
└── .gitignore
```

### Responsibility of each service

| Folder | Responsibility |
|---|---|
| `frontend/` | Public pages, authentication screens, role dashboards, forms and API integration |
| `backend/` | Authentication, authorization, validation, business rules, REST APIs and MySQL access |
| `ai-service/` | Demand prediction, waste-risk prediction and matching recommendations |
| `database/` | Database schema, seed data and future migrations |
| `docs/` | API documentation, architecture diagrams and project/report material |

### Main data flow

```text
User
  ↓
React Frontend
  ↓ HTTP/JSON
Node/Express Backend
  ├── Authentication & Authorization
  ├── Validation
  ├── Business Logic
  ├── MySQL Database
  └── Python AI Service (later)
        ↓
     AI Result
        ↓
     Backend
        ↓
     Frontend
```

**Important:** The frontend must not connect directly to MySQL. The backend is the authoritative business/API layer.

---

# 3. Prerequisites for Every Team Member

Install these on your computer before setting up the project:

```text
Git
Node.js
npm
Python 3
MySQL Server
VS Code
```

Verify the installations:

```powershell
git --version
node --version
npm --version
python --version
mysql --version
```

The project baseline uses:

- React + Vite
- Node.js + Express
- MySQL
- Python AI service

---

# 4. Clone the Repository

Open PowerShell and run:

```powershell
git clone https://github.com/pawarprathmesh2025/Smart-Food-Waste-Redistribution-System.git
```

Move into the project:

```powershell
cd Smart-Food-Waste-Redistribution-System
```

Open the complete project in VS Code:

```powershell
code .
```

Do not create a second project structure. Work inside the existing folders.

---

# 5. Install Frontend Dependencies

Open a terminal in the project root:

```powershell
cd frontend
```

Install the exact dependency tree from the committed lock file:

```powershell
npm ci
```

The frontend currently uses the dependency setup already committed in:

```text
frontend/package.json
frontend/package-lock.json
```

Important frontend packages include:

```text
React
React DOM
Vite
Axios
react-router-dom
ESLint
```

Do **not** manually install packages that are already in `package-lock.json`.

Start the frontend:

```powershell
npm run dev
```

Expected local frontend:

```text
http://localhost:5173
```

---

# 6. Install Backend Dependencies

Open another terminal.

From the project root:

```powershell
cd backend
```

Install the exact dependency tree:

```powershell
npm ci
```

The backend currently uses:

```text
Express
CORS
dotenv
mysql2
bcrypt
jsonwebtoken
nodemon
```

Start the backend:

```powershell
npm run dev
```

Expected local backend:

```text
http://localhost:5000
```

Health endpoint:

```text
http://localhost:5000/api/health
```

Expected response:

```json
{
  "success": true,
  "message": "Smart Food Redistribution Backend is running"
}
```

---

# 7. Backend Environment Setup

The repository contains:

```text
backend/.env.example
```

The real `.env` file is intentionally not stored in GitHub.

Create your local environment file:

```powershell
cd backend
Copy-Item .env.example .env
```

Open it:

```powershell
code .env
```

Fill in the values required by your local MySQL installation and development environment.

The current template contains:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD
DB_NAME=smart_food_redistribution

JWT_SECRET=YOUR_JWT_SECRET

AI_SERVICE_URL=http://localhost:8000
```

Use your own local password and development secrets.

**Never commit the real `.env` file.**

---

# 8. Database Setup

The project database name is:

```text
smart_food_redistribution
```

Database source files are located in:

```text
database/
├── schema.sql
├── phase2_seed_data.sql
└── migrations/
```

For a new developer machine:

### Step 1 - Start MySQL

Make sure MySQL Server is running on:

```text
localhost:3306
```

### Step 2 - Create the database

Using MySQL:

```sql
CREATE DATABASE smart_food_redistribution;
USE smart_food_redistribution;
```

### Step 3 - Load the schema

Execute:

```text
database/schema.sql
```

### Step 4 - Load development seed data

Execute:

```text
database/phase2_seed_data.sql
```

The schema currently contains 14 tables for users, locations, food data, donors, recipients, requirements, listings, pickup/delivery, transactions and AI predictions.

### Database rule

Any future schema change must be represented in:

```text
database/migrations/
```

Do not make undocumented manual changes to the shared database design.

---

# 9. Frontend Environment Setup

The repository contains:

```text
frontend/.env.example
```

Create the local file:

```powershell
cd frontend
Copy-Item .env.example .env
```

Then open:

```powershell
code .env
```

Use the API/environment values defined by the committed `.env.example` template.

Do not commit the real `.env`.

---

# 10. AI Service Setup

The AI service is intentionally separated from the Node backend.

Current structure:

```text
ai-service/
├── app/
│   ├── models/
│   ├── routes/
│   ├── services/
│   └── utils/
├── models/
├── requirements.txt
└── README.md
```

AI implementation is a later phase.

When AI development starts:

```powershell
cd ai-service
python -m venv .venv
```

Activate the environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the committed/planned Python dependencies:

```powershell
pip install -r requirements.txt
```

The starting AI stack is planned around:

```text
FastAPI
Uvicorn
Pydantic
Pandas
NumPy
scikit-learn
Joblib
```

Do not commit:

```text
ai-service/.venv/
```

AI should not be trained before the core operational workflows produce reliable data.

---

# 11. Running the Complete System

During full development, use separate terminals.

### Terminal 1 - Frontend

```powershell
cd frontend
npm run dev
```

### Terminal 2 - Backend

```powershell
cd backend
npm run dev
```

### Terminal 3 - AI service (when implemented)

```powershell
cd ai-service
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

### MySQL

Keep MySQL Server running.

Expected local arrangement:

```text
Frontend    → http://localhost:5173
Backend     → http://localhost:5000
AI Service  → http://localhost:8000
MySQL       → localhost:3306
```

---

# 12. Development Order

Do not develop modules randomly. Follow this sequence.

```text
PHASE 1
Authentication & Authorization
        ↓
PHASE 2
Donor Food Listing
        ↓
PHASE 3
Recipient Requirements
        ↓
PHASE 4
Matching + Pickup
        ↓
PHASE 5
Volunteer + Delivery
        ↓
PHASE 6
Admin + Dashboards
        ↓
PHASE 7
AI Integration
        ↓
PHASE 8
Testing + Security + Deployment
```

## Immediate next sprint

Start with:

```text
1. Backend register API
2. Backend login API
3. Password hashing
4. JWT generation
5. Authentication middleware
6. Role middleware
7. Test authentication APIs
8. Connect frontend Login/Register
9. Connect AuthContext + ProtectedRoute
10. Review and merge
```

Roles already defined by the project:

```text
ADMIN
DONOR
RECIPIENT
VOLUNTEER
```

---

# 13. Git Workflow for Team Members

Do not normally develop directly on `main`.

Before starting work:

```powershell
git checkout main
git pull origin main
```

Create a feature branch:

```powershell
git checkout -b feature/auth
```

Examples:

```text
feature/auth
feature/donor-listing
feature/recipient-requirements
feature/matching
feature/pickup
feature/delivery
feature/admin-dashboard
feature/ai-demand
feature/ai-waste-risk
```

Keep one logical feature per branch.

Commit meaningful changes:

```powershell
git add .
git commit -m "Add JWT auth middleware"
```

Push the branch:

```powershell
git push -u origin feature/auth
```

Then create a Pull Request for review.

Recommended flow:

```text
main
  ↓
feature/<module>
  ↓
development
  ↓
testing/review
  ↓
merge into main
```

Keep `main` in a runnable state.

---

# 14. Dependency Rules

Use the existing dependency files as the source of truth.

### Frontend

Install packages inside:

```text
frontend/
```

Update:

```text
frontend/package.json
frontend/package-lock.json
```

### Backend

Install packages inside:

```text
backend/
```

Update:

```text
backend/package.json
backend/package-lock.json
```

### AI

Install packages inside the Python virtual environment:

```text
ai-service/
```

Update:

```text
ai-service/requirements.txt
```

### Team rule

Only add a dependency when a feature actually needs it.

Do not:

```text
commit node_modules
commit .env
commit passwords
commit API keys
install arbitrary versions globally
```

---

# 15. What Each Team Member Can Work On

| Team Area | Main Responsibility |
|---|---|
| Frontend | Pages, dashboards, forms, API integration, loading/error states |
| Backend | REST APIs, authentication, business logic, validation and authorization |
| Database | Schema, migrations, constraints, seed data and query support |
| AI | Feature engineering, models, evaluation and AI API |
| QA/Documentation | Testing, API verification, bug reproduction, diagrams and report evidence |

Important modules should receive review from another teammate before merging.

---

# 16. Definition of Done

A feature is complete only when:

```text
Database behavior works
        ↓
API/business logic works
        ↓
Validation works
        ↓
Authorization works
        ↓
Frontend is integrated
        ↓
Loading/error/empty states handled
        ↓
Testing evidence exists
        ↓
Documentation updated
        ↓
Code reviewed
        ↓
Feature merged
```

A screen appearing in the browser or an endpoint returning HTTP 200 alone does not mean the feature is complete.

---

# 17. Security Rules

Never commit:

```text
.env
passwords
JWT secrets
API keys
database credentials
node_modules
Python virtual environments
```

Passwords must be hashed.

Authentication secrets must be stored in environment variables.

Frontend code must communicate with the backend API rather than accessing MySQL directly.

---

# 18. Testing Plan

Testing dependencies will be added when the corresponding testing phase begins.

Possible baseline:

```text
Frontend → Vitest + Testing Library
Backend  → Supertest + Node test runner
AI       → pytest
```

The final end-to-end scenario should cover:

```text
Donor
  ↓
Food Listing
  ↓
Recipient Requirement
  ↓
Matching
  ↓
Pickup Request
  ↓
Volunteer Assignment
  ↓
Pickup
  ↓
Delivery
```

---

# 19. Current Repository Map

```text
Smart-Food-Waste-Redistribution-System/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       │   ├── common/
│       │   ├── donor/
│       │   ├── recipient/
│       │   ├── volunteer/
│       │   └── admin/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       │   ├── public/
│       │   ├── auth/
│       │   ├── donor/
│       │   ├── recipient/
│       │   ├── volunteer/
│       │   └── admin/
│       ├── routes/
│       ├── services/
│       └── utils/
│
├── backend/
│   └── src/
│       ├── config/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       ├── utils/
│       └── validators/
│
├── ai-service/
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── models/
│
├── database/
│   ├── schema.sql
│   ├── phase2_seed_data.sql
│   └── migrations/
│
├── docs/
│   ├── api/
│   ├── diagrams/
│   └── report/
│
└── .gitignore
```

This is the baseline architecture. New implementation files should fit these responsibilities rather than creating a new top-level architectural layer without team agreement.

---

# 20. New Teammate Quick Start

For a teammate who just cloned the repository:

```powershell
git clone https://github.com/pawarprathmesh2025/Smart-Food-Waste-Redistribution-System.git

cd Smart-Food-Waste-Redistribution-System

code .

cd frontend
npm ci
Copy-Item .env.example .env

cd ..\backend
npm ci
Copy-Item .env.example .env
```

Then:

```text
1. Configure backend/.env
2. Configure frontend/.env
3. Start MySQL
4. Create smart_food_redistribution
5. Run database/schema.sql
6. Run database/phase2_seed_data.sql
7. Start frontend
8. Start backend
9. Verify /api/health
```

AI environment setup is performed when AI development begins.

---

# 21. Before Starting Feature Development

Every teammate should confirm:

```text
[ ] Repository cloned
[ ] VS Code opened at project root
[ ] Git installed
[ ] Node.js/npm installed
[ ] Python installed
[ ] MySQL installed and running
[ ] frontend npm ci completed
[ ] backend npm ci completed
[ ] backend/.env created
[ ] frontend/.env created
[ ] Database created
[ ] schema.sql executed
[ ] phase2_seed_data.sql executed
[ ] Frontend starts successfully
[ ] Backend starts successfully
[ ] /api/health works
[ ] Feature branch created from updated main
```

---

## Project Principle

Build the system **from reliable operational workflows toward AI**.

The order matters:

```text
Identity
  ↓
Food Listings
  ↓
Recipient Needs
  ↓
Matching
  ↓
Pickup
  ↓
Delivery
  ↓
Operational Data
  ↓
AI Predictions
```

The AI layer should enhance the working redistribution system, not replace the core business workflow.
