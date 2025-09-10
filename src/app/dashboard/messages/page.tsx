
'use client';

import { useState, useEffect, useRef, useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getMessageThreadsForUser, type MessageThread, createMessageThread } from './actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MessageSquare, ArrowRight, PlusCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { getUserProfileByEmail } from '../profile/actions';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useFormStatus } from 'react-dom';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { getMessagingSettings, type MessagingSettings } from '@/app/admin/dashboard/settings/messaging/actions';

function NewMessageForm({
  user,
  onSuccess,
}: {
  user: { id: string; name: string };
  onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [state, formAction] = useActionState(createMessageThread, { error: null });

  useEffect(() => {
    if (state.message) {
      toast({ title: "Success", description: state.message });
      onSuccess();
    }
    if (state.error) {
      toast({ variant: "destructive", title: "Error", description: state.error });
    }
  }, [state, toast, onSuccess]);

  const { pending } = useFormStatus();

  return (
    <form action={formAction} className="space-y-4">
      {state.error && <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>{state.error}</AlertTitle></Alert>}
      <input type="hidden" name="userId" value={user.id} />
      <input type="hidden" name="userName" value={user.name} />
      <div className="space-y-2">
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" name="subject" required placeholder="e.g., Question about my results" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="message">Message</Label>
        <Textarea id="message" name="message" required rows={5} placeholder="Type your message here..." />
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="secondary">Cancel</Button>
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Send Message
        </Button>
      </DialogFooter>
    </form>
  );
}

export default function StudentMessagesPage() {
  const [threads, setThreads] = useState<MessageThread[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<{ id: string, name: string } | null>(null);
  const [isNewMessageOpen, setIsNewMessageOpen] = useState(false);
  const [messagingSettings, setMessagingSettings] = useState<MessagingSettings | null>(null);


  const fetchMessages = async () => {
    setLoading(true);
    const email = localStorage.getItem('loggedInUserEmail');
    if (!email) {
      setLoading(false);
      return;
    }
    const [profile, settings] = await Promise.all([
        getUserProfileByEmail(email),
        getMessagingSettings()
    ]);

    setMessagingSettings(settings);

    if (profile) {
      setUser({ id: profile.id, name: profile.name });
      const fetchedThreads = await getMessageThreadsForUser(profile.id);
      setThreads(fetchedThreads);
    }
    setLoading(false);
  };
  
  useEffect(() => {
    fetchMessages();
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

  const canSendMessage = messagingSettings?.status === 'enabled';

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
            {canSendMessage && (
                <Dialog open={isNewMessageOpen} onOpenChange={setIsNewMessageOpen}>
                <DialogTrigger asChild>
                    <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Message
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                    <DialogTitle>Send a New Message</DialogTitle>
                    <DialogDescription>
                        Your message will be sent to the administration team.
                    </DialogDescription>
                    </DialogHeader>
                    {user && <NewMessageForm user={user} onSuccess={() => {
                    setIsNewMessageOpen(false);
                    fetchMessages();
                    }} />}
                </DialogContent>
                </Dialog>
            )}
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
                                    You have no messages. {canSendMessage && 'Click "New Message" to start a conversation.'}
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
