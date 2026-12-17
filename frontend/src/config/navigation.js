// Reusable navigation configuration for the TenantOS sidebar.
// Items with `implemented: false` represent planned pages that do not exist yet.
export const SIDEBAR_NAV_ITEMS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    icon: 'dashboard',
    implemented: true,
  },
  {
    id: 'projects',
    label: 'Projects',
    path: '/projects',
    icon: 'projects',
    implemented: false,
  },
  {
    id: 'users',
    label: 'Users',
    path: '/users',
    icon: 'users',
    implemented: false,
  },
  {
    id: 'roles',
    label: 'Roles & Permissions',
    path: '/roles',
    icon: 'roles',
    implemented: false,
  },
  {
    id: 'billing',
    label: 'Billing & Usage',
    path: '/billing',
    icon: 'billing',
    implemented: false,
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: 'settings',
    implemented: false,
  },
];
