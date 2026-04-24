# Multi-Tenant Task Management SaaS

A full-stack, production-ready Task Management system designed for multi-user organizations. Built with a focus on strict tenant isolation, secure authentication, and scalable architecture.

## 🚀 Project Overview

This platform allows organizations to manage team tasks in a secure, isolated environment. Each organization (tenant) has its own private space, ensuring data security and privacy. Administrators can manage team members and oversee the entire task lifecycle.

### Key Features
- **Multi-Tenancy**: Complete data isolation between organizations via shared-database, shared-schema architecture.
- **Role-Based Access Control (RBAC)**: Manage `admin` and `member` roles with granular permission levels.
- **Tenant Isolation**: Middleware-level enforcement ensures users can only access their organization's data.
- **Audit Logging**: Comprehensive activity tracking for task creation, updates, and deletions.
- **Modern UI**: Responsive, high-performance interface built with Next.js and Tailwind CSS.
- **Developer First**: Fully containerized with Docker for consistent development and deployment environments.

---

## 🛠 Tech Stack

### Backend
- **Core**: Node.js, Express.js
- **Database**: PostgreSQL
- **Security**: JWT (JsonWebToken), Bcrypt (Password Hashing)
- **Validation**: Zod (Schema-based validation)
- **Documentation**: Swagger/OpenAPI

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS
- **API Communication**: Native Fetch with custom middleware for Auth-injection

### DevOps
- **Containerization**: Docker, Docker Compose
- **Environment**: WSL2 (Ubuntu 22.04)

---

## 🏗 Architecture

The system utilizes a **Shared Database / Shared Schema** approach. Every record in the database (`users`, `tasks`, `task_logs`) is tagged with an `organization_id`. 

1. **Authentication Layer**: Users provide email/password and receive a JWT.
2. **Identification**: The JWT encodes the user's `user_id`, `role`, and `organization_id`.
3. **Isolation Layer**: Backend middleware intercepts every request, extracts the `organization_id` from the JWT, and enforces that ID on all database queries. This prevents "ID guessing" attacks and cross-tenant data leaks.

---

## ⚙️ Setup & Installation

### Prerequisites
- **Docker Desktop** installed and running.
- **WSL2** (for Windows users) enabled for Ubuntu.

### Quick Start (Docker)
1. **Clone the repository** (or navigate to the project root).
2. **Launch the environment**:
   ```bash
   docker compose up --build
   ```
3. **Open the Frontend**:
   Navigate to [http://localhost:3000/register](http://localhost:3000/register)

---

## 📖 Demo Flow

1. **Register**: Create a new organization and your first admin user on the `/register` page.
2. **Login**: Sign in with your credentials to reach the Dashboard.
3. **Task Management**:
   - Create a task with a title and description.
   - Observe the live update in your task list.
   - Delete tasks to test the audit logging flow.
4. **Backend Docs**: Visit [http://localhost:5000/api-docs](http://localhost:5000/api-docs) to see the fully documented API.


## 📂 Project Structure

- `task_manager_backend/`: Express API and PostgreSQL models.
- `task_manager_frontend/`: Next.js application and UI components.
- `schema.sql`: Database initialization script.
- `docker-compose.yml`: Full-stack orchestration.
