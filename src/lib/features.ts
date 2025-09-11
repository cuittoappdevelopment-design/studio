
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  User,
  Building,
  BookCopy,
  Presentation,
  UserPlus,
  Landmark,
  FileText,
  Upload,
  History,
  Briefcase,
  Settings,
} from 'lucide-react';

export type Feature = {
  name: string;
  path: string;
  icon: React.ReactNode;
  defaultPermissions: {
    admin: boolean;
    supervisor: boolean;
    admin_clerk: boolean;
  };
};

export const availableFeatures: Feature[] = [
  {
    name: 'Dashboard View',
    path: '/admin/dashboard',
    icon: LayoutDashboard,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: true },
  },
  {
    name: 'Messaging',
    path: '/admin/dashboard/messages',
    icon: MessageSquare,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: true },
  },
  {
    name: 'User Management',
    path: '/admin/dashboard/users',
    icon: Users,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: true },
  },
  {
    name: 'Student Management',
    path: '/admin/dashboard/students',
    icon: User,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: true },
  },
  {
    name: 'Employee Management',
    path: '/admin/dashboard/employees',
    icon: Building,
    defaultPermissions: { admin: true, supervisor: false, admin_clerk: false },
  },
  {
    name: 'Course Management',
    path: '/admin/dashboard/courses',
    icon: BookCopy,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: false },
  },
  {
    name: 'Class Management',
    path: '/admin/dashboard/classes',
    icon: Presentation,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: true },
  },
  {
    name: 'Student Enrollment',
    path: '/admin/dashboard/enrollment',
    icon: UserPlus,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: true },
  },
  {
    name: 'Finance Management',
    path: '/admin/dashboard/finance',
    icon: Landmark,
    defaultPermissions: { admin: true, supervisor: false, admin_clerk: false },
  },
  {
    name: 'Reports',
    path: '/admin/dashboard/reports',
    icon: FileText,
    defaultPermissions: { admin: true, supervisor: true, admin_clerk: false },
  },
   {
    name: 'Imports',
    path: '/admin/dashboard/imports',
    icon: Upload,
    defaultPermissions: { admin: true, supervisor: false, admin_clerk: false },
  },
  {
    name: 'System Logs',
    path: '/admin/dashboard/logs',
    icon: History,
    defaultPermissions: { admin: true, supervisor: false, admin_clerk: false },
  },
  {
    name: 'Company Settings',
    path: '/admin/dashboard/company',
    icon: Briefcase,
    defaultPermissions: { admin: true, supervisor: false, admin_clerk: false },
  },
  {
    name: 'Admin Settings',
    path: '/admin/dashboard/settings',
    icon: Settings,
    defaultPermissions: { admin: true, supervisor: false, admin_clerk: false },
  },
];
