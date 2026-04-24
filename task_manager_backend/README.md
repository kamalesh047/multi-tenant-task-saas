# Task Manager API - Backend

The core API service for the Multi-Tenant Task Management SaaS.

## 🛠 Tech Stack
- **Node.js (Express)**
- **PostgreSQL**
- **JWT** (Stateless authentication)
- **Zod** (Input validation)
- **Swagger** (API Documentation)

## 🏗 Architecture
- **Tenant Isolation Middleware**: Automatically filters database queries based on the JWT `organization_id`.
- **RBAC Matrix**: Permissions enforced via middleware for `admin` and `member` roles.
- **Audit Logs**: Automatic logging of all task mutations in the `task_logs` table.

## 🚀 Development Setup

### Direct Run (Node.js)
1. Install dependencies: `npm install`
2. Set up `.env` (refer to `.env.example`).
3. Run migrations: `psql -U portal -d taskmgr < schema.sql`
4. Start server: `npm start`

### Docker Run
The easiest way is to use the `docker-compose.yml` in the project root:
```bash
docker compose up backend
```

## 📚 API Documentation
Once running, visit:
`http://localhost:5000/api-docs`
