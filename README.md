# Personal Timeline Application - Final Project

* **Student Name:** Madhu Chandrika Balram
* **Course:** Web Development Final Project
* **Demo Video:** https://drive.google.com/file/d/1nLYiYcBVmLTMeu_ZU7y0TixJnGnw1P2A/view?usp=sharing

---

## Project Overview
This Full-Stack application serves as a persistent digital journal. It combines manual memory tracking (with rich content and images) with automated data synchronization from external platforms (GitHub, Todoist, Notion).

The project demonstrates mastery of **.NET 8 Minimal APIs**, **Entity Framework Core**, **React + TypeScript**, and **OAuth 2.0 Security**.

---

## Project Dependencies & Build Commands
The following commands outline the exact dependencies used to construct the project environment.

### Backend Dependencies (.NET 8)
Core libraries for SQLite storage, Google Authentication, and Swagger documentation.
```bash
cd backend
dotnet add package Microsoft.EntityFrameworkCore.Sqlite
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
dotnet add package Microsoft.AspNetCore.Authentication.Google
dotnet add package Swashbuckle.AspNetCore
````

### 2\. Database Migration Setup

Entity Framework Core tooling used to generate the initial schema.

```bash
dotnet tool install --global dotnet-ef
dotnet ef migrations add InitialCreate
dotnet ef database update
```

### 3\. Frontend Dependencies (React/Vite)

Libraries for client-side routing, API requests, and JWT handling.

```bash
cd frontend
npm install react-router-dom axios jwt-decode
npm install -D @types/jwt-decode
```

-----

## Prerequisites

To run this application from a clean clone, the following must be installed:

1.  **.NET 8.0 SDK** (Required for Backend build)
2.  **Node.js v18+** (Required for Frontend runtime)
3.  **Git** (For cloning the repository)

-----

## Installation & Execution Instructions

### Step 1: Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd <YOUR_PROJECT_FOLDER>
```

### Step 2: Backend Setup & Configuration

The backend manages the database and API logic.

**1. Configuration (`appsettings.json`)**
The backend requires a configuration file with the following structure in the `backend/` directory:

```json
{
  "ConnectionStrings": {
    "Default": "Data Source=timeline.db"
  },
  "Jwt": {
    "Issuer": "timeline.local",
    "Audience": "timeline.web",
    "Key": "CHANGE_ME_TO_A_LONG_RANDOM_SECRET_STRING"
  },
  "GoogleOAuth": {
    "ClientId": "YOUR_GOOGLE_CLIENT_ID",
    "ClientSecret": "YOUR_GOOGLE_CLIENT_SECRET"
  },
  "AllowedHosts": "*"
}
```

**2. Restore & Run**

```bash
cd backend
dotnet restore
dotnet run
```

  * **Database:** The SQLite database (`timeline.db`) is created automatically on startup.
  * **Port:** Server listens on `http://localhost:5275`.

### Step 3: Frontend Setup

Open a **new** terminal window.

```bash
cd frontend
npm install
npm run dev
```

  * **Port:** Application available at `http://localhost:5173`.

-----

## Feature Verification Guide

### 1\. Authentication (OAuth)

  * **Test:** Open `http://localhost:5173` and click **"Continue with Google"**.
  * **Result:** Redirects to Google, authenticates, and loads the Dashboard. User profile is saved to the database.

### 2\. Personal Timeline (CRUD)

  * **Test:** Navigate to **Timeline** -\> **Add Entry**.
  * **Features:** Create an entry with a Title, Description, Date, and **Image Upload**.
  * **Verification:** The entry persists in the database and appears in the list view.

### 3\. Third-Party Integrations

  * **Requirements:** 3 Working Integrations (GitHub, Todoist, Notion).
  * **Test:**
    1.  Go to **Settings**.
    2.  Enter a Personal Access Token for **GitHub** (or Todoist).
    3.  Click **Connect** -\> **Sync Now**.
    4.  Go to **Timeline** to view synchronized activities (e.g., "PushEvent").

-----

## API Documentation (Swagger)

The backend exposes a full OpenAPI v3 specification.

1.  **Access:** Visit `http://localhost:5275/swagger` while the backend is running.
2.  **Authorization:** API endpoints are protected. To test them:
      * Login via the Frontend.
      * Copy token from Browser Console: `localStorage.getItem("auth_token")`.
      * In Swagger, click **Authorize** and enter: `Bearer <YOUR_TOKEN>`.

-----

## Project Structure

```
/backend
  ├── /Controllers      # API Route Definitions
  ├── /Data             # AppDbContext & Migrations
  ├── /Models           # User, TimelineEntry, ApiConnection Entities
  ├── /Services         # ThirdPartyApiService.cs (Sync Logic)
  └── Program.cs        # App Configuration & Middleware

/frontend
  ├── /src/components   # UI Components (Auth, Timeline, Layout)
  ├── /src/context      # AuthContext & Global State
  ├── /src/hooks        # Custom Data Hooks
  └── /src/pages        # Application Views
```

```
```