<div align="center">

# 🎟️ EVENTN

### Tunisian Events Platform

**Discover. Connect. Participate.**

A centralized platform for discovering, managing, and participating in events across Tunisia.

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Java](https://img.shields.io/badge/Java-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)
![Maven](https://img.shields.io/badge/Maven-C71A36?style=for-the-badge&logo=apachemaven&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=for-the-badge&logo=mysql&logoColor=white)

</div>

---

## 📖 About the Project

**EVENTN** is a web application that brings Tunisia's event ecosystem together in one place. It makes it easier for users to discover events, access relevant information, and take part in activities, while giving organizers the tools to manage their events.

The platform is built with a **React** frontend, a **Java** backend managed with **Maven**, and a **MySQL** database.

## 🎯 Objectives

- Centralize event information in a single platform
- Make event discovery easier through search and filters
- Simplify event registration and participation
- Provide organizers with a dedicated space to manage events
- Support more interactive and accessible event experiences

## ✨ Features

| Feature | Description |
|---|---|
| 🔎 **Event discovery** | Browse events from a centralized catalogue |
| 🎚️ **Search & filters** | Find events by category, location, date, and price |
| 🗺️ **Interactive map** | Explore event locations geographically |
| 📝 **Reservations** | Register for events through the platform |
| 🎫 **QR-code tickets** | Digital tickets and event check-in |
| 🤝 **Volunteering** | Discover and apply for event-related missions |
| 🧑‍💼 **Organizer management** | Tools for organizers to manage their activities |
| ✅ **Organizer verification** | Trust and reliability through verified organizers |
| ⭐ **Ratings & reviews** | Participants can share feedback |
| 🛡️ **Administration** | Platform moderation and management |

> **Note:** this list describes the platform's scope. Availability may vary while development is in progress.

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React, JavaScript, Vite |
| **Backend** | Java, Maven |
| **Database** | MySQL |
| **Database management** | XAMPP, phpMyAdmin |
| **Dev tools** | Visual Studio Code, IntelliJ IDEA, Git, GitHub |

## 🏗️ Architecture

The repository is split into separate frontend and backend applications:

```text
EVENTN/
├── frontend/        # React application
├── backend/         # Java application and Maven configuration
│   └── pom.xml
├── .gitignore
└── README.md
```

The frontend talks to the backend over HTTP. The backend handles application logic and database operations, and MySQL stores the data.

```text
User
  │
  ▼
React Frontend
  │   HTTP / JSON
  ▼
Java Backend
  │   JDBC
  ▼
MySQL Database
```

## 🚀 Getting Started

Follow these steps to run EVENTN locally.

### Prerequisites

- [Git](https://git-scm.com/)
- [Node.js and npm](https://nodejs.org/)
- JDK 22 (the current Maven configuration targets Java 22)
- [Apache Maven](https://maven.apache.org/)
- [XAMPP](https://www.apachefriends.org/) with MySQL

Check your installations:

```bash
git --version
node --version
npm --version
java -version
mvn -version
```

### 1. Clone the repository

```bash
git clone https://github.com/Tasnim-Saidi/EVENTN.git
cd EVENTN
```

### 2. Set up the database

1. Open the **XAMPP Control Panel**.
2. Start **MySQL** (and **Apache** if you want to use phpMyAdmin).
3. Open [http://localhost/phpmyadmin](http://localhost/phpmyadmin).
4. Create a database for the project (use the name expected by the backend configuration).
5. If the repository contains an SQL schema or dump, import it into this database.

Then configure the backend's database connection with your local MySQL settings:

| Setting | Value |
|---|---|
| Host | `localhost` |
| Port | `3306` |
| Database | your project database name |
| Username | your MySQL username (often `root` with XAMPP) |
| Password | your local MySQL password |

> ⚠️ Never commit real passwords, API keys, or other secrets to GitHub.

### 3. Run the backend

```bash
cd backend
mvn clean install
mvn exec:java
```

The current `pom.xml` sets the main class to:

```text
tn.enicarthage.agregateur_evenements.Main
```

If the backend does not start, check that the JDK version, Maven configuration, database connection, and main class match your local setup.

### 4. Run the frontend

In a second terminal, from the repository root:

```bash
cd frontend
npm install
npm run dev
```

Vite prints the local URL in the terminal (commonly [http://localhost:5173](http://localhost:5173)).

If the frontend uses an environment variable for the backend URL, set it with the variable name the app expects. With Vite, client-side variables use the `VITE_` prefix. Do not put secrets in frontend environment variables.

### 5. Open the application

Open the URL printed by Vite in your browser, and make sure that:

- [x] MySQL is running
- [x] The Java backend is running
- [x] The frontend points to the correct backend URL
- [x] The backend allows requests from the frontend origin (CORS) if they run on different ports

## 🔄 Development Workflow

Run the three parts independently while developing:

| Component | Tool | Typical action |
|---|---|---|
| Database | XAMPP | Start MySQL |
| Backend | IntelliJ IDEA / terminal | Run the Java app with Maven |
| Frontend | Visual Studio Code / terminal | `npm run dev` |

## 🤝 Contributing

Contributions and suggestions are welcome!

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add: your feature"`
4. Push your branch: `git push origin feature/your-feature`
5. Open a Pull Request

---

<div align="center">

**EVENTN — Discover. Connect. Participate.**

</div>
