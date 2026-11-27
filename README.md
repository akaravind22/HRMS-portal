# HRMS Portal – Daily Work Log & Approval System

A full-stack, enterprise-grade Human Resource Management System (HRMS) designed for employees to log their daily work activities, submit them for managerial review, and enable HR administrators to manage workforce personnel, projects, and work analytics.

---

## 🚀 Live Services & Ports

- **Frontend Application**: [http://localhost:5173](http://localhost:5173) (Vite + React.js)
- **Backend REST API**: [http://localhost:5000](http://localhost:5000) (Express.js + Node.js)
- **Database**: MySQL 8.0 running on `localhost:3306` (`hrms_db`)

---

## 👥 Demo Accounts for Evaluation

All demo accounts use the standard password: `password123`

| Role | Name | Email | Password | Assigned Manager / Scope |
| :--- | :--- | :--- | :--- | :--- |
| **HR Administrator** | Sarah Jenkins | `hr@hrms.com` | `password123` | Company-wide management |
| **Manager (Lead 1)** | Marcus Vance | `manager@hrms.com` | `password123` | Engineering Team |
| **Manager (Lead 2)** | Elena Rostova | `manager2@hrms.com` | `password123` | Quality Assurance Team |
| **Employee 1** | Alex Rivera | `employee@hrms.com` | `password123` | Direct report to Marcus Vance |
| **Employee 2** | Jane Doe | `jane@hrms.com` | `password123` | Direct report to Marcus Vance |
| **Employee 3** | David Kim | `david@hrms.com` | `password123` | Direct report to Elena Rostova |

> **Tip**: The login page provides one-click quick-fill buttons for HR Admin, Manager, and Employee credentials.

---

## 🛠️ Technology Stack

### Frontend
- **React.js 18** & **Vite 5**
- **React Router DOM v6** (Protected client-side routing & role redirection)
- **Vanilla CSS3** (Custom SaaS design tokens, responsive cards, data tables, and animated badges)
- **Lucide React** (Consistent icon library)
- **Axios** (With JWT Bearer interceptor & auto-logout on token expiration)

### Backend
- **Node.js** & **Express.js** (REST API architecture)
- **MySQL2 with Promises** (Connection pooling & parameterized queries)
- **JWT (JSON Web Tokens)** (Stateless secure authentication)
- **bcryptjs** (Password hashing with salt rounds)
- **CORS & Dotenv**

### Database
- **MySQL 8.0**
- Strictly relational schema with Foreign Keys, Cascades, Indexes, and ACID Transactions.

---

## 📂 Project Architecture

```
d:\intern\
├── backend/
│   ├── config/
│   │   └── db.js                 # MySQL connection pool
│   ├── controllers/
│   │   ├── authController.js     # Login, logout, profile, password
│   │   ├── employeeController.js # CRUD, status toggle, manager assignments
│   │   ├── projectController.js  # Project creation & hour aggregations
│   │   ├── workLogController.js  # Work log draft, submit, resubmit, delete
│   │   ├── approvalController.js # Transactional approve, reject, history
│   │   ├── dashboardController.js# Real calculated statistics for 3 roles
│   │   ├── reportController.js   # Work log reports, employee stats, CSV export
│   │   └── notificationController.js # In-app notifications
│   ├── database/
│   │   └── schema.sql            # Table definitions & relational constraints
│   ├── middleware/
│   │   ├── auth.js               # JWT verification & active account guard
│   │   ├── role.js               # Role-based authorization middleware
│   │   └── errorHandler.js       # Central error handler
│   ├── routes/                   # Modular route mounts
│   ├── utils/
│   │   ├── dbInit.js             # Automatic schema creation & seeding
│   │   ├── jwt.js                # Token signing & verification
│   │   └── helpers.js            # Notification dispatch & query helpers
│   ├── server.js                 # Server entry point
│   ├── .env                      # Environment configuration
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Sidebar.jsx       # Role-aware sidebar navigation
│   │   │   ├── Navbar.jsx        # Notification bell & profile menu
│   │   │   ├── StatCard.jsx      # Metric cards with icons
│   │   │   ├── StatusBadge.jsx   # Status badges (Draft, Pending, Approved, Rejected)
│   │   │   ├── DataTable.jsx     # Reusable table with pagination & empty states
│   │   │   ├── ProtectedRoute.jsx# Role access router guard
│   │   │   ├── Loading.jsx       # SaaS loading spinner
│   │   │   └── Modal.jsx         # Modal dialog with backdrop
│   │   ├── pages/
│   │   │   ├── Login.jsx         # Sign in with demo quick-fill
│   │   │   ├── EmployeeDashboard.jsx # Live employee metrics & hours chart
│   │   │   ├── WorkLogForm.jsx   # Add/Edit draft/Resubmit work log
│   │   │   ├── MyWorkLogs.jsx    # Employee's submissions table & filters
│   │   │   ├── ManagerDashboard.jsx  # Manager team overview & pending review
│   │   │   ├── Approvals.jsx     # Approval decision queue & reject modal
│   │   │   ├── ApprovalHistory.jsx   # Immutable audit trail
│   │   │   ├── HRDashboard.jsx   # Company headcount & approval status
│   │   │   ├── Employees.jsx     # Employee directory & account management
│   │   │   ├── Projects.jsx      # Project creation & hour tracking
│   │   │   ├── Reports.jsx       # Work log reports & real CSV export
│   │   │   └── Profile.jsx       # Name update & password change
│   │   ├── services/             # Axios API services
│   │   ├── context/
│   │   │   ├── AuthContext.jsx   # User session provider
│   │   │   └── ToastContext.jsx  # In-app toast notification system
│   │   ├── layouts/
│   │   │   └── DashboardLayout.jsx
│   │   ├── App.jsx               # Router setup
│   │   ├── main.jsx              # React DOM entry
│   │   └── index.css             # Enterprise light SaaS theme CSS
│   ├── package.json
│   ├── vite.config.js
│   └── .env
│
├── database/
│   └── schema.sql                # Standalone database schema
├── test_e2e.js                   # Automated end-to-end test suite
└── README.md
```

---

## ⚡ Installation & Setup Instructions

### 1. Prerequisites
- **Node.js** v18+ (tested on Node v22)
- **MySQL Server 8.0+** running on `localhost:3306`

### 2. Configure Backend Environment
Navigate to `d:\intern\backend`:
```powershell
cd d:\intern\backend
```
Edit `.env` (or copy `.env.example`):
```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=hrms_db
DB_PORT=3306
JWT_SECRET=hrms_super_secure_secret_key_2026_jwt_token
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:5173
```

### 3. Initialize & Seed Database
Run the automated schema and seeding script:
```powershell
npm run db:init
```
This automatically:
- Creates the `hrms_db` database if not present.
- Creates all 5 tables (`users`, `projects`, `work_logs`, `approvals`, `notifications`) with foreign key constraints.
- Seeds demo users (HR admin, managers, employees) with bcrypt passwords.
- Seeds projects, realistic work logs across dates, and approval decisions.

### 4. Run the Backend Server
```powershell
npm start
# Server starts on http://localhost:5000
```

### 5. Run the Frontend Client
In a new terminal:
```powershell
cd d:\intern\frontend
npm install
npm run dev
# Frontend runs on http://localhost:5173
```

---

## 🧪 Automated End-to-End Verification

To verify that the complete system is fully functioning, run the automated test suite:
```powershell
node d:\intern\test_e2e.js
```
The test runner validates:
1. Backend health check endpoint
2. Invalid login rejection & valid authentication for Employee, Manager, and HR Admin
3. Draft creation, draft updating, and submission
4. Security rule: Block modifications while a log is Pending
5. Live calculated dashboard metrics
6. Manager approval workflow with database transaction & notification
7. Security rule: Block modifications once Approved
8. Security rule: Rejection requires mandatory reason
9. Manager rejection workflow with notification
10. Employee rejected log resubmission
11. Immutable approval history audit trail
12. HR Admin employee creation, deactivation, and reactivation
13. HR Admin project creation
14. Reports aggregation & actual CSV export generation

---

## 📖 Complete REST API Documentation

### Authentication (`/api/auth`)
- `POST /api/auth/login` - Authenticate user, returns JWT and user payload
- `POST /api/auth/logout` - Invalidate session
- `GET /api/auth/me` - Fetch authenticated user profile
- `PUT /api/auth/profile` - Update user full name
- `PUT /api/auth/password` - Change user password (validates current password)

### Work Logs (`/api/worklogs`)
- `POST /api/worklogs` - Create a work log (Draft or Submit immediately)
- `GET /api/worklogs` - Paginated and filtered work logs (Employee sees own; Manager sees team; HR sees all)
- `GET /api/worklogs/:id` - Fetch single log with decision history
- `PUT /api/worklogs/:id` - Edit Draft or Rejected work log
- `DELETE /api/worklogs/:id` - Delete Draft work log only
- `POST /api/worklogs/:id/submit` - Transition Draft to Pending
- `POST /api/worklogs/:id/resubmit` - Resubmit Rejected work log

### Approvals (`/api/approvals`)
- `GET /api/approvals/pending` - Pending submissions awaiting manager review
- `POST /api/approvals/:id/approve` - Approve log with optional comments (ACID transaction)
- `POST /api/approvals/:id/reject` - Reject log with **mandatory reason** (ACID transaction)
- `GET /api/approvals/history` - Comprehensive decision audit trail

### Employees (`/api/employees`)
- `GET /api/employees` - List employees with department & manager filters
- `GET /api/employees/:id` - Fetch single employee
- `POST /api/employees` - HR Admin creates employee account
- `PUT /api/employees/:id` - HR Admin updates employee, role, or manager
- `PATCH /api/employees/:id/status` - HR Admin toggles active/inactive status

### Projects (`/api/projects`)
- `GET /api/projects` - List all projects with total logged hours
- `POST /api/projects` - HR Admin creates project
- `PUT /api/projects/:id` - HR Admin updates project

### Dashboard (`/api/dashboard`)
- `GET /api/dashboard/employee` - Real employee statistics & 7-day weekly hours
- `GET /api/dashboard/manager` - Real manager team statistics & pending queues
- `GET /api/dashboard/hr` - Real company-wide headcount & department breakdown

### Reports (`/api/reports`)
- `GET /api/reports/worklogs` - Filtered work logs report
- `GET /api/reports/employee` - Employee hours breakdown
- `GET /api/reports/summary` - Status, category, and project hour distributions
- `GET /api/reports/export` - Direct CSV stream export

### Notifications (`/api/notifications`)
- `GET /api/notifications` - In-app notification list & unread count
- `PATCH /api/notifications/:id/read` - Mark single notification as read
- `PATCH /api/notifications/read-all` - Mark all notifications as read

---

## 🔒 Business Rules & Security Enforcements

1. **Role-Based Access Control**: Public registration is disabled. Only HR Administrators can create employee accounts and assign roles (`employee`, `manager`, `hr_admin`).
2. **Draft Editing**: Employees can edit and delete `Draft` work logs freely.
3. **Immutability of Submitted Logs**: Once a log is `Pending` or `Approved`, employees cannot alter or delete it.
4. **Manager Scoping**: Managers can only review and approve/reject logs of employees directly assigned to them.
5. **Conflict of Interest Prevention**: Managers **cannot** approve their own work logs.
6. **Mandatory Rejection Reasons**: Any rejection without an explanatory reason is blocked by backend validation (HTTP 400).
7. **Audit Trail**: Every approval and rejection action creates an immutable record in the `approvals` table.
8. **Resubmission Flow**: Rejected logs can be revised by the employee and resubmitted, resetting the approval status to `Pending` and notifying the manager.
