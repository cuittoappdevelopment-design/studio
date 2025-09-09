

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getMessageThreadsForUser, type MessageThread } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MessageSquare, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { getUserProfileByEmail } from '../profile/actions';

export default function StudentMessagesPage() {
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
        const email = localStorage.getItem('loggedInUserEmail');
        if (!email) {
            setLoading(false);
            return;
        }

        const profile = await getUserProfileByEmail(email);
        if (profile) {
            const fetchedThreads = await getMessageThreadsForUser(profile.id);
            setThreads(fetchedThreads);
        }
        setLoading(false);
    }
    fetchData();
  }, []);
  
  if (loading) {
      return (
          <div className="p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">
                <Skeleton className="h-9 w-1/2" />
                <Skeleton className="h-64 w-full" />
              </div>
          </div>
      );
  }

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">My Messages</h1>
                <p className="text-muted-foreground mt-1">
                    Your conversation history with our team.
                </p>
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-6 w-6" />
                    My Inbox
                </CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Subject</TableHead>
                            <TableHead>Last Message</TableHead>
                            <TableHead>Last Updated</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {threads.length > 0 ? (
                            threads.map(thread => (
                            <TableRow key={thread.id}>
                                <TableCell className="font-medium">
                                    <p>{thread.subject}</p>
                                </TableCell>
                                <TableCell className="max-w-sm">
                                    <p className="truncate font-normal text-muted-foreground">{thread.messages[thread.messages.length - 1]?.text}</p>
                                </TableCell>
                                <TableCell>
                                    {formatDistanceToNow(new Date(thread.lastReplyAt), { addSuffix: true })}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button asChild variant="outline" size="sm">
                                        <Link href={`/dashboard/messages/${thread.id}`}>
                                            View Thread <ArrowRight className="ml-2 h-4 w-4" />
                                        </Link>
                                    </Button>
                                </TableCell>
                            </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    You have no messages.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
