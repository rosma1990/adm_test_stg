# PRD: AGA Admin Dashboard

## Project Overview

Build a web-based administrative dashboard for the Asociación Guatemalteca por el Autismo (AGA) to monitor and manage autism screening tests.

## Tech Stack

- Next.js 14, Tailwind CSS, shadcn/ui, Supabase, Recharts.

## Design System

- Primary: #4A90D9 (AGA sky blue)
- Accent: #5B2D8E (AGA purple)
- Aesthetic: Clean, professional, white cards, subtle shadows.

## User Roles

1. **SUPERADMIN**: Full access, manage users, manage sedes.
2. **COORDINADOR**: Manage tests and specialists for their sede, export data.
3. **ESPECIALISTA**: View assigned tests, manage appointments.

## Core Modules

- **Module 1: Dashboard**: KPI cards, risk distribution charts, recent activity.
- **Module 2: Expedientes**: Filterable list, export (Excel/PDF), detailed test view.
- **Module 3: Usuarios**: CRUD for internal staff (Superadmin only).
- **Module 4: Citas**: Appointment tracking and notification system.
- **Module 5: Reportes**: List of reports to download.
