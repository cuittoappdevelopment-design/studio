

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
import { getMessagingSettings, type MessagingSettings } from "../admin/dashboard/settings/messaging/actions";

function DashboardNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const [messagingSettings, setMessagingSettings] = useState<MessagingSettings | null>(null);

  useEffect(() => {
    getMessagingSettings().then(setMessagingSettings);
  }, []);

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
    setOpenMobile(false);
    router.push('/');
  };

  const handleLinkClick = (href: string) => {
    setOpenMobile(false);
    router.push(href);
  };
  
  return (
    <div className="flex flex-col h-svh">
        <SidebarHeader>
          <Logo />
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => handleLinkClick('/dashboard')} isActive={pathname === '/dashboard'} tooltip="Skill Analyzer">
                  <BotMessageSquare />
                  <span>Skill Analyzer</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => handleLinkClick('/dashboard/profile')} isActive={pathname === '/dashboard/profile'} tooltip="Personal Information">
                    <User />
                    <span>Personal Information</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
             {messagingSettings?.status === 'enabled' && (
                <SidebarMenuItem>
                <SidebarMenuButton onClick={() => handleLinkClick('/dashboard/messages')} isActive={pathname.startsWith('/dashboard/messages')} tooltip="Messages">
                        <MessageSquare />
                        <span>Messages</span>
                </SidebarMenuButton>
                </SidebarMenuItem>
            )}
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => handleLinkClick('/dashboard/enrollment-history')} isActive={pathname === '/dashboard/enrollment-history'} tooltip="Enrollment History">
                    <ClipboardList />
                    <span>Enrollment History</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => handleLinkClick('/dashboard/class-history')} isActive={pathname === '/dashboard/class-history'} tooltip="Financial History">
                    <Wallet />
                    <span>Financial History</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => handleLinkClick('/dashboard/rate-app')} isActive={pathname === '/dashboard/rate-app'} tooltip="Rate the App">
                  <Star />
                  <span>Rate the App</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={() => handleLinkClick('/dashboard/settings')} isActive={pathname === '/dashboard/settings'} tooltip="Settings">
                  <Settings />
                  <span>Settings</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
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


export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  return (
    <SidebarProvider>
      <Sidebar>
        <DashboardNav />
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
