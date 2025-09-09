
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getMessageThreads, type MessageThread } from './actions';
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
import { format, formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export default function MessagesPage() {
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function fetchData() {
      const fetchedThreads = await getMessageThreads();
      setThreads(fetchedThreads);
      setLoading(false);
    }
    fetchData();
  }, []);
  
  if (loading) {
      return (
          <div className="p-4 md:p-8">
              <div className="max-w-4xl mx-auto space-y-8">
                  <div>
                      <Skeleton className="h-9 w-1/2" />
                      <Skeleton className="h-5 w-3/4 mt-2" />
                  </div>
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
                <h1 className="text-3xl font-bold font-headline">Contact Messages</h1>
                <p className="text-muted-foreground mt-1">
                    A log of all messages submitted via the public contact form.
                </p>
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-6 w-6" />
                    Inbox
                </CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Subject</TableHead>
                            <TableHead>Last Message</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {threads.length > 0 ? (
                            threads.map(thread => (
                            <TableRow key={thread.id} className={cn(!thread.isRead && 'font-bold bg-muted/50')}>
                                <TableCell>
                                    <p>{thread.subject}</p>
                                    <p className="text-sm font-normal text-muted-foreground">{Object.values(thread.participantNames).join(', ')}</p>
                                </TableCell>
                                <TableCell className="max-w-sm">
                                    <p className="truncate font-normal text-muted-foreground">{thread.messages[thread.messages.length - 1]?.text}</p>
                                </TableCell>
                                <TableCell>
                                    {formatDistanceToNow(new Date(thread.lastReplyAt), { addSuffix: true })}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button asChild variant="outline" size="sm">
                                        <Link href={`/admin/dashboard/messages/${thread.id}`}>
                                            View Thread <ArrowRight className="ml-2 h-4 w-4" />
                                        </Link>
                                    </Button>
                                </TableCell>
                            </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={4} className="h-24 text-center">
                                    No new messages.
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
