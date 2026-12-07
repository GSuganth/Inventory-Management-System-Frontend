# StockFlow Frontend

React + Vite + Material UI SaaS frontend for the StockFlow Inventory and Order Management System.

## Tech Stack

- React 18 + Vite
- Material UI (MUI)
- React Router DOM
- Axios
- React Hook Form + Zod
- Recharts

## Local Development

```bash
cp .env.example .env
npm install
npm run dev
```

Vite serves the app on `http://localhost:5173` and proxies `/api/*` requests to the Spring Boot backend on `http://localhost:8080`.

## Build & Lint

```bash
npm run lint
npm run build
```
