
'use server';

import { firestore } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, getDocs, Timestamp } from 'firebase/firestore';
import { getLogSettings } from './settings';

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
        const logSettings = await getLogSettings();
        const setting = logSettings.find(s => s.action === entry.action);

        // Only log the action if it's enabled in settings, or if it's not in settings at all (default to log)
        if (!setting || setting.enabled) {
            await addDoc(collection(firestore, 'logs'), {
                ...entry,
                timestamp: serverTimestamp(),
            });
        }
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
            const timestamp = data.timestamp;

            // Ensure timestamp is a serializable string.
            // Firestore Timestamps need to be converted with .toDate().toISOString()
            const serializableTimestamp = timestamp instanceof Timestamp
                ? timestamp.toDate().toISOString()
                : new Date().toISOString(); // Fallback for any other case

            return {
                id: doc.id,
                action: data.action,
                user: data.user,
                details: data.details,
                timestamp: serializableTimestamp,
            } as (LogEntry & { id: string, timestamp: string });
        });
        
        return logs;
    } catch (e) {
        console.error("Error fetching logs:", e);
        return [];
    }
}
