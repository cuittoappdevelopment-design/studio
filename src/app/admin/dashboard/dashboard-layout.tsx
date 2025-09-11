

"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, type ReactNode } from 'react';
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
import { LogOut } from 'lucide-react';
import { Logo } from '@/components/logo';
import { logout } from './actions';
import { Skeleton } from '@/components/ui/skeleton';
import type { CompanyDetails } from './company/actions';
import { logAction } from '@/lib/logger';
import { getUserProfileByEmail } from '@/app/dashboard/profile/actions';
import type { MessagingSettings } from './settings/messaging/actions';
import type { Permission } from './settings/actions';
import { availableFeatures } from '@/lib/features';

function DashboardNav({ 
    companyDetails, 
    role, 
    messagingSettings, 
    permissions 
}: { 
    companyDetails: CompanyDetails | null; 
    role: string | null; 
    messagingSettings: MessagingSettings | null,
    permissions: Permission[],
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const router = useRouter();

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
  
  const userRole = role as keyof Omit<Permission, 'feature'>;

  const visibleMenuItems = availableFeatures.filter(item => {
    const permission = permissions.find(p => p.feature === item.name);
    if (!permission) return false;

    const hasPermission = userRole ? permission[userRole] : false;
    
    // Special handling for messaging
    if (item.name === 'Messaging') {
      return hasPermission && messagingSettings?.status !== 'disabled';
    }

    return hasPermission;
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
            {visibleMenuItems.map(item => (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton
                  onClick={() => handleLinkClick(item.path)}
                  isActive={
                      item.path === '/admin/dashboard'
                      ? pathname === item.path
                      : pathname.startsWith(item.path)
                  }
                  tooltip={item.name}
                >
                  <item.icon />
                  <span>{item.name}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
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
  companyDetails,
  messagingSettings,
  permissions,
}: {
  children: React.ReactNode;
  companyDetails: CompanyDetails | null;
  messagingSettings: MessagingSettings | null;
  permissions: Permission[];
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
        <DashboardNav 
            companyDetails={companyDetails} 
            role={role} 
            messagingSettings={messagingSettings}
            permissions={permissions}
        />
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
