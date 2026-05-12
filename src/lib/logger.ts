'use server';

import { getAdminDb } from '@/lib/firebase-admin';
import * as admin from 'firebase-admin';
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
            const db = await getAdminDb();
            await db.collection('logs').add({
                ...entry,
                timestamp: admin.firestore.FieldValue.serverTimestamp(),
            });
        }
    } catch (e) {
        console.error("!!! FAILED TO WRITE TO AUDIT LOG !!!", e);
        console.error("Failed log entry:", entry);
    }
}

export async function getLogs(): Promise<(LogEntry & { id: string, timestamp: string })[]> {
    try {
        const db = await getAdminDb();
        const logsSnapshot = await db.collection('logs').orderBy('timestamp', 'desc').get();

        const logs = logsSnapshot.docs.map(doc => {
            const data = doc.data();
            const timestamp = data.timestamp;

            const serializableTimestamp = timestamp instanceof admin.firestore.Timestamp
                ? timestamp.toDate().toISOString()
                : new Date().toISOString();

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
