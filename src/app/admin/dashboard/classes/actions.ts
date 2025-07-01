'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDoc, doc, getDocs } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { add, format, parseISO, addBusinessDays } from 'date-fns';

const ClassSchema = z.object({
  courseId: z.string().min(1, 'Please select a course.'),
  classCode: z.string().min(1, 'Class code is required.'),
  classroomNumber: z.string().min(1, 'Classroom number is required.'),
  startDate: z.string().min(1, 'Start date is required.'),
  durationWeeks: z.coerce.number().min(0, 'Weeks must be a positive number.').default(0),
  durationDays: z.coerce.number().min(0, 'Days must be a positive number.').default(0),
  dayType: z.enum(['consecutive', 'working']),
  classCapacity: z.coerce.number().min(1, 'Class capacity must be at least 1.'),
  instructorId: z.string().min(1, 'Please select an instructor.'),
}).refine(data => data.durationWeeks > 0 || data.durationDays > 0, {
    message: 'Total duration cannot be zero.',
    path: ['durationDays'], // assign error to one of the fields
});


export type ClassActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    courseId?: string[];
    classCode?: string[];
    classroomNumber?: string[];
    startDate?: string[];
    durationWeeks?: string[];
    durationDays?: string[];
    dayType?: string[];
    classCapacity?: string[];
    instructorId?: string[];
  }
};

export async function addClass(prevState: ClassActionState, formData: FormData): Promise<ClassActionState> {
  const validatedFields = ClassSchema.safeParse({
    courseId: formData.get('courseId'),
    classCode: formData.get('classCode'),
    classroomNumber: formData.get('classroomNumber'),
    startDate: formData.get('startDate'),
    durationWeeks: formData.get('durationWeeks'),
    durationDays: formData.get('durationDays'),
    dayType: formData.get('dayType'),
    classCapacity: formData.get('classCapacity'),
    instructorId: formData.get('instructorId'),
  });

  if (!validatedFields.success) {
    return {
      error: 'Invalid class data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { 
      courseId, 
      classCode, 
      classroomNumber, 
      startDate, 
      durationWeeks,
      durationDays,
      dayType,
      classCapacity, 
      instructorId 
    } = validatedFields.data;

  try {
    const courseRef = doc(firestore, 'courses', courseId);
    const courseSnap = await getDoc(courseRef);
    if (!courseSnap.exists()) {
        return { error: 'Selected course not found.' };
    }
    const courseName = courseSnap.data().name;

    const instructorRef = doc(firestore, 'users', instructorId);
    const instructorSnap = await getDoc(instructorRef);
    if (!instructorSnap.exists()) {
        return { error: 'Selected instructor not found.' };
    }
    const instructorName = instructorSnap.data().name;

    const parsedStartDate = parseISO(startDate);
    let endDate: Date;

    if (dayType === 'consecutive') {
        const totalDays = durationWeeks * 7 + durationDays;
        endDate = add(parsedStartDate, { days: Math.max(0, totalDays - 1) });
    } else { // 'working'
        const totalBusinessDays = durationWeeks * 5 + durationDays;
        endDate = addBusinessDays(parsedStartDate, Math.max(0, totalBusinessDays - 1));
    }

    const classData = {
        courseId,
        courseName,
        classCode,
        classroomNumber,
        startDate,
        durationWeeks,
        durationDays,
        dayType,
        endDate: format(endDate, 'yyyy-MM-dd'),
        classCapacity,
        instructorId,
        instructorName,
        createdAt: new Date().toISOString(),
    };

    await addDoc(collection(firestore, 'classes'), classData);
    
    revalidatePath('/admin/dashboard/classes');
    return { message: `Class "${courseName}" has been successfully created.` };
  } catch (e) {
      console.error('Error adding class:', e);
      if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
          return { error: 'Database permission denied. Please check your Firestore security rules.' };
      }
      return { error: 'An unexpected error occurred.' };
  }
}

export type ClassData = {
  id: string;
  courseId: string;
  courseName: string;
  classCode: string;
  classroomNumber: string;
  startDate: string;
  durationWeeks: number;
  durationDays: number;
  dayType: 'consecutive' | 'working';
  endDate: string;
  classCapacity: number;
  instructorId: string;
  instructorName: string;
  createdAt: string;
}

export async function getClasses(): Promise<ClassData[]> {
    try {
        const classesSnapshot = await getDocs(collection(firestore, 'classes'));
        const classesList = classesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        // a little backward compatibility for old data that might not have the new fields
        return classesList.map(c => ({
            ...c,
            classroomNumber: c.classroomNumber || '',
            durationWeeks: c.durationWeeks ?? c.duration ?? 0, // if 'duration' exists, use it
            durationDays: c.durationDays ?? 0,
            dayType: c.dayType ?? 'consecutive'
        })) as ClassData[];
    } catch (e) {
        console.error('Error fetching classes:', e);
        return [];
    }
}
