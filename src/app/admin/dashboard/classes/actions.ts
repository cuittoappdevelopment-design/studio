'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDoc, doc, getDocs } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { add, format, parseISO } from 'date-fns';

const ClassSchema = z.object({
  courseId: z.string().min(1, 'Please select a course.'),
  startDate: z.string().min(1, 'Start date is required.'),
  duration: z.coerce.number().min(1, 'Duration must be at least 1 week.'),
  studentCount: z.coerce.number().min(1, 'Number of students must be at least 1.'),
  instructorId: z.string().min(1, 'Please select an instructor.'),
  days: z.array(z.string()).min(1, { message: 'Please select at least one training day.' }),
  includeSaturday: z.boolean().optional(),
  includeSunday: z.boolean().optional(),
});

export type ClassActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    courseId?: string[];
    startDate?: string[];
    duration?: string[];
    studentCount?: string[];
    instructorId?: string[];
    days?: string[];
  }
};

export async function addClass(prevState: ClassActionState, formData: FormData): Promise<ClassActionState> {
  const validatedFields = ClassSchema.safeParse({
    courseId: formData.get('courseId'),
    startDate: formData.get('startDate'),
    duration: formData.get('duration'),
    studentCount: formData.get('studentCount'),
    instructorId: formData.get('instructorId'),
    days: formData.getAll('days'),
    includeSaturday: formData.get('includeSaturday') === 'on',
    includeSunday: formData.get('includeSunday') === 'on',
  });

  if (!validatedFields.success) {
    return {
      error: 'Invalid class data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { courseId, startDate, duration, studentCount, instructorId, days, includeSaturday, includeSunday } = validatedFields.data;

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
    const endDate = add(parsedStartDate, { weeks: duration });

    const classData = {
        courseId,
        courseName,
        startDate,
        duration,
        endDate: format(endDate, 'yyyy-MM-dd'),
        studentCount,
        instructorId,
        instructorName,
        days,
        includeSaturday: includeSaturday ?? false,
        includeSunday: includeSunday ?? false,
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
  startDate: string;
  duration: number;
  endDate: string;
  studentCount: number;
  instructorId: string;
  instructorName: string;
  createdAt: string;
  days: string[];
  includeSaturday: boolean;
  includeSunday: boolean;
}

export async function getClasses(): Promise<ClassData[]> {
    try {
        const classesSnapshot = await getDocs(collection(firestore, 'classes'));
        const classesList = classesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
        return classesList as ClassData[];
    } catch (e) {
        console.error('Error fetching classes:', e);
        return [];
    }
}
