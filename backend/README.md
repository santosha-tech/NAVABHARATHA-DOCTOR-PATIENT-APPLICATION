# TokensBoy Backend

TokensBoy Backend is a robust Node.js application built with Express and MSSQL, designed to power the TokensBoy medical appointment scheduling system. It manages doctor profiles, patient bookings, slot generation, and real-time notifications.

## Table of Contents

- [Features](#features)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)

## Features

- **Doctor Management:** Registration, profile updates, and schedule settings.
- **Patient Management:** Profile management and saved guest patients.
- **Appointment Scheduling:** Intelligent slot generation and token booking system.
- **Queue Management:** Real-time tracking of patient queue status.
- **Notifications:** Comprehensive notification system for both doctors and patients.
- **Database:** Integration with MSSQL (Azure SQL Database support).

## Prerequisites

Before you begin, ensure you have met the following requirements:

- **Node.js**: v14 or higher recommended.
- **SQL Server**: A running instance of MSSQL (Local or Azure SQL).
- **npm**: Node Package Manager.

## Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd tokensboy-backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

## Configuration

Create a `.env` file in the root directory of the project to configure your environment variables.

**Example `.env` file:**

```env
# Database Configuration
DB_USER=your_db_username
DB_PASSWORD=your_db_password
DB_SERVER=your_db_server_address
DB_NAME=your_database_name

# Server Configuration
PORT=4000
NODE_ENV=development # Set to 'production' for production environment
```

> **Note:** Ensure strict firewall rules are configured if connecting to an Azure SQL Database.

## Running the Application

To start the server in development mode:

```bash
npm start
```

The server will start on port `4000` (or the port specified in your `.env` file).

## API Documentation

All API endpoints are prefixed with `/api`.

### Common Endpoints

- **GET** `/api/version` - Check API version and server status.

### Doctor Endpoints

- **POST** `/api/doctor/login` - Doctor authentication.
- **POST** `/api/doctor/register-clinic` - Register a new clinic/doctor.
- **GET** `/api/doctors/profile/:userId` - Fetch doctor profile.
- **GET** `/api/queue-status/:doctorId` - Get current queue status.

*(Explore `server.js` for a complete list of endpoints)*

## License

[Add License Information Here]
