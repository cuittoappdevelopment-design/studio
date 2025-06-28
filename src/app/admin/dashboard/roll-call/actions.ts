'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';

const AttendanceStatusSchema = z.enum(['present', 'absent', 'late']);

// The keys of the record will be student IDs.
const RollCallSchema = z.record(z.string(), AttendanceStatusSchema);

export type RollCallState = {
  message?: string | null;
  error?: string | null;
};

export async function saveRollCall(prevState: RollCallState, formData: FormData): Promise<RollCallState> {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  
  const entries = Object.fromEntries(formData.entries());
  
  const validatedFields = RollCallSchema.safeParse(entries);

  if (!validatedFields.success) {
    console.error(validatedFields.error);
    return {
      error: 'Invalid attendance data submitted. Please ensure a status is selected for every student.',
    };
  }
  
  const attendanceData = validatedFields.data;

  try {
    const attendanceRef = doc(firestore, 'attendance', today);
    
    // Using setDoc will create the document if it doesn't exist, or overwrite it if it does.
    // This is the desired behavior for a daily roll call form.
    await setDoc(attendanceRef, {
        date: today,
        records: attendanceData,
    });
    
    revalidatePath('/admin/dashboard/roll-call');
    return { message: `Attendance for ${today} has been saved successfully.` };
  } catch (e) {
    console.error('Error saving roll call: ', e);
    if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
      return { error: 'Database permission denied. Please check your Firestore security rules.' };
    }
    return {
      error: 'An unexpected error occurred while saving the attendance.',
    };
  }
}

export async function getTodaysRollCall(): Promise<Record<string, 'present' | 'absent' | 'late'>> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    try {
        const attendanceRef = doc(firestore, 'attendance', today);
        const docSnap = await getDoc(attendanceRef);
        if (docSnap.exists()) {
            const data = docSnap.data();
            // Ensure records field exists and is an object
            if (data && typeof data.records === 'object' && data.records !== null) {
                return data.records;
            }
        }
        return {};
    } catch(e) {
        console.error("Error fetching today's roll call: ", e);
        return {};
    }
}
