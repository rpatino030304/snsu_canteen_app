# Role-Based Authentication System

## Overview
The SNSU Canteen system has been updated to support role-based authentication with three user types:

- **STUDENT**: Can access the homepage to browse and order food
- **STAFF**: Can access the canteen management interface
- **ADMIN**: Can access the admin dashboard and manage all aspects of the system

## Database Changes

### Schema Updates
- Renamed `students` table to `users`
- Added `role` column with ENUM values: 'STUDENT', 'STAFF', 'ADMIN'
- Updated foreign key references in `orders` table

### Migration
Run the migration script to update existing database:
```bash
cd backend
node run-migration.js
```

## Static Admin User
A default admin user is automatically created:
- **Email**: admin
- **Password**: admin
- **Role**: ADMIN

## API Changes

### New Endpoints
- `POST /users` - Create new user with role
- `GET /users` - List users (with optional role filter)
- `GET /users/:id` - Get user by ID
- `PATCH /users/:id` - Update user information
- `POST /users/:id/credit` - Credit user balance

### Updated Endpoints
- `POST /login` - Now returns user object with role
- All existing student endpoints maintained for backward compatibility

## Frontend Changes

### Login Screen (`app/index.jsx`)
- Updated to handle role-based routing:
  - STUDENT → `/homepage`
  - STAFF → `/admin/canteenadmin`
  - ADMIN → `/admin/admindashboard`

### New Users Management (`app/admin/users.jsx`)
- Replaces the old students management
- Features role-based filtering (ALL, STUDENT, STAFF, ADMIN)
- Role selection when adding/editing users
- Visual role indicators with icons and colors

### Updated Components
- All admin components now use `/users` endpoints
- Navigation updated to point to users management
- Homepage updated to use user endpoints

## User Interface Features

### Role Filtering
- Tab-based filtering to view users by role
- Search functionality across all users
- Visual role indicators with emojis and colors

### Role Management
- Dropdown selection for user roles when adding/editing
- Color-coded role display:
  - 👑 ADMIN (Red)
  - 👨‍💼 STAFF (Orange) 
  - 🎓 STUDENT (Green)

## Security Considerations
- Role-based access control implemented
- Static admin user for initial system access
- All existing functionality preserved for backward compatibility

## Testing
1. Login with admin credentials (admin/admin) to access admin dashboard
2. Create new users with different roles
3. Test role-based routing and access control
4. Verify all existing functionality still works
