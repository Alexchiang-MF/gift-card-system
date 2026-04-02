# Gift Card Management System

A self-hosted gift card inventory management system supporting barcode scanning, order allocation, inventory reporting, shipping labels, and postal reports.

![Python](https://img.shields.io/badge/Python-3.11-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green)
![React](https://img.shields.io/badge/React-18-61dafb)
![License](https://img.shields.io/badge/license-MIT-brightgreen)

## Features

| Module | Description |
|--------|-------------|
| Receiving | Barcode scanning, bulk import, duplicate detection, XLSX export |
| Allocation | Order import, automatic serial assignment, audit, inventory deduction |
| Inventory Report | Monthly query, inventory summary, serial range, alert thresholds |
| Daily Report | Daily audited order details |
| Shipping Labels | XLSX quick export |
| Postal Report | Post office report with auto-coded calculations |
| Document Upload | PDF upload / overwrite / delete management |

## Requirements

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) — the only requirement for the quickstart path

## Quickstart (Docker)

```bash
git clone https://github.com/YOUR_USERNAME/gift-card-system.git
cd gift-card-system
cp .env.example .env
docker compose up -d
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:8000/api |
| Swagger UI (interactive) | http://localhost:8000/docs |
| Static API Reference | [docs/api.html](docs/api.html) |

> **Default credentials** (defined in `docker-compose.yml`):
> DB user `giftcard`, password `giftcard123`. Change these before any internet-facing deployment.

## Local Development (without Docker)

**Prerequisites:** Python 3.11+, Node.js 20+, PostgreSQL 16, Redis 7

```bash
# Start only the database services
docker compose up -d db redis

# Backend
cd backend
pip install -r requirements.txt
cp ../.env.example ../.env   # edit DATABASE_URL if needed
uvicorn app.main:socket_app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

## Database

| Mode | DATABASE_URL | Use case |
|------|-------------|----------|
| SQLite (default) | `sqlite+aiosqlite:///./giftcard_data.db` | Single-user, no extra setup |
| PostgreSQL | `postgresql+asyncpg://user:pass@host:5432/db` | Multi-user, production |

Set `DATABASE_URL` in your `.env` file. The Docker Compose setup uses PostgreSQL.

## Barcode Format

| Position | Description |
|----------|-------------|
| 1 | Ignored |
| 2–5 | Denomination code (`0050` / `0100` / `0200` / `0500` / `1000`) |
| 6–15 | Sort sequence number |
| 16 | Ignored |

Denomination mapping: `0050`→$50, `0100`→$100, `0200`→$200, `0500`→$500, `1000`→$1000

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, Zustand, Socket.IO client
- **Backend:** Python 3.11, FastAPI, SQLAlchemy 2 (async), python-socketio, Uvicorn
- **Database:** SQLite (default) or PostgreSQL 16
- **Realtime:** Redis 7 + Socket.IO

## API Documentation

A static offline-viewable API reference is included at [`docs/api.html`](docs/api.html).
Open it in any browser — no running server required.

Interactive Swagger UI is available at `http://localhost:8000/docs` when the system is running.

## License

MIT

---

## 中文說明

這是一個自架式禮物卡庫存管理系統，支援條碼入庫、訂單配號、庫存報表、出貨標籤與郵局寄件報表等功能。

使用 Docker Desktop 即可一鍵啟動：

```bash
git clone https://github.com/YOUR_USERNAME/gift-card-system.git
cd gift-card-system
cp .env.example .env
docker compose up -d
```

啟動後開啟 http://localhost:5173 即可使用。
