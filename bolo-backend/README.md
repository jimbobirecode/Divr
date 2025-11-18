# BOLO Marketplace Backend MVP

A production-ready REST API backend for the BOLO (Be On the Look Out) marketplace, connecting seekers who are looking for rare items with hunters who can find them.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **ORM**: Drizzle ORM
- **Database**: Neon PostgreSQL
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Zod
- **Password Hashing**: bcryptjs

## Features

- User authentication and authorization (JWT)
- Three user types: Seekers, Hunters, and Admins
- CRUD operations for BOLOs (Be On the Look Out listings)
- Offer management system
- User profiles with statistics
- Admin dashboard with platform statistics
- Full input validation with Zod
- Type-safe database operations with Drizzle ORM

## Installation

### Prerequisites

- Node.js 18+ installed
- A Neon PostgreSQL database (or any PostgreSQL database)

### Setup

1. Clone the repository:
```bash
cd bolo-backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file based on `.env.example`:
```bash
cp .env.example .env
```

4. Configure your environment variables in `.env`:
```env
DATABASE_URL=postgresql://user:password@host/database?sslmode=require
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
PORT=3000
NODE_ENV=development
```

5. Push the database schema:
```bash
npm run db:push
```

6. Seed the database with sample data:
```bash
npm run db:seed
```

7. Start the development server:
```bash
npm run dev
```

The server will start on `http://localhost:3000`

## Database Schema

### Users Table
- `id` - Serial primary key
- `email` - Text, unique
- `password` - Text (hashed)
- `name` - Text
- `userType` - Enum: 'seeker' | 'hunter' | 'admin'
- `verified` - Boolean, default false
- `bio` - Text (optional)
- `avatar` - Text (optional)
- `createdAt` - Timestamp

### BOLOs Table
- `id` - Serial primary key
- `userId` - Integer, foreign key to users
- `title` - Text
- `description` - Text
- `category` - Text
- `minPrice` - Integer
- `maxPrice` - Integer
- `deadline` - Timestamp (optional)
- `status` - Enum: 'active' | 'completed' | 'cancelled'
- `createdAt` - Timestamp

### Offers Table
- `id` - Serial primary key
- `boloId` - Integer, foreign key to bolos
- `hunterId` - Integer, foreign key to users
- `fee` - Integer
- `message` - Text
- `status` - Enum: 'pending' | 'accepted' | 'rejected' | 'completed'
- `createdAt` - Timestamp

### Messages Table
- `id` - Serial primary key
- `boloId` - Integer, foreign key to bolos
- `senderId` - Integer, foreign key to users
- `receiverId` - Integer, foreign key to users
- `content` - Text
- `createdAt` - Timestamp

## Seeded Test Accounts

After running `npm run db:seed`, you can use these accounts:

### Admin
- Email: `admin@bolo.com`
- Password: `Admin123!`

### Seekers
- Email: `seeker1@bolo.com` | Password: `Seeker123!`
- Email: `seeker2@bolo.com` | Password: `Seeker123!`

### Hunters
- Email: `hunter1@bolo.com` | Password: `Hunter123!`
- Email: `hunter2@bolo.com` | Password: `Hunter123!`
- Email: `hunter3@bolo.com` | Password: `Hunter123!`

## API Documentation

All API endpoints are prefixed with `/api`.

### Authentication

#### Register a new user
```bash
POST /api/auth/register

curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newuser@example.com",
    "password": "Password123!",
    "name": "John Doe",
    "userType": "hunter",
    "bio": "Professional item finder"
  }'

Response:
{
  "user": {
    "id": 1,
    "email": "newuser@example.com",
    "name": "John Doe",
    "userType": "hunter",
    "verified": false,
    ...
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Login
```bash
POST /api/auth/login

curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "hunter1@bolo.com",
    "password": "Hunter123!"
  }'

Response:
{
  "user": { ... },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Get current user
```bash
GET /api/auth/me
Authorization: Bearer <token>

curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

Response:
{
  "user": { ... }
}
```

### BOLOs

#### List BOLOs (with filters)
```bash
GET /api/bolos?category=Electronics&search=nintendo&page=1&limit=10&status=active

curl "http://localhost:3000/api/bolos?category=Electronics&page=1&limit=10"

Response:
{
  "bolos": [
    {
      "id": 1,
      "title": "...",
      "description": "...",
      "category": "Electronics",
      "minPrice": 500,
      "maxPrice": 1500,
      "offerCount": 3,
      ...
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

#### Get single BOLO
```bash
GET /api/bolos/:id

curl http://localhost:3000/api/bolos/1

Response:
{
  "bolo": {
    "id": 1,
    "title": "...",
    "offerCount": 3,
    ...
  }
}
```

#### Create BOLO (Seekers only)
```bash
POST /api/bolos
Authorization: Bearer <token>

curl -X POST http://localhost:3000/api/bolos \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Rare Vintage Camera",
    "description": "Looking for a Leica M3 camera from 1954 in working condition",
    "category": "Photography",
    "minPrice": 2000,
    "maxPrice": 5000,
    "deadline": "2025-12-31T23:59:59.000Z"
  }'

Response:
{
  "bolo": { ... }
}
```

#### Update BOLO (Owner only)
```bash
PATCH /api/bolos/:id
Authorization: Bearer <token>

curl -X PATCH http://localhost:3000/api/bolos/1 \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed"
  }'

Response:
{
  "bolo": { ... }
}
```

#### Delete BOLO (Owner only)
```bash
DELETE /api/bolos/:id
Authorization: Bearer <token>

curl -X DELETE http://localhost:3000/api/bolos/1 \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

Response:
{
  "message": "BOLO deleted successfully"
}
```

### Offers

#### Get offers for a BOLO (BOLO owner only)
```bash
GET /api/bolos/:boloId/offers
Authorization: Bearer <token>

curl http://localhost:3000/api/bolos/1/offers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

Response:
{
  "offers": [ ... ]
}
```

#### Create offer (Hunters only)
```bash
POST /api/bolos/:boloId/offers
Authorization: Bearer <token>

curl -X POST http://localhost:3000/api/bolos/1/offers \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "fee": 3000,
    "message": "I can find this item within 2 weeks. I have connections with vintage camera dealers."
  }'

Response:
{
  "offer": { ... }
}
```

#### Accept offer (BOLO owner only)
```bash
PATCH /api/offers/:id/accept
Authorization: Bearer <token>

curl -X PATCH http://localhost:3000/api/offers/1/accept \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

Response:
{
  "offer": { ... }
}
```

#### Reject offer (BOLO owner only)
```bash
PATCH /api/offers/:id/reject
Authorization: Bearer <token>

curl -X PATCH http://localhost:3000/api/offers/1/reject \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"

Response:
{
  "offer": { ... }
}
```

### Users

#### Get user profile with stats
```bash
GET /api/users/:id

curl http://localhost:3000/api/users/1

Response:
{
  "user": {
    "id": 1,
    "email": "hunter1@bolo.com",
    "name": "Mike Hunter",
    "userType": "hunter",
    "verified": true,
    ...
  },
  "stats": {
    "totalOffers": 10,
    "completedFinds": 8,
    "successRate": 80
  }
}
```

#### List verified hunters
```bash
GET /api/users?page=1&limit=10

curl "http://localhost:3000/api/users?page=1&limit=10"

Response:
{
  "hunters": [
    {
      "id": 1,
      "name": "Mike Hunter",
      "completedFinds": 8,
      "successRate": 80,
      ...
    }
  ]
}
```

#### Update own profile
```bash
PATCH /api/users/me
Authorization: Bearer <token>

curl -X PATCH http://localhost:3000/api/users/me \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Updated Name",
    "bio": "Updated bio",
    "avatar": "https://example.com/avatar.jpg"
  }'

Response:
{
  "user": { ... }
}
```

### Admin Routes (Admin only)

All admin routes require authentication with an admin account.

#### List all users
```bash
GET /api/admin/users?page=1&limit=20&userType=hunter
Authorization: Bearer <token>

curl "http://localhost:3000/api/admin/users?page=1&limit=20" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

Response:
{
  "users": [ ... ],
  "pagination": { ... }
}
```

#### Verify a user
```bash
PATCH /api/admin/users/:id/verify
Authorization: Bearer <token>

curl -X PATCH http://localhost:3000/api/admin/users/5/verify \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

Response:
{
  "user": { ... }
}
```

#### Ban a user
```bash
PATCH /api/admin/users/:id/ban
Authorization: Bearer <token>

curl -X PATCH http://localhost:3000/api/admin/users/5/ban \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

Response:
{
  "user": { ... }
}
```

#### List all BOLOs
```bash
GET /api/admin/bolos?page=1&limit=20&status=active
Authorization: Bearer <token>

curl "http://localhost:3000/api/admin/bolos?page=1&limit=20" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

Response:
{
  "bolos": [ ... ],
  "pagination": { ... }
}
```

#### Delete any BOLO
```bash
DELETE /api/admin/bolos/:id
Authorization: Bearer <token>

curl -X DELETE http://localhost:3000/api/admin/bolos/1 \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

Response:
{
  "message": "BOLO deleted successfully"
}
```

#### Get platform statistics
```bash
GET /api/admin/stats
Authorization: Bearer <token>

curl http://localhost:3000/api/admin/stats \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"

Response:
{
  "users": {
    "totalUsers": 100,
    "totalSeekers": 50,
    "totalHunters": 48,
    "verifiedHunters": 35
  },
  "bolos": {
    "totalBolos": 75,
    "activeBolos": 45,
    "completedBolos": 25,
    "cancelledBolos": 5
  },
  "offers": {
    "totalOffers": 200,
    "pendingOffers": 50,
    "acceptedOffers": 100,
    "completedOffers": 40
  }
}
```

## Error Handling

All endpoints return appropriate HTTP status codes:

- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (authentication required)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

Error responses follow this format:
```json
{
  "error": "Error message",
  "details": [ ... ] // Only for validation errors
}
```

## Scripts

- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run db:generate` - Generate database migrations
- `npm run db:push` - Push schema changes to database
- `npm run db:studio` - Open Drizzle Studio (database GUI)
- `npm run db:seed` - Seed database with sample data

## Security Features

- Passwords hashed with bcrypt (10 rounds)
- JWT authentication with 7-day expiry
- Input validation on all endpoints using Zod
- SQL injection protection via Drizzle ORM
- CORS enabled
- TypeScript strict mode

## Production Deployment

1. Set `NODE_ENV=production` in your environment
2. Use a strong `JWT_SECRET`
3. Configure your production database URL
4. Run `npm run build` to compile TypeScript
5. Run `npm start` to start the production server
6. Consider using a process manager like PM2

## License

ISC
