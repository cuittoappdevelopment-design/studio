'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { add, format, parseISO, addBusinessDays } from 'date-fns';
import * as admin from 'firebase-admin';
import { getAdminDb } from '@/lib/firebase-admin';

const ClassSchema = z.object({
  courseId: z.string().min(1, 'Please select a course.'),
  classCode: z.string().min(1, 'Class code is required.'),
  classroomNumber: z.string().min(1, 'Classroom number is required.'),
  startDate: z.string().min(1, 'Start date is required.'),
  durationWeeks: z.coerce.number().min(0).default(0),
  durationDays: z.coerce.number().min(0).default(0),
  dayType: z.enum(['consecutive', 'working']),
  classCapacity: z.coerce.number().min(1, 'Class capacity must be at least 1.'),
  instructorId: z.string().min(1, 'Please select an instructor.'),
  trainingManagerId: z.string().min(1, 'Please select a training manager.'),
}).refine(data => data.durationWeeks > 0 || data.durationDays > 0, {
    message: 'Total duration cannot be zero.',
    path: ['durationDays'],
});

export type EnrolledStudent = {
  studentId: string;
  studentName: string;
  studentNumber?: string;
  identityNumber?: string;
  enrolledAt: string;
};

export type ClassData = {
  id: string;
  classIdNumber: number;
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
  trainingManagerId: string;
  trainingManagerName: string;
  createdAt: string;
  enrolledStudents: EnrolledStudent[];
  courseCode?: string | null;
  isEnrollmentLocked: boolean;
};

export type ClassActionState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

export async function addClass(prevState: ClassActionState, formData: FormData): Promise<ClassActionState> {
  const validatedFields = ClassSchema.safeParse(Object.fromEntries(formData.entries()));

  if (!validatedFields.success) {
    return {
      error: 'Invalid class data provided.',
      errors: validatedFields.error.flatten().fieldErrors,
    };
  }
  
  const { courseId, classCode, classroomNumber, startDate, durationWeeks, durationDays, dayType, classCapacity, instructorId, trainingManagerId } = validatedFields.data;

  try {
    const db = await getAdminDb();

    const courseSnap = await db.collection('courses').doc(courseId).get();
    if (!courseSnap.exists) return { error: 'Selected course not found.' };
    const courseData = courseSnap.data();

    const instructorSnap = await db.collection('users').doc(instructorId).get();
    if (!instructorSnap.exists) return { error: 'Selected instructor not found.' };
    const instructorName = instructorSnap.data()?.name;

    const managerSnap = await db.collection('users').doc(trainingManagerId).get();
    if (!managerSnap.exists) return { error: 'Selected training manager not found.' };
    const trainingManagerName = managerSnap.data()?.name;

    const parsedStartDate = parseISO(startDate);
    let endDate: Date;

    if (dayType === 'consecutive') {
        const totalDays = durationWeeks * 7 + durationDays;
        endDate = add(parsedStartDate, { days: Math.max(0, totalDays - 1) });
    } else {
        const totalBusinessDays = durationWeeks * 5 + durationDays;
        endDate = addBusinessDays(parsedStartDate, Math.max(0, totalBusinessDays - 1));
    }

    const counterRef = db.collection('counters').doc('classes');
    const classIdNumber = await db.runTransaction(async (transaction) => {
        const counterSnap = await transaction.get(counterRef);
        let newSequence = 1700;
        if (counterSnap.exists) {
            newSequence = (Number(counterSnap.data()?.currentNumber) || 1699) + 1;
        }
        transaction.set(counterRef, { currentNumber: newSequence }, { merge: true });
        return newSequence;
    });

    const newClassData = {
        classIdNumber,
        courseId, 
        courseName: courseData?.name, 
        courseCode: courseData?.courseCode || null,
        classCode, 
        classroomNumber, 
        startDate, 
        durationWeeks, 
        durationDays, 
        dayType, 
        classCapacity, 
        instructorId, 
        instructorName,
        trainingManagerId, 
        trainingManagerName,
        endDate: format(endDate, 'yyyy-MM-dd'),
        createdAt: new Date().toISOString(),
        enrolledStudents: [],
        isEnrollmentLocked: false,
    };

    await db.collection('classes').add(newClassData);
    revalidatePath('/admin/dashboard/classes');
    return { message: `Class created successfully with ID #${classIdNumber}.` };
  } catch (e) {
      console.error('Error adding class:', e);
      return { error: 'An unexpected error occurred.' };
  }
}

export async function getClasses(): Promise<Array<ClassData & { enrolledCount: number }>> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('classes').get();
        return snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                enrolledCount: data.enrolledStudents?.length || 0,
            } as ClassData & { enrolledCount: number };
        });
    } catch (e) {
        console.error('Error fetching classes:', e);
        return [];
    }
}

export async function getClassById(id: string): Promise<ClassData | null> {
    try {
        const db = await getAdminDb();
        const doc = await db.collection('classes').doc(id).get();
        if (doc.exists) {
            return { id: doc.id, ...doc.data() } as ClassData;
        }
        return null;
    } catch (e) {
        console.error('Error fetching class by ID:', e);
        return null;
    }
}

export async function updateClass(classId: string, prevState: ClassActionState, formData: FormData): Promise<ClassActionState> {
    const rawData = Object.fromEntries(formData.entries());
    try {
        const db = await getAdminDb();
        
        await db.collection('classes').doc(classId).update({
            classroomNumber: rawData.classroomNumber,
            classCode: rawData.classCode,
            startDate: rawData.startDate,
            durationWeeks: Number(rawData.durationWeeks),
            durationDays: Number(rawData.durationDays),
            classCapacity: Number(rawData.classCapacity),
        });

        revalidatePath('/admin/dashboard/classes');
        revalidatePath(`/admin/dashboard/classes/${classId}`);
        return { message: 'Class updated successfully.' };
    } catch (e) {
        console.error('Error updating class:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function deleteClass(classId: string): Promise<ClassActionState> {
    try {
        const db = await getAdminDb();
        const classRef = db.collection('classes').doc(classId);
        const classSnap = await classRef.get();
        
        if (classSnap.exists && (classSnap.data()?.enrolledStudents?.length || 0) > 0) {
            return { error: 'Cannot delete class with enrolled students.' };
        }

        await classRef.delete();
        revalidatePath('/admin/dashboard/classes');
        return { message: 'Class deleted.' };
    } catch (e) {
        console.error('Error deleting class:', e);
        return { error: 'Failed to delete class.' };
    }
}

export async function enrollStudent(classId: string, prevState: ClassActionState, formData: FormData): Promise<ClassActionState> {
    const studentId = formData.get('studentId') as string;
    try {
        const db = await getAdminDb();

        const studentSnap = await db.collection('users').doc(studentId).get();
        const classSnap = await db.collection('classes').doc(classId).get();
        
        if (!studentSnap.exists || !classSnap.exists) return { error: 'Student or Class not found.' };
        
        const studentData = studentSnap.data();
        const newEnrolledStudent: EnrolledStudent = {
            studentId,
            studentName: studentData?.name,
            studentNumber: studentData?.studentNumber,
            identityNumber: studentData?.identityNumber,
            enrolledAt: new Date().toISOString(),
        };

        await db.collection('classes').doc(classId).update({
            enrolledStudents: admin.firestore.FieldValue.arrayUnion(newEnrolledStudent)
        });

        revalidatePath(`/admin/dashboard/classes/${classId}`);
        return { message: 'Student enrolled.' };
    } catch (e) {
        console.error('Error enrolling student:', e);
        return { error: 'Failed to enroll student.' };
    }
}

export async function unenrollStudent(classId: string, studentId: string) {
    try {
        const db = await getAdminDb();
        const classRef = db.collection('classes').doc(classId);
        const classSnap = await classRef.get();
        
        if (!classSnap.exists) return { error: 'Class not found.' };
        
        const students = (classSnap.data()?.enrolledStudents || []) as EnrolledStudent[];
        const studentToRemove = students.find(s => s.studentId === studentId);
        
        if (studentToRemove) {
            await classRef.update({
                enrolledStudents: admin.firestore.FieldValue.arrayRemove(studentToRemove)
            });
        }

        revalidatePath(`/admin/dashboard/classes/${classId}`);
        return { message: 'Student unenrolled.' };
    } catch (e) {
        console.error('Error unenrolling student:', e);
        return { error: 'Failed to unenroll.' };
    }
}

export async function setEnrollmentLock(classId: string, isLocked: boolean) {
    try {
        const db = await getAdminDb();
        await db.collection('classes').doc(classId).update({ isEnrollmentLocked: isLocked });
        revalidatePath(`/admin/dashboard/classes/${classId}`);
        return { success: true };
    } catch (e) {
        return { success: false, error: 'Failed to toggle lock.' };
    }
}

export async function getClassesForStudent(studentId: string): Promise<ClassData[]> {
    try {
        const db = await getAdminDb();
        const snapshot = await db.collection('classes').get();
        return snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() } as ClassData))
            .filter(cls => cls.enrolledStudents?.some(s => s.studentId === studentId));
    } catch (e) {
        return [];
    }
}

export async function enrollStudentInClasses(prevState: any, formData: FormData) {
    const studentId = formData.get('studentId') as string;
    const classIds = formData.getAll('classIds') as string[];
    
    try {
        const db = await getAdminDb();
        const batch = db.batch();
        
        const studentSnap = await db.collection('users').doc(studentId).get();
        if (!studentSnap.exists) return { error: 'Student not found.' };
        const studentData = studentSnap.data();

        for (const classId of classIds) {
            const newEnrolledStudent = {
                studentId,
                studentName: studentData?.name,
                studentNumber: studentData?.studentNumber,
                identityNumber: studentData?.identityNumber,
                enrolledAt: new Date().toISOString(),
            };
            batch.update(db.collection('classes').doc(classId), {
                enrolledStudents: admin.firestore.FieldValue.arrayUnion(newEnrolledStudent)
            });
        }

        await batch.commit();
        revalidatePath('/admin/dashboard/enrollment');
        return { message: 'Enrollment complete.' };
    } catch (e) {
        return { error: 'Failed to enroll.' };
    }
}