
'use server';

import { firestore } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

export type LogEntry = {
    action: string;
    user: {
        id?: string | null;
        email?: string | null;
        name?: string | null;
    };
    details: string;
    timestamp?: any;
};

export async function logAction(entry: Omit<LogEntry, 'timestamp'>) {
    try {
        await addDoc(collection(firestore, 'logs'), {
            ...entry,
            timestamp: serverTimestamp(),
        });
    } catch (e) {
        // In a production environment, you might want to log this error to a different service
        // to avoid an infinite loop if Firestore itself is the problem.
        console.error("!!! FAILED TO WRITE TO AUDIT LOG !!!", e);
        console.error("Failed log entry:", entry);
    }
}

export async function getLogs(): Promise<(LogEntry & { id: string, timestamp: string })[]> {
    try {
        const logsSnapshot = await getDocs(collection(firestore, 'logs'));
        const logs = logsSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                action: data.action,
                user: data.user,
                details: data.details,
                // Convert Firestore Timestamp to a serializable string
                timestamp: data.timestamp?.toDate().toISOString() ?? new Date().toISOString(),
            } as (LogEntry & { id: string, timestamp: string });
        });
        // Sort by timestamp descending
        logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        return logs;
    } catch (e) {
        console.error("Error fetching logs:", e);
        return [];
    }
}
