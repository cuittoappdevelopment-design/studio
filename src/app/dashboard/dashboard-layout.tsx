
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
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
import { BotMessageSquare, User, Settings, LogOut, Wallet, ClipboardList, MessageSquare, Star } from 'lucide-react';
import { Logo } from '@/components/logo';
import { logAction } from "@/lib/logger";
import { getUserProfileByEmail } from "./profile/actions";
import { useEffect, useState } from "react";
import { type MessagingSettings } from "@/app/admin/dashboard/settings/messaging/actions";

function DashboardNav({ messagingSettings }: { messagingSettings: MessagingSettings | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();

  const handleLogout = async () => {
    const email = localStorage.getItem('loggedInUserEmail');
    if (email) {
      const user = await getUserProfileByEmail(email);
      await logAction({
        action: 'user_logout',
        user: { id: user?.id, email: user?.email, name: user?.name },
        details: 'User logged out.',
      });
    }

    localStorage.removeItem('loggedInUserEmail');
    localStorage.removeItem('loggedInUserRoles');
    setOpenMobile(false);
    router.push('/');
  };

  const handleLinkClick = (href: string) => {
    setOpenMobile(false);
    router.push(href);
  };
  
  const menuItems = [
    { href: '/dashboard', icon: <BotMessageSquare />, label: 'Skill Analyzer' },
    { href: '/dashboard/profile', icon: <User />, label: 'Personal Information' },
    { href: '/dashboard/messages', icon: <MessageSquare />, label: 'Messages', setting: (settings: MessagingSettings | null) => settings?.status !== 'disabled' },
    { href: '/dashboard/enrollment-history', icon: <ClipboardList />, label: 'Enrollment History' },
    { href: '/dashboard/class-history', icon: <Wallet />, label: 'Financial History' },
    { href: '/dashboard/rate-app', icon: <Star />, label: 'Rate the App' },
    { href: '/dashboard/settings', icon: <Settings />, label: 'Settings' },
  ];

  const visibleMenuItems = menuItems.filter(item => {
    return !item.setting || item.setting(messagingSettings);
  });
  
  return (
    <div className="flex flex-col h-svh">
        <SidebarHeader>
          <Logo />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {visibleMenuItems.map(item => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton 
                  onClick={() => handleLinkClick(item.href)} 
                  isActive={pathname.startsWith(item.href)} 
                  tooltip={item.label}
                >
                  {item.icon}
                  <span>{item.label}</span>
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


export default function DashboardLayoutClient({
  children,
  messagingSettings,
}: {
  children: React.ReactNode;
  messagingSettings: MessagingSettings | null;
}) {

  return (
    <SidebarProvider>
      <Sidebar>
        <DashboardNav messagingSettings={messagingSettings} />
      </Sidebar>
      <SidebarInset>
        <div className="flex h-12 items-center gap-2 border-b bg-background px-2 md:hidden">
          <SidebarTrigger />
          <h1 className="text-lg font-semibold">Dashboard</h1>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
