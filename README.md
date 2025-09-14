# Buyer Lead Intake App

A Next.js application for managing buyer leads with authentication, validation, search/filter, and CSV import/export capabilities.

## Tech Stack

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Database**: Supabase (PostgreSQL) with Prisma ORM
- **Authentication**: Supabase Auth (Magic Link)
- **Validation**: Zod
- **Forms**: React Hook Form

## Features

### Core Functionality
- ✅ Create, view, edit, and delete buyer leads
- ✅ User authentication with magic link
- ✅ Server-side rendered list with real pagination
- ✅ URL-synced filters and search
- ✅ Form validation (client + server side)
- ✅ Ownership-based access control
- 🚧 CSV import/export
- 🚧 Change history tracking
- 🚧 Rate limiting
- 🚧 Unit tests

### Data Model
Each buyer lead includes:
- Personal info (name, email, phone)
- Location (city)
- Property requirements (type, BHK, purpose)
- Budget range and timeline
- Source and current status
- Notes and tags
- Change history

## Setup Instructions

### Prerequisites
- Node.js 18+ 
- A Supabase account
- Git

### 1. Clone and Install
```bash
git clone <your-repo-url>
cd buyer-lead-intake
npm install
```

### 2. Database Setup
1. Create a new project at [supabase.com](https://supabase.com)
2. Go to Settings > API to get your project URL and keys
3. Go to Settings > Database to get your database URL

### 3. Environment Variables
Copy `.env.example` to `.env.local` and fill in your values:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Database URLs
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres?schema=public&pgbouncer=true
DIRECT_URL=postgresql://postgres:[YOUR-PASSWORD]@db.[YOUR-PROJECT-REF].supabase.co:5432/postgres?schema=public

# Next.js
NEXTAUTH_SECRET=your_random_secret_key
NEXTAUTH_URL=http://localhost:3000
```

### 4. Database Migration
```bash
# Generate Prisma client
npx prisma generate

# Push schema to database (for development)
npx prisma db push

# Optional: View your data
npx prisma studio
```

### 5. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
src/
├── app/
│   ├── api/buyers/           # API routes for CRUD operations
│   ├── auth/callback/        # Auth callback handler
│   ├── buyers/              # Buyer pages
│   │   ├── new/             # Create buyer form
│   │   ├── [id]/            # View/edit buyer
│   │   └── page.tsx         # List buyers (SSR)
│   ├── login/               # Login page
│   └── layout.tsx           # Root layout with auth
├── components/
│   └── Navigation.tsx       # Main navigation
├── lib/
│   ├── auth.tsx            # Auth context provider
│   ├── prisma.ts           # Prisma client setup
│   ├── supabase.ts         # Supabase client setup
│   └── validations.ts      # Zod schemas
└── prisma/
    └── schema.prisma       # Database schema
```

## API Endpoints

### Authentication
- Login via magic link sent to email
- Session management with Supabase Auth
- Automatic user creation on first login

### Buyers API (`/api/buyers`)
- `GET /api/buyers` - List buyers with filters, search, pagination
- `POST /api/buyers` - Create new buyer lead
- `GET /api/buyers/[id]` - Get buyer details
- `PUT /api/buyers/[id]` - Update buyer (with concurrency control)
- `DELETE /api/buyers/[id]` - Delete buyer (owner only)

### Query Parameters for Listing
- `search` - Search in name, email, phone
- `city`, `propertyType`, `status`, `timeline` - Filters
- `page`, `limit` - Pagination
- `sortBy`, `sortOrder` - Sorting

## Validation Rules

### Required Fields
- Full name (2-80 chars)
- Phone (10-15 digits)
- City, Property Type, Purpose, Timeline, Source

### Conditional Requirements
- BHK required for Apartment/Villa properties
- Email format validation (if provided)
- Budget max ≥ budget min (if both provided)

### Business Rules
- Users can only edit/delete their own leads
- All leads have change history
- Status defaults to "New"
- Tags are optional arrays

## Design Decisions

### Authentication
- Magic link for simplicity (no passwords to manage)
- Supabase handles auth complexity
- Users auto-created on first login

### Validation Strategy
- Zod schemas shared between client/server
- Client validation for UX (immediate feedback)
- Server validation for security (never trust client)

### Database Design
- Separate history table for audit trail
- Enum types for constrained values
- Proper indexing on frequently queried fields

### Server-Side Rendering
- List page uses SSR for SEO and performance
- URL state sync for bookmarkable filtered views
- Real pagination to handle large datasets

### Ownership Model
- Each buyer belongs to the creating user
- Read access: all authenticated users
- Write access: owner only (or admin if implemented)

## Testing

Run the test suite:
```bash
npm test
```

Key areas tested:
- [ ] Form validation (Zod schemas)
- [ ] Budget validation edge cases
- [ ] CSV parsing and validation
- [ ] Authentication flows

## Deployment

### Vercel (Recommended)
1. Connect your GitHub repo to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy automatically on git push

### Manual Deployment
```bash
npm run build
npm start
```

## Known Issues & Limitations

### Current Limitations
- No real-time updates (requires refresh)
- Basic error handling (could be more user-friendly)
- No email notifications
- No file attachments
- No advanced search (full-text)

### Performance Considerations
- Pagination limits large result sets
- Database queries could be optimized with indexes
- Client-side filtering for small datasets might be faster

### Security Notes
- All API routes require authentication
- Prisma provides SQL injection protection
- Rate limiting should be added for production
- Input sanitization handled by Zod

## Future Enhancements

### Nice-to-Have Features
- [ ] Real-time updates with WebSockets
- [ ] Advanced search with full-text indexing
- [ ] Email notifications for status changes
- [ ] File attachment support
- [ ] Bulk operations (status updates, etc.)
- [ ] Dashboard with analytics
- [ ] Export to multiple formats (PDF, Excel)
- [ ] Integration with CRM systems

### Technical Improvements
- [ ] Optimistic UI updates
- [ ] Better error boundaries
- [ ] Offline support with service workers
- [ ] Automated testing (E2E with Playwright)
- [ ] Performance monitoring
- [ ] Logging and observability

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes with tests
4. Submit a pull request

## License

MIT License - see [LICENSE](LICENSE) file for details.