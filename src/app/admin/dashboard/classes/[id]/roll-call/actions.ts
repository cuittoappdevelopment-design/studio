
'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { isWithinInterval, parseISO, startOfDay, endOfDay } from 'date-fns';
import { getClassById } from '../../actions';

const AttendanceRecordSchema = z.object({
  status: z.enum(['present', 'absent', 'late']),
  reason: z.string().optional(),
});

const RollCallSchema = z.record(z.string(), AttendanceRecordSchema); // key is studentId

export type RollCallData = z.infer<typeof RollCallSchema>;

export type RollCallState = {
  message?: string | null;
  error?: string | null;
};

export async function saveRollCall(
  classId: string,
  date: string,
  prevState: RollCallState,
  formData: FormData
): Promise<RollCallState> {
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

    if (!validatedFields.success) {
        console.error("Validation Error: ", validatedFields.error.flatten().fieldErrors);
        return { error: 'Invalid attendance data submitted.' };
    }
    
    const classData = await getClassById(classId);
    if (!classData) {
        return { error: 'Class not found.' };
    }
    
    const classStartDate = startOfDay(parseISO(classData.startDate));
    const classEndDate = endOfDay(parseISO(classData.endDate));
    const attendanceDate = startOfDay(parseISO(date));

    if (!isWithinInterval(attendanceDate, { start: classStartDate, end: classEndDate })) {
        return { error: 'Cannot save attendance for a date outside of the class duration.' };
    }

    try {
        const docRef = doc(firestore, 'attendance', `${classId}_${date}`);
        await setDoc(docRef, {
            classId,
            date,
            attendance: validatedFields.data,
            updatedAt: new Date().toISOString(),
        }, { merge: true });

        revalidatePath(`/admin/dashboard/classes/${classId}/roll-call`);
        return { message: `Attendance for ${date} saved successfully.` };
    } catch (e) {
        console.error('Error saving roll call:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getRollCallForDate(classId: string, date: string): Promise<RollCallData> {
    try {
        const docRef = doc(firestore, 'attendance', `${classId}_${date}`);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists() && docSnap.data().attendance) {
            return docSnap.data().attendance as RollCallData;
        }

        return {};
    } catch (e) {
        console.error('Error fetching roll call data:', e);
        return {};
    }
}
