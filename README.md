EVENTN — Tunisian Events Platform
<p align="center">
  <strong>A centralized platform for discovering, managing, and participating in events across Tunisia.</strong>
</p><p align="center">
  <em>React · Java · Maven · MySQL</em>
</p>About the Project
EVENTN is a web application designed to bring Tunisia's event ecosystem together in one place. It aims to make it easier for users to discover events, access relevant information, and participate in activities, while providing organizers with tools to manage their events.

The platform is being developed with a React frontend, a Java backend managed with Maven, and a MySQL database.
Objectives
- Centralize event information in a single platform.
- Make event discovery easier through search and filters.
- Simplify the event registration and participation process.
- Provide organizers with a dedicated space to manage events.
- Support more interactive and accessible event experiences.
Main Features
The platform's planned and developed feature set includes:
- Event discovery: browse events from a centralized catalogue.
- Search and filters: find events by category, location, date, and price.
- Interactive map: explore event locations geographically.
- Reservations: register for events through the platform.
- QR-code tickets: support digital tickets and event check-in.
- Volunteering opportunities: discover and apply for event-related missions.
- Organizer management: provide event organizers with tools to manage their activities.
- Organizer verification: support trust and reliability through organizer verification.
- Ratings and reviews: allow participants to share feedback.
- Administration: support platform moderation and management.
Note: The feature list describes the platform's scope. Availability may vary while development is in progress.

Technology Stack
Part	Technologies
Frontend	React, JavaScript, Vite
Backend	Java, Maven
Database	MySQL
Database management	XAMPP, phpMyAdmin
Development tools	Visual Studio Code, IntelliJ IDEA, Git, GitHub


Project Architecture
The repository is organized into separate frontend and backend applications:
EVENTN/
├── frontend/          # React application
├── backend/           # Java application and Maven configuration
│   └── pom.xml
├── .gitignore
└── README.md
The frontend communicates with the backend through HTTP requests. The backend handles application logic and database operations, while MySQL stores the application's data.
User
  |
  v
React Frontend
  |
  | HTTP / JSON
  v
Java Backend
  |
  | JDBC
  v
MySQL Database
Getting Started
Follow these instructions to run EVENTN locally.
Prerequisites
Install the following tools before starting:
- Git
- Node.js and npm
- JDK 22 (the current Maven configuration targets Java 22)
- Apache Maven
- XAMPP with MySQL
Check your installations:
git --version
node --version
npm --version
java -version
mvn -version
1. Clone the Repository
git clone https://github.com/Tasnim-Saidi/EVENTN.git
cd EVENTN
2. Set Up the Database
1. Open the XAMPP Control Panel.
2. Start MySQL. Start Apache if you want to use phpMyAdmin.
3. Open http://localhost/phpmyadmin.
4. Create a database for the project (use the database name expected by the backend configuration).
5. If the repository contains an SQL schema or database dump, import it into this database.
Configure the backend's database connection with your local MySQL settings:
- Host: localhost
- Port: 3306
- Database: your project database name
- Username: your MySQL username (often root in a local XAMPP setup)
- Password: your local MySQL password
Do not commit real passwords, API keys, or other secrets to GitHub.
3. Run the Backend
Open a terminal in the backend directory:
cd backend
Build the project and resolve Maven dependencies:
mvn clean install
Run the application using the Maven exec configuration:
mvn exec:java
The current pom.xml configures the main class as:
tn.enicarthage.agregateur_evenements.Main
If the backend does not start, check that the JDK version, Maven configuration, database connection, and main class match your local project.
4. Run the Frontend
Open a second terminal in the repository root, then run:
cd frontend
npm install
npm run dev
Vite will display the local development URL in the terminal (commonly http://localhost:5173).

If the frontend uses an environment variable for the backend URL, configure it using the variable name expected by the application. For Vite, client-side environment variables generally use the VITE_ prefix. Do not put secrets in frontend environment variables.
5. Open the Application
Open the local URL printed by Vite in your browser.

Make sure that:
- MySQL is running.
- The Java backend is running.
- The frontend points to the correct backend URL.
- The backend allows requests from the frontend origin (CORS), if the two run on different ports.
Development Workflow
Run the three parts independently during development:
Component	Tool	Typical action
Database	XAMPP	Start MySQL
Backend	IntelliJ IDEA / terminal	Run the Java application with Maven
Frontend	Visual Studio Code / terminal	Run npm run dev


Repository
GitHub: https://github.com/Tasnim-Saidi/EVENTN
Contributing
Contributions and suggestions are welcome.
1. Fork the repository.
2. Create a feature branch: git checkout -b feature/your-feature.
3. Commit your changes: git commit -m "Add: your feature".
4. Push your branch: git push origin feature/your-feature.
5. Open a Pull Request.
Authors
Developed as a project focused on improving event discovery and participation in Tunisia.
<p align="center">
  <strong>EVENTN — Discover. Connect. Participate.</strong>
</p>
