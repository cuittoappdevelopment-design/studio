
"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarFooter,
  SidebarSeparator,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { User, Building, LogOut, Users, Settings, Briefcase, BookCopy, Presentation, Landmark, LayoutDashboard, UserPlus, FileText } from 'lucide-react';
import { Logo } from '@/components/logo';
import { logout } from './actions';
import { Skeleton } from '@/components/ui/skeleton';
import type { CompanyDetails } from './company/actions';

export default function AdminDashboardClientLayout({
  children,
  companyDetails
}: {
  children: React.ReactNode;
  companyDetails: CompanyDetails | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
    setLoading(false);
    // If no role, they shouldn't be here.
    if (!userRole) {
      router.push('/admin/login');
    }
  }, [router]);

  const handleLogout = async () => {
    localStorage.removeItem('loggedInUserEmail');
    localStorage.removeItem('loggedInUserRole');
    await logout();
  };

  const menuItems = [
    { href: '/admin/dashboard', icon: <LayoutDashboard />, label: 'Dashboard', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/users', icon: <Users />, label: 'All Users', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/students', icon: <User />, label: 'Students', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/employees', icon: <Building />, label: 'Employees', roles: ['admin'] },
    { href: '/admin/dashboard/courses', icon: <BookCopy />, label: 'Course Management', roles: ['admin', 'supervisor'] },
    { href: '/admin/dashboard/classes', icon: <Presentation />, label: 'Class Management', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/enrollment', icon: <UserPlus />, label: 'Student Enrollment', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/finance', icon: <Landmark />, label: 'Finance Management', roles: ['admin'] },
    { href: '/admin/dashboard/reports', icon: <FileText />, label: 'Reports', roles: ['admin', 'supervisor'] },
    { href: '/admin/dashboard/company', icon: <Briefcase />, label: 'Company', roles: ['admin'] },
    { href: '/admin/dashboard/settings', icon: <Settings />, label: 'Settings', roles: ['admin'] },
  ];

  const visibleMenuItems = menuItems.filter(item => role && item.roles.includes(role));

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="flex items-center justify-between">
          <Logo appName={companyDetails?.appName} logoUrl={companyDetails?.logoUrl} />
           <div className="hidden md:block">
            <SidebarTrigger />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {loading ? (
              <>
                <SidebarMenuItem><Skeleton className="h-8 w-full" /></SidebarMenuItem>
                <SidebarMenuItem><Skeleton className="h-8 w-full" /></SidebarMenuItem>
                <SidebarMenuItem><Skeleton className="h-8 w-full" /></SidebarMenuItem>
              </>
            ) : (
              visibleMenuItems.map(item => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={
                        item.href === '/admin/dashboard'
                        ? pathname === item.href
                        : pathname.startsWith(item.href)
                    }
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      {item.icon}
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))
            )}
          </SidebarMenu>
        </SidebarContent>
        <SidebarSeparator />
        <SidebarFooter>
            <SidebarMenu>
                <SidebarMenuItem>
                    <SidebarMenuButton onClick={handleLogout} tooltip="Sign Out">
                        <LogOut />
                        <span>Sign Out</span>
                    </SidebarMenuButton>
                </SidebarMenuItem>
            </SidebarMenu>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <div className="flex h-12 items-center gap-2 border-b bg-background px-2 md:hidden">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold">{companyDetails?.appName || 'Dashboard'}</h1>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
