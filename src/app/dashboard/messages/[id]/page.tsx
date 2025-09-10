
'use client';

import { useState, useEffect, useRef, useActionState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getMessageThreadById, addReplyToThread, type MessageThread } from '../actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Send, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useFormStatus } from 'react-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { getUserProfileByEmail } from '../../profile/actions';
import { getMessagingSettings, type MessagingSettings } from '@/app/admin/dashboard/settings/messaging/actions';

function PageSkeleton() {
    return (
        <div className="space-y-4">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-[500px] w-full" />
        </div>
    )
}

function SubmitButton() {
    const { pending } = useFormStatus();
    return (
        <Button type="submit" disabled={pending}>
            {pending ? <><Send className="mr-2 h-4 w-4" /> Sending...</> : <><Send className="mr-2 h-4 w-4" /> Send Reply</>}
        </Button>
    )
}

export default function StudentMessageThreadPage() {
    const params = useParams();
    const id = typeof params.id === 'string' ? params.id : '';
    const [thread, setThread] = useState<MessageThread | null>(null);
    const [loading, setLoading] = useState(true);
    const [currentUser, setCurrentUser] = useState<{ id: string, name: string } | null>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const [messagingSettings, setMessagingSettings] = useState<MessagingSettings | null>(null);

    const addReplyAction = addReplyToThread.bind(null, id);
    const [state, formAction] = useActionState(addReplyAction, { error: null, message: null });

    useEffect(() => {
        async function fetchData() {
            if (!id) {
                setLoading(false);
                return;
            }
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

            if (!profile) {
                setLoading(false);
                return;
            }
            
            setCurrentUser({ id: profile.id, name: profile.name });
            const fetchedThread = await getMessageThreadById(id, profile.id);
            setThread(fetchedThread);
            setLoading(false);
        }
        fetchData();
    }, [id]);

     useEffect(() => {
        if (state.message && currentUser) {
            formRef.current?.reset();
            // Refetch data to show new message
            getMessageThreadById(id, currentUser.id).then(setThread);
        }
    }, [state.message, id, currentUser]);
    
    if (loading) {
        return (
             <div className="p-4 md:p-8 max-w-3xl mx-auto">
                <PageSkeleton />
            </div>
        )
    }

    if (!thread) {
        return (
             <div className="p-4 md:p-8 max-w-3xl mx-auto">
                <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Not Found</AlertTitle>
                    <AlertDescription>The message thread was not found or you do not have permission to view it.</AlertDescription>
                </Alert>
            </div>
        );
    }
    
    const canReply = messagingSettings?.status === 'enabled';

    return (
        <div className="p-4 md:p-8 max-w-3xl mx-auto">
            <div className="mb-4">
                <Button asChild variant="outline">
                    <Link href="/dashboard/messages">
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to All Messages
                    </Link>
                </Button>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>{thread.subject}</CardTitle>
                    <CardDescription>
                       Conversation with Admin Support
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-4 max-h-[50vh] overflow-y-auto p-4 border rounded-md">
                        {thread.messages.map((message, index) => {
                            const isCurrentUser = message.senderId === currentUser?.id;
                            const senderInitial = message.senderName ? message.senderName.charAt(0) : 'A';
                            return (
                                <div key={index} className={cn("flex items-end gap-2", isCurrentUser ? "justify-end" : "justify-start")}>
                                    {!isCurrentUser && <Avatar className="h-8 w-8"><AvatarFallback>{senderInitial}</AvatarFallback></Avatar>}
                                    <div className={cn(
                                        "max-w-xs md:max-w-md rounded-lg p-3",
                                        isCurrentUser ? "bg-primary text-primary-foreground" : "bg-muted"
                                    )}>
                                        <p className="text-sm">{message.text}</p>
                                        <p className={cn("text-xs mt-1", isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground")}>
                                            {format(new Date(message.createdAt), 'dd MMM yyyy, HH:mm')}
                                        </p>
                                    </div>
                                    {isCurrentUser && <Avatar className="h-8 w-8"><AvatarFallback>{senderInitial}</AvatarFallback></Avatar>}
                                </div>
                            );
                        })}
                    </div>
                    
                    {canReply && (
                        <form ref={formRef} action={formAction} className="space-y-4">
                            {state?.error && (
                                <Alert variant="destructive"><AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert>
                            )}
                            <input type="hidden" name="senderId" value={currentUser?.id} />
                            <input type="hidden" name="senderName" value={currentUser?.name} />
                            <div className="space-y-2">
                                <Label htmlFor="replyText">Your Reply</Label>
                                <Textarea id="replyText" name="replyText" rows={4} placeholder="Type your message here..." required />
                            </div>
                            <div className="flex justify-end">
                                <SubmitButton />
                            </div>
                        </form>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
