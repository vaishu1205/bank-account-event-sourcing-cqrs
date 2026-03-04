# Bank Account Management API

A fully functional bank account management REST API built using Event Sourcing and CQRS (Command Query Responsibility Segregation) architectural patterns.

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **Containerization**: Docker & Docker Compose

## Architecture

This project implements two key architectural patterns:

- **Event Sourcing**: All state changes are stored as immutable events in the event store. The current state is derived by replaying these events.
- **CQRS**: Write operations (commands) and read operations (queries) are separated. Commands write to the event store, while queries read from optimized projection tables.

## Project Structure

```
bank-api/
├── src/
│   ├── aggregates/       # Domain aggregate and state reconstruction
│   ├── commands/         # Command handlers (write side)
│   ├── queries/          # Query handlers (read side)
│   ├── projections/      # Event projectors for read models
│   ├── routes/           # Express route handlers
│   ├── db/               # Database connection, event store, snapshot store
│   └── index.ts          # Application entry point
├── seeds/                # SQL schema and seed files
├── Dockerfile
├── docker-compose.yml
├── .env.example
└── submission.json
```

## Setup Instructions

### Prerequisites

- Docker Desktop installed and running
- Git

### Steps

1. Clone the repository
2. Copy `.env.example` to `.env`
3. Run the following command:

```bash
docker-compose up --build
```

The API will be available at `http://localhost:8080`

## Environment Variables

| Variable     | Description                       |
| ------------ | --------------------------------- |
| API_PORT     | Port the server listens on        |
| DATABASE_URL | Full PostgreSQL connection string |
| DB_USER      | Database username                 |
| DB_PASSWORD  | Database password                 |
| DB_NAME      | Database name                     |

## API Endpoints

### Command Endpoints

| Method | Endpoint                          | Description          |
| ------ | --------------------------------- | -------------------- |
| POST   | /api/accounts                     | Create a new account |
| POST   | /api/accounts/:accountId/deposit  | Deposit money        |
| POST   | /api/accounts/:accountId/withdraw | Withdraw money       |
| POST   | /api/accounts/:accountId/close    | Close an account     |

### Query Endpoints

| Method | Endpoint                                       | Description                |
| ------ | ---------------------------------------------- | -------------------------- |
| GET    | /api/accounts/:accountId                       | Get account summary        |
| GET    | /api/accounts/:accountId/events                | Get full event stream      |
| GET    | /api/accounts/:accountId/balance-at/:timestamp | Time-travel query          |
| GET    | /api/accounts/:accountId/transactions          | Get paginated transactions |

### Projection Endpoints

| Method | Endpoint                 | Description             |
| ------ | ------------------------ | ----------------------- |
| POST   | /api/projections/rebuild | Rebuild all projections |
| GET    | /api/projections/status  | Get projection status   |

### Health Check

| Method | Endpoint | Description  |
| ------ | -------- | ------------ |
| GET    | /health  | Health check |

## Key Features

- **Event Sourcing**: Full immutable audit log of all account changes
- **CQRS**: Separated read and write models for scalability
- **Snapshotting**: Automatic snapshots every 50 events for performance
- **Time-travel Queries**: Reconstruct account state at any point in time
- **Idempotent Commands**: Duplicate transaction IDs are safely ignored
- **Projection Rebuild**: Full rebuild of read models from event history
