
'use server';

import { firestore } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, getDocs } from 'firebase/firestore';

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
        const logsRef = collection(firestore, 'logs');
        const q = query(logsRef, orderBy('timestamp', 'desc'));
        const logsSnapshot = await getDocs(q);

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
        
        return logs;
    } catch (e) {
        console.error("Error fetching logs:", e);
        return [];
    }
}
