# eVote - Digital Voting Machine Web Application

A secure, modern, and professional digital voting platform built with React, TypeScript, and Supabase.

## Features

### For Voters
- User registration with email verification
- Secure login system
- View active elections
- View candidate profiles with photos and party information
- Cast vote (one vote per election)
- Vote confirmation screen
- View election results

### For Administrators
- Secure admin dashboard
- Create, edit, and delete elections
- Add, edit, and delete candidates
- Start/Stop voting
- View live voting statistics
- View total votes in real-time
- Declare winners
- Export results as CSV

### Security Features
- Secure authentication with Supabase
- Password hashing
- Session management
- One-person-one-vote validation
- Row-level security (RLS) policies
- SQL injection protection
- CSRF protection through Supabase

### UI/UX Features
- Modern glassmorphism design
- Responsive mobile-friendly interface
- Dark mode support
- Animated buttons with hover effects
- Interactive charts for vote statistics
- Real-time updates
- Professional typography
- Accessible design

## Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, RLS)
- **Routing**: React Router v6
- **Charts**: Recharts
- **Icons**: Lucide React
- **Build Tool**: Vite

## Database Schema

### Tables

1. **profiles** - Extends auth.users
   - id (uuid, PK)
   - email (text)
   - full_name (text)
   - phone (text)
   - role (enum: 'admin' | 'voter')
   - is_verified (boolean)
   - avatar_url (text)
   - created_at, updated_at (timestamps)

2. **elections**
   - id (uuid, PK)
   - title (text)
   - description (text)
   - start_time (timestamp)
   - end_time (timestamp)
   - status (enum: 'draft' | 'active' | 'completed' | 'cancelled')
   - created_by (uuid)
   - created_at, updated_at (timestamps)

3. **candidates**
   - id (uuid, PK)
   - election_id (uuid, FK)
   - name (text)
   - party_name (text)
   - party_symbol (text)
   - photo_url (text)
   - bio (text)
   - created_at, updated_at (timestamps)

4. **votes**
   - id (uuid, PK)
   - election_id (uuid, FK)
   - candidate_id (uuid, FK)
   - voter_id (uuid, FK)
   - voted_at (timestamp)
   - UNIQUE constraint on (election_id, voter_id)

5. **login_history**
   - id (uuid, PK)
   - user_id (uuid, FK)
   - login_at (timestamp)
   - ip_address (text)
   - user_agent (text)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd evote
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file with your Supabase credentials:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Build for production:
   ```bash
   npm run build
   ```

### Setting Up the Database

The database schema is automatically created when you run the migrations. The application includes:

- Row-level security (RLS) policies for all tables
- Proper foreign key constraints
- Indexes for performance optimization

### Creating an Admin Account

1. Register a new account through the UI
2. In Supabase dashboard, go to Table Editor > profiles
3. Change the `role` from 'voter' to 'admin' for your user

## Project Structure

```
src/
├── components/
│   ├── Layout.tsx          # Main layout with navigation
│   └── ui/
│       ├── Button.tsx
│       ├── Card.tsx
│       ├── Input.tsx
│       ├── LoadingSpinner.tsx
│       ├── Modal.tsx
│       └── index.tsx
├── hooks/
│   ├── useAuth.tsx         # Authentication context
│   └── useTheme.tsx        # Theme context
├── lib/
│   └── supabase.ts         # Supabase client
├── pages/
│   ├── Home.tsx
│   ├── About.tsx
│   ├── Login.tsx
│   ├── Register.tsx
│   ├── ForgotPassword.tsx
│   ├── Contact.tsx
│   ├── Profile.tsx
│   ├── Settings.tsx
│   ├── Results.tsx
│   ├── voter/
│   │   ├── Dashboard.tsx
│   │   └── VotePage.tsx
│   └── admin/
│       ├── Dashboard.tsx
│       ├── ManageElections.tsx
│       └── ManageCandidates.tsx
├── types/
│   └── index.ts
├── App.tsx
├── main.tsx
└── index.css
```

## Pages Overview

### Public Pages
- **Home** - Landing page with features, stats, and CTAs
- **About** - Company information and team
- **Login** - User authentication
- **Register** - New user registration
- **Forgot Password** - Password recovery
- **Contact** - Contact form
- **Results** - Public election results

### Voter Pages
- **Dashboard** - Active elections, voting history
- **Vote Page** - Cast vote interface
- **Profile** - User profile management
- **Settings** - Account settings

### Admin Pages
- **Admin Dashboard** - Statistics and quick actions
- **Manage Elections** - CRUD for elections
- **Manage Candidates** - CRUD for candidates

## Security Considerations

1. **Authentication**: All users must be authenticated to access protected routes
2. **Authorization**: Admin routes are protected with role-based access
3. **Data Isolation**: RLS policies ensure users can only access their own data
4. **Vote Integrity**: Unique constraint prevents duplicate voting
5. **Input Validation**: All inputs are validated on client and server side

## Deployment

### Frontend
Build the project and deploy the `dist` folder to any static hosting service:
- Vercel
- Netlify
- GitHub Pages
- AWS S3

### Backend
The backend is fully managed by Supabase:
- Database hosting
- Authentication service
- Row-level security

## License

MIT License

## Contributing

Contributions are welcome! Please read the contributing guidelines before submitting a pull request.
