# Sweety – Blood Glucose Tracker

A full-stack web application that allows users to securely record, manage, and monitor their daily blood glucose readings.

## Features

### Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Users can access only their own glucose readings.

### Glucose Reading Management
- Add, view, update, and delete glucose readings.
- Four daily time slots:
  - Morning
  - After breakfast
  - After lunch
  - After dinner
- Blood glucose values are recorded in mg/dl.
- Maximum of four readings per day.
- One reading per time slot per day.

### Reading History and Pagination
- Server-side pagination for glucose reading history.
- Default of five readings per page.
- Adjustable page sizes: 5, 10, 25, and 50 readings.
- Previous and Next navigation.
- Displays total reading count and current page information.
- Automatically refreshes reading history after adding, updating, or deleting a reading.
- User-specific database filtering is maintained during pagination.

### Validation
- Required fields validation.
- Glucose values must be whole numbers between 40 and 600 mg/dl.
- Future dates are not allowed.
- Duplicate time slots for the same date are prevented.
- Server-side validation protects API operations.

### Glucose Reports
- Daily glucose report.
- Month-to-date report.
- Previous full-month report.
- Highest and lowest glucose readings.
- Average glucose level rounded to one decimal place.
- Total reading count.
- Individual readings displayed with their dates and time slots.
- Friendly empty states when no readings are available.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT, bcrypt |
| API | REST API |
| Styling | CSS |

## Project Structure

```text
Sweety/
├── backend/
│   ├── database/
│   │   └── schema.sql
│   ├── scripts/
│   │   └── seed.js
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   ├── index.html
│   └── package.json
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the application:

- Node.js and npm
- PostgreSQL
- Git

## Database Setup

1. Open PostgreSQL using pgAdmin or the PostgreSQL command line.
2. Create a database named:

```sql
CREATE DATABASE sweety_db;
```

3. Connect to the `sweety_db` database.
4. Execute the SQL statements in `backend/database/schema.sql` to create the required tables and constraints.

The schema includes:
- Automatically generated identity IDs.
- A unique email constraint for users.
- A foreign key linking readings to users, with cascade deletion.
- A unique constraint on `(user_id, reading_date, time_slot)`.
- Validation constraints for glucose values (40–600 mg/dl) and allowed time slots.

## Environment Configuration

Navigate to the backend directory:

```bash
cd backend
```

Create a `.env` file using `.env.example` as a reference.

Configure the following variables with your local PostgreSQL details:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sweety_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
JWT_SECRET=your_random_jwt_secret
JWT_EXPIRES_IN=1d
```

Use your own database password and a secure random JWT secret. Do not commit `.env` to GitHub.

## Installation and Execution

### 1. Clone the repository

```bash
git clone <your-public-github-repository-url>
cd Sweety
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Start the backend server

```bash
npm run dev
```

The backend API runs at:

`http://localhost:5000`

### 4. Install frontend dependencies

Open another terminal from the project root:

```bash
cd frontend
npm install
```

### 5. Start the frontend

```bash
npm run dev
```

Open the Vite URL displayed in the terminal, normally:

`http://localhost:5173`

## Demo Account and Sample Data

Run the seed script from the backend directory:

```bash
npm run seed
```

Demo login credentials:

| Field | Value |
|---|---|
| Email | demo@sweety.local |
| Password | SweetyDemo@123 |

The seed script creates the demo user if it does not exist and adds sample readings without duplicating existing entries.

**Note:** These are demonstration credentials. Change them if deploying the application publicly.

## API Overview

| Method | Purpose |
|---|---|
| POST | User registration |
| POST | User login |
| GET | Retrieve glucose readings |
| POST | Add a glucose reading |
| PUT | Update a glucose reading |
| DELETE | Delete a glucose reading |
| GET | Retrieve daily report |
| GET | Retrieve month-to-date report |
| GET | Retrieve previous-month report |

Authenticated reading and report endpoints require a valid JWT token.

## Testing

### Backend Automated Tests

The backend uses Jest and Supertest for API testing.

Run the tests from the backend directory:

```bash
npm test
```

The automated tests cover:
- API health check.
- Handling of unknown API routes.
- Login validation for missing credentials.
- Rejection of incorrect login credentials.
- Rejection of unauthenticated reading requests.

### Frontend Code Quality

Run ESLint from the frontend directory:

```bash
npm run lint
```

### Production Build

Create a production build from the frontend directory:

```bash
npm run build
```

The backend automated tests, frontend lint checks, and production build have been verified successfully.

## Assumptions and Future Improvements

- A maximum of four glucose readings is allowed per day, one for each predefined time slot.
- Glucose readings are stored in mg/dl.
- Users must authenticate before accessing their readings and reports.
- The application uses JWT authentication and bcrypt password hashing.

Potential future improvements:
- Add monthly glucose trend charts.
- Expand automated test coverage with additional backend API tests and frontend component tests using React Testing Library.
- Introduce Docker-based deployment.
- Add optional healthcare professional access.

## Author

Developed as a full-stack developer assessment project.