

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
  useSidebar,
} from '@/components/ui/sidebar';
import { User, Building, LogOut, Users, Settings, Briefcase, BookCopy, Presentation, Landmark, LayoutDashboard, UserPlus, FileText, Wallet, History, Upload, ClipboardCheck, MessageSquare, UserCheck, Star } from 'lucide-react';
import { Logo } from '@/components/logo';
import { logout } from './actions';
import { Skeleton } from '@/components/ui/skeleton';
import type { CompanyDetails } from './company/actions';
import { logAction } from '@/lib/logger';
import { getUserProfileByEmail } from '@/app/dashboard/profile/actions';
import { getMessagingSettings, type MessagingSettings } from './settings/messaging/actions';

function DashboardNav({ companyDetails, role }: { companyDetails: CompanyDetails | null; role: string | null }) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [messagingSettings, setMessagingSettings] = useState<MessagingSettings | null>(null);

  useEffect(() => {
    if (role !== null) {
      getMessagingSettings().then(settings => {
        setMessagingSettings(settings);
        setLoading(false);
      });
    }
  }, [role]);

  const handleLogout = async () => {
    const email = localStorage.getItem('loggedInUserEmail');
    if (email) {
      const user = await getUserProfileByEmail(email);
      await logAction({
        action: 'user_logout',
        user: { id: user?.id, email: user?.email, name: user?.name },
        details: 'Admin user logged out.',
      });
    }

    localStorage.removeItem('loggedInUserEmail');
    localStorage.removeItem('loggedInUserRole');
    setOpenMobile(false);
    await logout();
  };

  const handleLinkClick = (href: string) => {
    setOpenMobile(false);
    router.push(href);
  };

  const menuItems = [
    { href: '/admin/dashboard', icon: <LayoutDashboard />, label: 'Dashboard', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/messages', icon: <MessageSquare />, label: 'Messages', roles: ['admin', 'supervisor', 'admin_clerk'], setting: (settings: MessagingSettings) => settings.status !== 'disabled' },
    { href: '/admin/dashboard/users', icon: <Users />, label: 'All Users', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/students', icon: <User />, label: 'Students', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/employees', icon: <Building />, label: 'Employees', roles: ['admin'] },
    { href: '/admin/dashboard/courses', icon: <BookCopy />, label: 'Course Management', roles: ['admin', 'supervisor'] },
    { href: '/admin/dashboard/classes', icon: <Presentation />, label: 'Class Management', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/enrollment', icon: <UserPlus />, label: 'Student Enrollment', roles: ['admin', 'supervisor', 'admin_clerk'] },
    { href: '/admin/dashboard/finance', icon: <Landmark />, label: 'Finance Management', roles: ['admin'] },
    { href: '/admin/dashboard/reports', icon: <FileText />, label: 'Reports', roles: ['admin', 'supervisor'] },
    { href: '/admin/dashboard/imports', icon: <Upload />, label: 'Imports', roles: ['admin', 'supervisor'] },
    { href: '/admin/dashboard/logs', icon: <History />, label: 'System Logs', roles: ['admin'] },
    { href: '/admin/dashboard/company', icon: <Briefcase />, label: 'Company', roles: ['admin'] },
    { href: '/admin/dashboard/settings', icon: <Settings />, label: 'Settings', roles: ['admin'] },
  ];

  const visibleMenuItems = menuItems.filter(item => {
    const roleMatch = role && item.roles.includes(role);
    const settingMatch = !item.setting || (messagingSettings && item.setting(messagingSettings));
    return roleMatch && settingMatch;
  });

  return (
    <div className="flex flex-col h-svh">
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
                    onClick={() => handleLinkClick(item.href)}
                    isActive={
                        item.href === '/admin/dashboard'
                        ? pathname === item.href
                        : pathname.startsWith(item.href)
                    }
                    tooltip={item.label}
                  >
                    {item.icon}
                    <span>{item.label}</span>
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
    </div>
  )
}


export default function AdminDashboardClientLayout({
  children,
  companyDetails
}: {
  children: React.ReactNode;
  companyDetails: CompanyDetails | null;
}) {
  const router = useRouter();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const userRole = localStorage.getItem('loggedInUserRole');
    setRole(userRole);
    // If no role, they shouldn't be here.
    if (!userRole) {
      router.push('/admin/login');
    }
  }, [router]);


  return (
    <SidebarProvider>
      <Sidebar>
        <DashboardNav companyDetails={companyDetails} role={role} />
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
