'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { isWithinInterval, parseISO, startOfDay, endOfDay } from 'date-fns';
import { getClassById } from '../../actions';

// Helper function to initialize Firebase Admin SDK
function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (serviceAccountString) {
            try {
                const serviceAccount = JSON.parse(serviceAccountString);
                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount),
                });
            } catch (error) {
                console.error('Firebase Admin SDK initialization error:', error);
                admin.initializeApp();
            }
        } else {
            admin.initializeApp();
        }
    }
    return admin;
}

const AttendanceRecordSchema = z.object({
  status: z.enum(['present', 'absent', 'late']),
  reason: z.string().optional(),
});

const RollCallSchema = z.record(z.string(), AttendanceRecordSchema);

export type RollCallData = z.infer<typeof RollCallSchema>;

export type RollCallState = {
  message?: string | null;
  error?: string | null;
};

export async function saveRollCall(classId: string, date: string, prevState: RollCallState, formData: FormData): Promise<RollCallState> {
    const rawData: Record<string, any> = {};
    for (const [key, value] of formData.entries()) {
        const studentIdMatch = key.match(/^attendance\[(.*?)\]\[status\]$/);
        const reasonMatch = key.match(/^attendance\[(.*?)\]\[reason\]$/);
        if (studentIdMatch) {
            const studentId = studentIdMatch[1];
            if (!rawData[studentId]) rawData[studentId] = {};
            rawData[studentId].status = value;
        } else if (reasonMatch) {
            const studentId = reasonMatch[1];
            if (!rawData[studentId]) rawData[studentId] = {};
            rawData[studentId].reason = value;
        }
    }

    const validatedFields = RollCallSchema.safeParse(rawData);
    if (!validatedFields.success) return { error: 'Invalid attendance data submitted.' };
    
    const classData = await getClassById(classId);
    if (!classData) return { error: 'Class not found.' };
    
    const classStartDate = startOfDay(parseISO(classData.startDate));
    const classEndDate = endOfDay(parseISO(classData.endDate));
    const attendanceDate = startOfDay(parseISO(date));

    if (!isWithinInterval(attendanceDate, { start: classStartDate, end: classEndDate })) {
        return { error: 'Invalid date selected for this class duration.' };
    }

    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const docRef = db.collection('attendance').doc(`${classId}_${date}`);
        await docRef.set({
            classId,
            date,
            attendance: validatedFields.data,
            updatedAt: new Date().toISOString(),
        }, { merge: true });

        revalidatePath(`/admin/dashboard/classes/${classId}/roll-call`);
        return { message: `Attendance for ${date} saved successfully.` };
    } catch (e) {
        console.error('Error saving roll call:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getRollCallForDate(classId: string, date: string): Promise<RollCallData> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const docRef = db.collection('attendance').doc(`${classId}_${date}`);
        const docSnap = await docRef.get();
        if (docSnap.exists && docSnap.data()?.attendance) {
            return docSnap.data()?.attendance as RollCallData;
        }
        return {};
    } catch (e) {
        console.error('Error fetching roll call data:', e);
        return {};
    }
}