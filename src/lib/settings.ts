
'use server';

import { firestore } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export type LogSetting = {
    action: string;
    description: string;
    enabled: boolean;
};

const defaultLogSettings: LogSetting[] = [
    { action: 'create_user', description: 'When a new user is created.', enabled: true },
    { action: 'update_user_role', description: 'When a role is added to a user (e.g., made a student).', enabled: true },
    { action: 'delete_user', description: 'When a general user account is deleted.', enabled: true },
    { action: 'clear_data', description: 'When data is cleared from the Danger Zone.', enabled: true },
];

/**
 * Fetches the audit log settings from Firestore.
 * If no settings exist, it returns a default set with all actions enabled.
 */
export async function getLogSettings(): Promise<LogSetting[]> {
    try {
        const logSettingsRef = doc(firestore, 'settings', 'auditLog');
        const docSnap = await getDoc(logSettingsRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            // Basic validation
            if (data && Array.isArray(data.settings)) {
                return data.settings as LogSetting[];
            }
        }
        // If doc doesn't exist or data is malformed, return defaults
        return defaultLogSettings;
    } catch (error) {
        console.error("Error fetching log settings, returning defaults:", error);
        // Return defaults in case of any error
        return defaultLogSettings;
    }
}
