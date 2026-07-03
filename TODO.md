# Login System Implementation Plan

## Information Gathered
- Current project: Agentic Municipal Resolver with AI complaint classification
- Backend: Express.js with file-based JSON storage
- Frontend: Single-page vanilla JS application
- Complaints already have `department.dept` field auto-assigned by AI
- No authentication system exists currently

## Plan

### Step 1: Install Dependencies
- Add `bcryptjs` and `jsonwebtoken` to backend/package.json
- Run npm install

### Step 2: Create Auth Controller
- File: `backend/controllers/authController.js`
- Functions: register, login, getProfile
- Support roles: 'user' and 'department'
- Department users have a `department` field matching AI department names

### Step 3: Create Auth Middleware
- File: `backend/middleware/auth.js`
- JWT verification
- Role-based access control

### Step 4: Create Users Data Store
- File: `backend/data/users.json`
- Pre-populate with sample department accounts

### Step 5: Update Complaint Controller
- Link complaints to `userId` on submit
- Filter complaints by department for department users
- Filter complaints by userId for regular users
- Add endpoint to get "my complaints"

### Step 6: Update Routes
- Add auth routes: POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
- Protect complaint routes with auth middleware
- Add GET /api/my-complaints endpoint

### Step 7: Update Server
- Include auth routes

### Step 8: Update Frontend
- Add login/register modal/page
- Add auth state management (token storage)
- Show different views based on role:
  - User: sees their own complaints + submit form
  - Department: sees complaints assigned to their department
- Update navbar to show login/logout buttons
- Add user profile display

### Step 9: Test
- Register user, submit complaint
- Login as department, view assigned complaints
- Verify email forwarding still works

## Dependent Files
- `backend/package.json`
- `backend/server.js`
- `backend/controllers/complaintController.js`
- `backend/routes/complaintRoutes.js`
- `frontend/index.html`
- `frontend/script.js`
- `frontend/style.css`

## New Files
- `backend/controllers/authController.js`
- `backend/middleware/auth.js`
- `backend/data/users.json`

