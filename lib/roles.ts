// =============================================================================
// RBAC — Role-Based Access Control Configuration
// =============================================================================
// Roles are stored in Supabase Auth `user_metadata.role`.
// This file is the single source of truth for permission definitions.
// =============================================================================

export type UserRole = 'superadmin' | 'coordinador' | 'especialista';

/** All valid roles in the system */
export const VALID_ROLES: UserRole[] = ['superadmin', 'coordinador', 'especialista'];

/** Route definition used by the sidebar */
export type RouteEntry = {
  path: string;
  label: string;
  icon: string;
};

/** Complete list of admin routes (order matters for sidebar rendering) */
const ALL_ROUTES: RouteEntry[] = [
  { path: '/admin_dashboard',               label: 'Dashboard',      icon: 'dashboard' },
  { path: '/admin_dashboard/expedientes',   label: 'Expedientes',    icon: 'folder' },
  { path: '/admin_dashboard/citas',         label: 'Citas',          icon: 'event' },
  { path: '/admin_dashboard/reportes',      label: 'Reportes',       icon: 'analytics' },
  { path: '/admin_dashboard/usuarios',      label: 'Usuarios',       icon: 'group' },
  { path: '/admin_dashboard/horarios',      label: 'Horarios',       icon: 'schedule' },
  { path: '/admin_dashboard/seguridad',     label: 'Seguridad',      icon: 'security' },
  { path: '/admin_dashboard/instituciones', label: 'Instituciones',  icon: 'location_on' },
];

/**
 * Map of allowed route paths per role.
 * Superadmin has access to ALL routes.
 */
const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  superadmin: ALL_ROUTES.map(r => r.path),
  coordinador: [
    '/admin_dashboard',
    '/admin_dashboard/expedientes',
    '/admin_dashboard/citas',
    '/admin_dashboard/reportes',
    '/admin_dashboard/usuarios',
    '/admin_dashboard/horarios',
  ],
  especialista: [
    '/admin_dashboard/expedientes',
    '/admin_dashboard/citas',
  ],
};

/**
 * Normalize the raw role string from user_metadata into a valid UserRole.
 * Falls back to 'especialista' (most restricted) if unknown.
 */
export function normalizeRole(raw: string | undefined | null): UserRole {
  if (!raw) return 'especialista';
  const lower = raw.toLowerCase().trim();
  if (VALID_ROLES.includes(lower as UserRole)) return lower as UserRole;
  return 'especialista';
}

/**
 * Check if a role has access to a given path.
 * Handles sub-routes (e.g. `/admin_dashboard/expedientes/123`).
 */
export function hasAccess(role: UserRole, pathname: string): boolean {
  const allowed = ROLE_PERMISSIONS[role] || [];
  return allowed.some(route => {
    if (route === '/admin_dashboard') {
      // Exact match only for the dashboard root
      return pathname === '/admin_dashboard';
    }
    // For other routes, allow sub-paths (e.g. /expedientes/[id])
    return pathname === route || pathname.startsWith(route + '/');
  });
}

/**
 * Get the ordered list of sidebar routes visible to a role.
 */
export function getAllowedRoutes(role: UserRole): RouteEntry[] {
  const allowed = ROLE_PERMISSIONS[role] || [];
  return ALL_ROUTES.filter(r => allowed.includes(r.path));
}

/**
 * Get the default landing route for a role (used after login).
 */
export function getDefaultRoute(role: UserRole): string {
  const allowed = ROLE_PERMISSIONS[role];
  return allowed?.[0] || '/admin_dashboard/expedientes';
}
