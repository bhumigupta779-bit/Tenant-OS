// Demo display data used until backend authentication and dashboard APIs are connected.

export const DEMO_USER = {
  name: 'Bhumi Sharma',
  email: 'bhumi@workspace.demo',
  role: 'Tenant Admin',
  initials: 'BS',
};

export const DEMO_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'New team member invited (Demo)',
    time: '12 mins ago',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'API usage reached 84% of monthly quota (Demo)',
    time: '2 hours ago',
    unread: true,
  },
  {
    id: 'notif-3',
    title: 'Enterprise plan invoice paid (Demo)',
    time: 'Yesterday',
    unread: false,
  },
];

export const DEMO_STATS = [
  {
    id: 'total-users',
    title: 'Total Users',
    value: '48',
    subtitle: '+6 this month (Demo)',
    trendType: 'positive',
    icon: 'users',
  },
  {
    id: 'total-projects',
    title: 'Total Projects',
    value: '16',
    subtitle: '4 active sprints (Demo)',
    trendType: 'positive',
    icon: 'projects',
  },
  {
    id: 'api-usage',
    title: 'API Usage',
    value: '84.2k',
    subtitle: 'of 100k monthly calls (Demo)',
    trendType: 'neutral',
    icon: 'activity',
  },
  {
    id: 'subscription',
    title: 'Current Subscription',
    value: 'Enterprise',
    subtitle: 'Active • Renews Jan 15 (Demo)',
    trendType: 'positive',
    icon: 'billing',
  },
];

export const DEMO_RECENT_ACTIVITY = [
  {
    id: 'act-1',
    actor: 'Aarav Patel',
    action: 'updated role permissions for Project Manager',
    target: 'RBAC Policy',
    time: '15 mins ago',
    category: 'Security',
  },
  {
    id: 'act-2',
    actor: 'Meera Nair',
    action: 'deployed staging build for',
    target: 'Customer Onboarding Portal',
    time: '1 hour ago',
    category: 'Project',
  },
  {
    id: 'act-3',
    actor: 'Bhumi Sharma',
    action: 'invited 2 new engineers to',
    target: 'Core Platform Team',
    time: '3 hours ago',
    category: 'Users',
  },
  {
    id: 'act-4',
    actor: 'System Billing',
    action: 'generated monthly usage summary for',
    target: 'Enterprise Plan',
    time: 'Yesterday',
    category: 'Billing',
  },
];

export const DEMO_RECENT_PROJECTS = [
  {
    id: 'proj-101',
    name: 'Customer Onboarding Portal',
    owner: 'Meera Nair',
    status: 'Active',
    members: 8,
    updatedAt: 'Today, 10:30 AM',
  },
  {
    id: 'proj-102',
    name: 'Multi-Region API Gateway',
    owner: 'Aarav Patel',
    status: 'In Review',
    members: 5,
    updatedAt: 'Yesterday',
  },
  {
    id: 'proj-103',
    name: 'White-Label Theme Engine',
    owner: 'Bhumi Sharma',
    status: 'Active',
    members: 4,
    updatedAt: '2 days ago',
  },
  {
    id: 'proj-104',
    name: 'SSO & SAML Integration',
    owner: 'Rohan Verma',
    status: 'Completed',
    members: 6,
    updatedAt: '5 days ago',
  },
];
