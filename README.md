# Allo Reservation System

**🚀 Live Deployment:** [https://allo-reservation-sanju.vercel.app](https://allo-reservation-sanju.vercel.app)

A full-stack, real-time inventory and reservation system with a futuristic cyber-glassmorphism design. Built with Next.js 15, React 19, Prisma, PostgreSQL (Supabase), and Upstash Redis.

## Features
- **Real-time Availability**: Instant inventory updates across all clients using Server-Sent Events (SSE) and Redis Pub/Sub.
- **Cyber-Glassmorphism UI**: A stunning, responsive design with glass panels, neon accents, and smooth micro-animations.
- **Distributed Locking**: Redis-backed distributed locks to prevent race conditions during high-concurrency reservations.
- **Auto-Expiration**: Unconfirmed reservations automatically expire after 15 minutes, returning inventory to the pool via Redis keyspace notifications.
- **Robust Database**: PostgreSQL database with Prisma ORM for reliable data persistence.

## Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, Tailwind CSS, Framer Motion
- **Backend**: Next.js API Routes, Prisma
- **Database**: PostgreSQL (Supabase)
- **Caching & Real-time**: Upstash Redis
- **Deployment**: Vercel

## Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/SANJU260904/Allo-Assignment.git
   cd Allo-Assignment
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up Environment Variables**
   Create a `.env` file in the root directory and add your connection strings:
   ```env
   DATABASE_URL="postgresql://<user>:<password>@<host>:<port>/<db>"
   REDIS_URL="rediss://<user>:<password>@<host>:<port>"
   ```

4. **Initialize the Database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Run the Development Server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Endpoints
- `GET /api/products`: List all products
- `POST /api/reservations`: Create a reservation
- `GET /api/reservations/[id]`: Get reservation status
- `POST /api/reservations/[id]/confirm`: Confirm a reservation
- `POST /api/reservations/[id]/release`: Cancel a reservation
