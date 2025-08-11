

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDoc, doc, getDocs, updateDoc, arrayUnion, arrayRemove, deleteDoc, writeBatch, runTransaction, query, where } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { add, format, parseISO, addBusinessDays, isAfter, isBefore, areIntervalsOverlapping } from 'date-fns';
import type { UserData } from '../actions';
import { getStudentCreditBalance } from '../finance/actions';
import { getCurrentPsiraReportPrice } from '../psira-prices/actions';


// --- SCHEMAS & TYPES ---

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
  trainingManagerId: z.string().min(1, 'Please select a training manager.'),
}).refine(data => data.durationWeeks > 0 || data.durationDays > 0, {
    message: 'Total duration cannot be zero.',
    path: ['durationDays'],
});

const ClassUpdateSchema = z.object({
  classCode: z.string().min(1, 'Class code is required.'),
  classroomNumber: z.string().min(1, 'Classroom number is required.'),
  startDate: z.string().min(1, 'Start date is required.'),
  durationWeeks: z.coerce.number().min(0, 'Weeks must be a positive number.').default(0),
  durationDays: z.coerce.number().min(0, 'Days must be a positive number.').default(0),
  dayType: z.enum(['consecutive', 'working']),
  classCapacity: z.coerce.number().min(1, 'Class capacity must be at least 1.'),
  instructorId: z.string().min(1, 'Please select an instructor.'),
  trainingManagerId: z.string().min(1, 'Please select a training manager.'),
}).refine(data => data.durationWeeks > 0 || data.durationDays > 0, {
    message: 'Total duration cannot be zero.',
    path: ['durationDays'],
});

const EnrollStudentSchema = z.object({
  studentId: z.string().min(1, 'Please select a student to enroll.'),
});

const EnrollStudentInClassesSchema = z.object({
  studentId: z.string().min(1, 'Please select a student.'),
  classIds: z.array(z.string()).min(1, 'Please select at least one class to enroll.'),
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
};

export type ClassActionState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};

export type EnrollmentState = {
  message?: string | null;
  error?: string | null;
  errors?: any;
};


// --- SERVER ACTIONS ---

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
    const courseRef = doc(firestore, 'courses', courseId);
    const courseSnap = await getDoc(courseRef);
    if (!courseSnap.exists()) return { error: 'Selected course not found.' };
    const courseData = courseSnap.data();

    const instructorRef = doc(firestore, 'users', instructorId);
    const instructorSnap = await getDoc(instructorRef);
    if (!instructorSnap.exists()) return { error: 'Selected instructor not found.' };
    const instructorName = instructorSnap.data().name;

    const managerRef = doc(firestore, 'users', trainingManagerId);
    const managerSnap = await getDoc(managerRef);
    if (!managerSnap.exists()) return { error: 'Selected training manager not found.' };
    const trainingManagerName = managerSnap.data().name;

    const parsedStartDate = parseISO(startDate);
    let endDate: Date;

    if (dayType === 'consecutive') {
        const totalDays = durationWeeks * 7 + durationDays;
        endDate = add(parsedStartDate, { days: Math.max(0, totalDays - 1) });
    } else {
        const totalBusinessDays = durationWeeks * 5 + durationDays;
        endDate = addBusinessDays(parsedStartDate, Math.max(0, totalBusinessDays - 1));
    }

    const classIdNumber = await runTransaction(firestore, async (transaction) => {
        const counterRef = doc(firestore, 'counters', 'classes');
        const counterSnap = await transaction.get(counterRef);
        
        let newSequence = 1700;
        if (counterSnap.exists()) {
            newSequence = (Number(counterSnap.data().currentNumber) || 1699) + 1;
        } else {
            newSequence = 1700;
        }
        
        transaction.set(counterRef, { currentNumber: newSequence }, { merge: true });
        
        return newSequence;
    });

    const newClassData = {
        classIdNumber,
        courseId, 
        courseName: courseData.name, 
        courseCode: courseData.courseCode || null,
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
    };

    await addDoc(collection(firestore, 'classes'), newClassData);
    
    revalidatePath('/admin/dashboard/classes');
    return { message: `Class "${courseData.name}" has been successfully created with ID #${classIdNumber}.` };
  } catch (e) {
      console.error('Error adding class:', e);
      if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
      }
      return { error: 'An unexpected error occurred.' };
  }
}

export async function getClasses(): Promise<Array<ClassData & { enrolledCount: number }>> {
    try {
        const classesSnapshot = await getDocs(collection(firestore, 'classes'));
        const classesList = classesSnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                classIdNumber: data.classIdNumber ?? 0,
                enrolledCount: data.enrolledStudents?.length || 0,
                durationWeeks: data.durationWeeks ?? data.duration ?? 0,
                dayType: data.dayType ?? 'consecutive'
            } as ClassData & { enrolledCount: number };
        });
        return classesList;
    } catch (e) {
        console.error('Error fetching classes:', e);
        return [];
    }
}

export async function getClassById(id: string): Promise<ClassData | null> {
    try {
        const classRef = doc(firestore, 'classes', id);
        const docSnap = await getDoc(classRef);
        if (!docSnap.exists()) return null;
        
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            classIdNumber: data.classIdNumber ?? 0,
            durationWeeks: data.durationWeeks ?? data.duration ?? 0,
            durationDays: data.durationDays ?? 0,
            dayType: data.dayType ?? 'consecutive'
        } as ClassData;
    } catch (e) {
        console.error('Error fetching class by ID:', e);
        return null;
    }
}

export async function updateClass(classId: string, prevState: ClassActionState, formData: FormData): Promise<ClassActionState> {
    const validatedFields = ClassUpdateSchema.safeParse(Object.fromEntries(formData.entries()));

    if (!validatedFields.success) {
        return { error: 'Invalid class data.', errors: validatedFields.error.flatten().fieldErrors };
    }

    try {
        const { classCode, classroomNumber, startDate, durationWeeks, durationDays, dayType, classCapacity, instructorId, trainingManagerId } = validatedFields.data;
        const classRef = doc(firestore, 'classes', classId);

        const instructorRef = doc(firestore, 'users', instructorId);
        const instructorSnap = await getDoc(instructorRef);
        if (!instructorSnap.exists()) return { error: 'Selected instructor not found.' };
        
        const managerRef = doc(firestore, 'users', trainingManagerId);
        const managerSnap = await getDoc(managerRef);
        if (!managerSnap.exists()) return { error: 'Selected training manager not found.' };

        const parsedStartDate = parseISO(startDate);
        let endDate: Date;

        if (dayType === 'consecutive') {
            const totalDays = durationWeeks * 7 + durationDays;
            endDate = add(parsedStartDate, { days: Math.max(0, totalDays - 1) });
        } else {
            const totalBusinessDays = durationWeeks * 5 + durationDays;
            endDate = addBusinessDays(parsedStartDate, Math.max(0, totalBusinessDays - 1));
        }
        
        const updateData = {
            classCode,
            classroomNumber,
            startDate,
            durationWeeks,
            durationDays,
            dayType,
            classCapacity,
            instructorId,
            instructorName: instructorSnap.data().name,
            trainingManagerId,
            trainingManagerName: managerSnap.data().name,
            endDate: format(endDate, 'yyyy-MM-dd'),
        };

        await updateDoc(classRef, updateData);

        revalidatePath('/admin/dashboard/classes');
        revalidatePath(`/admin/dashboard/classes/${classId}`);
        return { message: 'Class details updated successfully.' };
    } catch(e) {
        console.error('Error updating class:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function deleteClass(classId: string): Promise<ClassActionState> {
    try {
        const classRef = doc(firestore, 'classes', classId);
        const classSnap = await getDoc(classRef);
        if (!classSnap.exists()) return { error: 'Class not found.' };
        
        const classData = classSnap.data();
        if (classData.enrolledStudents && classData.enrolledStudents.length > 0) {
            return { error: 'Cannot delete a class with enrolled students.' };
        }

        await deleteDoc(classRef);
        revalidatePath('/admin/dashboard/classes');
        return { message: 'Class deleted successfully.' };
    } catch (e) {
        console.error('Error deleting class:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function enrollStudent(classId: string, prevState: ClassActionState, formData: FormData): Promise<ClassActionState> {
    const validatedFields = EnrollStudentSchema.safeParse(Object.fromEntries(formData.entries()));
    if (!validatedFields.success) {
        return { error: 'Please select a student.' };
    }
    
    const { studentId } = validatedFields.data;

    try {
        const classRef = doc(firestore, 'classes', classId);
        const classSnap = await getDoc(classRef);
        if (!classSnap.exists()) return { error: 'Class not found.' };
        const classData = classSnap.data() as ClassData;

        if ((classData.enrolledStudents?.length || 0) >= classData.classCapacity) {
            return { error: 'Class is already at full capacity.' };
        }

        if (classData.enrolledStudents?.some(s => s.studentId === studentId)) {
            return { error: 'This student is already enrolled.' };
        }
        
        // --- Advanced Validation ---
        const [studentRef, studentEnrolledClasses] = await Promise.all([
            getDoc(doc(firestore, 'users', studentId)),
            getClassesForStudent(studentId)
        ]);

        if (!studentRef.exists()) return { error: 'Student not found.' };
        const studentData = studentRef.data() as UserData;
        
        // Validate schedule conflicts
        for (const enrolledClass of studentEnrolledClasses) {
             const existingInterval = { start: parseISO(enrolledClass.startDate), end: parseISO(enrolledClass.endDate) };
             const newInterval = { start: parseISO(classData.startDate), end: parseISO(classData.endDate) };
             if (areIntervalsOverlapping(existingInterval, newInterval)) {
                 return { error: `Scheduling conflict: This class overlaps with '${enrolledClass.courseName}' which runs from ${enrolledClass.startDate} to ${enrolledClass.endDate}.` };
             }
        }
        
        // Validate grade progression
        const gradeSequence = ['E', 'D', 'C', 'B', 'A', 'AR'];
        if (studentEnrolledClasses.length > 0) {
            studentEnrolledClasses.sort((a, b) => parseISO(b.endDate).getTime() - parseISO(a.endDate).getTime());
            const lastClass = studentEnrolledClasses[0];
            const lastGradeCode = lastClass.courseCode?.toUpperCase();
            const newGradeCode = classData.courseCode?.toUpperCase();

            if (lastGradeCode && newGradeCode && gradeSequence.includes(lastGradeCode) && gradeSequence.includes(newGradeCode)) {
                const lastGradeIndex = gradeSequence.indexOf(lastGradeCode);
                const newGradeIndex = gradeSequence.indexOf(newGradeCode);

                if (newGradeIndex <= lastGradeIndex) {
                    return { error: `Invalid grade progression: Cannot enroll in Grade '${newGradeCode}' after Grade '${lastGradeCode}'.` };
                }
            }
        }
        
        // --- Enrollment Logic ---
        const batch = writeBatch(firestore);

        // Add student to class
        const newEnrolledStudent: EnrolledStudent = {
            studentId,
            studentName: studentData.name,
            studentNumber: studentData.studentNumber,
            identityNumber: studentData.identityNumber,
            enrolledAt: new Date().toISOString(),
        };
        batch.update(classRef, { enrolledStudents: arrayUnion(newEnrolledStudent) });
        
        // Handle PSIRA Fee
        const currentPsiraPrice = await getCurrentPsiraReportPrice();
        const coursePsiraPrice = currentPsiraPrice?.price || 0;
        let psiraFeeMessage = '';

        if (coursePsiraPrice > 0) {
            const creditBalance = await getStudentCreditBalance(studentId);
            if (creditBalance >= coursePsiraPrice) {
                 const paymentNumber = await runTransaction(firestore, async (transaction) => {
                    const counterRef = doc(firestore, 'counters', 'payments');
                    const counterSnap = await transaction.get(counterRef);
                    let newSequence = (counterSnap.exists() ? Number(counterSnap.data().currentNumber) || 0 : 0) + 1;
                    transaction.set(counterRef, { currentNumber: newSequence }, { merge: true });
                    return newSequence;
                });
                const paymentNumberStr = String(paymentNumber).padStart(5, '0');
                const courseCodePart = classData.courseCode || classData.id.substring(0, 3);
                const psiraAllocationId = `ALC${paymentNumberStr}-PSIRA-${courseCodePart}`.toUpperCase();
                
                const negativePaymentData = {
                    studentId,
                    studentName: studentData.name,
                    studentNumber: studentData.studentNumber || 'N/A',
                    amount: -coursePsiraPrice,
                    paymentDate: new Date().toISOString(),
                    paymentMethod: 'Other',
                    notes: `Auto-debit for PSIRA fee on enrollment in ${classData.courseName}.`,
                    bankReference: 'PSIRA_AUTO_ALLOC',
                    companyReference: `ENROLL-${classData.classIdNumber}`,
                    createdAt: new Date().toISOString(),
                    allocated: true,
                    allocatedAt: new Date().toISOString(),
                    paymentNumber,
                    courses: [
                        {
                            allocationId: psiraAllocationId,
                            courseId: 'PSIRA_REPORT',
                            courseName: `PSIRA Course Report Fee for ${classData.courseName}`,
                            coursePrice: coursePsiraPrice,
                            allocatedAmount: coursePsiraPrice,
                            isPsiraFee: true,
                        }
                    ],
                };
                const newPaymentRef = doc(collection(firestore, 'payments'));
                batch.set(newPaymentRef, negativePaymentData);
                psiraFeeMessage = ' PSIRA fee auto-allocated from credit.';
            }
        }
        
        await batch.commit();

        revalidatePath(`/admin/dashboard/classes/${classId}`);
        revalidatePath(`/admin/dashboard/students/${studentId}/view`);
        revalidatePath('/admin/dashboard/finance');
        return { message: `${studentData.name} enrolled successfully.${psiraFeeMessage}` };
    } catch (e) {
        console.error('Error enrolling student:', e);
        if (e instanceof Error) {
            return { error: e.message };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

export async function unenrollStudent(classId: string, studentId: string): Promise<ClassActionState> {
    const classRef = doc(firestore, 'classes', classId);
    const paymentsRef = collection(firestore, 'payments');

    try {
        const classSnap = await getDoc(classRef);
        if (!classSnap.exists()) {
            throw new Error('Class not found.');
        }

        const classData = classSnap.data() as ClassData;
        const studentToRemove = classData.enrolledStudents?.find(s => s.studentId === studentId);
        if (!studentToRemove) {
            throw new Error('Student is not enrolled in this class.');
        }

        const courseIdToUnallocate = classData.courseId;

        const studentPaymentsQuery = query(
            paymentsRef,
            where('studentId', '==', studentId),
            where('allocated', '==', true)
        );
        const studentPaymentsSnap = await getDocs(studentPaymentsQuery);

        const batch = writeBatch(firestore);

        let totalRefundAmount = 0;

        for (const paymentDoc of studentPaymentsSnap.docs) {
            const paymentData = paymentDoc.data();
            const currentAllocations: any[] = paymentData.courses || [];
            let paymentUpdated = false;

            const updatedAllocations = currentAllocations.map((alloc: any) => {
                const isCourseMatch = alloc.courseId === courseIdToUnallocate && alloc.status !== 'cancelled';
                const isPsiraMatch = alloc.isPsiraFee && alloc.courseName?.includes(classData.courseName) && alloc.status !== 'cancelled';

                if (isCourseMatch || isPsiraMatch) {
                    paymentUpdated = true;
                    totalRefundAmount += alloc.allocatedAmount;
                    return { ...alloc, status: 'cancelled', cancelledAt: new Date().toISOString() };
                }
                return alloc;
            });

            if (paymentUpdated) {
                batch.update(paymentDoc.ref, { courses: updatedAllocations });
            }
        }

        // Remove student from the class's enrolled list
        batch.update(classRef, { enrolledStudents: arrayRemove(studentToRemove) });

        // Create a new positive payment record to credit the student's account
        if (totalRefundAmount > 0) {
            const creditPaymentData = {
                studentId,
                studentName: studentToRemove.studentName,
                studentNumber: studentToRemove.studentNumber,
                amount: totalRefundAmount,
                paymentDate: new Date().toISOString(),
                paymentMethod: 'Other',
                notes: `Credit from cancelled enrollment in ${classData.courseName}.`,
                bankReference: 'UNENROLL_CREDIT',
                companyReference: `UNENROLL-${classData.classIdNumber}`,
                createdAt: new Date().toISOString(),
                allocated: false, // This credit is now unallocated
                courses: [],
            };
            const newPaymentRef = doc(paymentsRef);
            batch.set(newPaymentRef, creditPaymentData);
        }

        await batch.commit();

        revalidatePath(`/admin/dashboard/classes/${classId}`);
        revalidatePath(`/admin/dashboard/finance`);
        revalidatePath(`/admin/dashboard/students/${studentId}/view`);
        return { message: 'Student unenrolled successfully. Payment allocations have been cancelled and credited back to the student.' };
    } catch (e) {
        console.error('Error unenrolling student:', e);
        if (e instanceof Error) {
            return { error: e.message };
        }
        return { error: 'An unexpected error occurred during the unenrollment process.' };
    }
}


export async function getClassesForStudent(studentId: string): Promise<ClassData[]> {
    if (!studentId) return [];
    try {
        const classesRef = collection(firestore, 'classes');
        const q = query(classesRef, where('enrolledStudents', 'array-contains-any', [{ studentId }]));
        
        const qSnapshot = await getDocs(query(collection(firestore, 'classes'), where('enrolledStudents', 'array-contains-any', [{studentId: studentId}])));

        const studentClasses = (await getDocs(
            query(collection(firestore, "classes"))
        )).docs.map(d => ({id: d.id, ...d.data()}) as ClassData)
        .filter(d => d.enrolledStudents.find(s => s.studentId === studentId));
        
        return studentClasses;

    } catch (e) {
        console.error('Error fetching classes for student:', e);
        return [];
    }
}

export async function enrollStudentInClasses(prevState: EnrollmentState, formData: FormData): Promise<EnrollmentState> {
    const studentId = formData.get('studentId') as string;
    const classIds = formData.getAll('classIds') as string[];

    const validatedFields = EnrollStudentInClassesSchema.safeParse({ studentId, classIds });

    if (!validatedFields.success) {
      return {
        error: 'Invalid data provided. Please select a student and at least one class.',
        errors: validatedFields.error.flatten().fieldErrors,
      };
    }

    try {
        const studentRef = doc(firestore, 'users', studentId);
        const studentSnap = await getDoc(studentRef);
        if (!studentSnap.exists()) {
          return { error: 'Selected student not found.' };
        }
        const studentData = studentSnap.data() as UserData;
        
        const gradeSequence = ['E', 'D', 'C', 'B', 'A', 'AR'];

        // 1. Fetch student's existing classes and the details of the newly selected classes
        const [enrolledClasses, newClassesSnapshots, currentPsiraPrice] = await Promise.all([
            getClassesForStudent(studentId),
            Promise.all(classIds.map(id => getDoc(doc(firestore, 'classes', id)))),
            getCurrentPsiraReportPrice()
        ]);
        
        const newClassesData = newClassesSnapshots
            .map(snap => snap.exists() ? { id: snap.id, ...snap.data() } as ClassData : null)
            .filter((c): c is ClassData => c !== null);
        
        if (newClassesData.length !== classIds.length) {
            return { error: 'One or more selected classes could not be found.' };
        }
        
        const fullEnrollmentPlan = [...enrolledClasses, ...newClassesData]
            .sort((a, b) => parseISO(a.startDate).getTime() - parseISO(b.startDate).getTime());
        
        for (let i = 0; i < fullEnrollmentPlan.length; i++) {
            const currentClass = fullEnrollmentPlan[i];
            
            if (newClassesData.some(nc => nc.id === currentClass.id)) {
                 if ((currentClass.enrolledStudents?.length || 0) >= currentClass.classCapacity) {
                    return { error: `Class '${currentClass.courseName}' (${currentClass.classCode}) is at full capacity.` };
                }
                const isDuplicateCourse = enrolledClasses.some(ec => ec.courseId === currentClass.courseId);
                if (isDuplicateCourse) {
                    return { error: `Student is already enrolled in a class for course '${currentClass.courseName}'.` };
                }
            }
            
            if (i > 0) {
                const previousClass = fullEnrollmentPlan[i - 1];

                if (areIntervalsOverlapping(
                    { start: parseISO(previousClass.startDate), end: parseISO(previousClass.endDate) },
                    { start: parseISO(currentClass.startDate), end: parseISO(currentClass.endDate) }
                )) {
                    return { error: `Scheduling conflict: '${currentClass.courseName}' starts before '${previousClass.courseName}' ends.` };
                }

                // Make these checks robust against missing courseCode on older data
                const previousGradeCode = previousClass.courseCode?.toUpperCase();
                const currentGradeCode = currentClass.courseCode?.toUpperCase();
                
                if (previousGradeCode && currentGradeCode) {
                    const previousGradeIndex = gradeSequence.indexOf(previousGradeCode);
                    const currentGradeIndex = gradeSequence.indexOf(currentGradeCode);

                    if (previousGradeIndex !== -1 && currentGradeIndex !== -1) {
                        if (currentGradeIndex <= previousGradeIndex) {
                             return { error: `Invalid grade progression: Cannot enroll in Grade '${currentGradeCode}' after Grade '${previousGradeCode}'.` };
                        }
                    }
                }
            }
        }
        
        // --- Transactional Enrollment and PSIRA Fee Handling ---
        const batch = writeBatch(firestore);
        const successMessages: string[] = [];
        let psiraFeeMessages: string[] = [];
        
        const creditBalance = await getStudentCreditBalance(studentId);
        let remainingCredit = creditBalance;
        const coursePsiraPrice = currentPsiraPrice?.price || 0;


        for (const classToEnroll of newClassesData) {
            const classRef = doc(firestore, 'classes', classToEnroll.id);
            const newEnrolledStudent: EnrolledStudent = {
                studentId,
                studentName: studentData.name,
                studentNumber: studentData.studentNumber,
                identityNumber: studentData.identityNumber,
                enrolledAt: new Date().toISOString(),
            };
            batch.update(classRef, { enrolledStudents: arrayUnion(newEnrolledStudent) });
            successMessages.push(classToEnroll.courseName);

            // Auto-allocate PSIRA fee if student has credit
            if (coursePsiraPrice > 0 && remainingCredit >= coursePsiraPrice) {
                const paymentNumber = await runTransaction(firestore, async (transaction) => {
                    const counterRef = doc(firestore, 'counters', 'payments');
                    const counterSnap = await transaction.get(counterRef);
                    let newSequence = (counterSnap.exists() ? Number(counterSnap.data().currentNumber) || 0 : 0) + 1;
                    transaction.set(counterRef, { currentNumber: newSequence }, { merge: true });
                    return newSequence;
                });
                const paymentNumberStr = String(paymentNumber).padStart(5, '0');
                const courseCodePart = classToEnroll.courseCode || classToEnroll.id.substring(0, 3);
                const psiraAllocationId = `ALC${paymentNumberStr}-PSIRA-${courseCodePart}`.toUpperCase();
                
                const negativePaymentData = {
                    studentId,
                    studentName: studentData.name,
                    studentNumber: studentData.studentNumber || 'N/A',
                    amount: -coursePsiraPrice,
                    paymentDate: new Date().toISOString(),
                    paymentMethod: 'Other',
                    notes: `Auto-debit for PSIRA fee on enrollment in ${classToEnroll.courseName}.`,
                    bankReference: 'PSIRA_AUTO_ALLOC',
                    companyReference: `ENROLL-${classToEnroll.classIdNumber}`,
                    createdAt: new Date().toISOString(),
                    allocated: true,
                    allocatedAt: new Date().toISOString(),
                    paymentNumber,
                    courses: [
                        {
                            allocationId: psiraAllocationId,
                            courseId: 'PSIRA_REPORT',
                            courseName: `PSIRA Course Report Fee for ${classToEnroll.courseName}`,
                            coursePrice: coursePsiraPrice,
                            allocatedAmount: coursePsiraPrice,
                            isPsiraFee: true,
                        }
                    ],
                };
                const newPaymentRef = doc(collection(firestore, 'payments'));
                batch.set(newPaymentRef, negativePaymentData);
                psiraFeeMessages.push(`PSIRA fee for ${classToEnroll.courseName} auto-allocated from credit.`);
                remainingCredit -= coursePsiraPrice;
            }
        }

        await batch.commit();

        revalidatePath('/admin/dashboard/enrollment');
        revalidatePath('/admin/dashboard/classes');
        revalidatePath(`/admin/dashboard/students/${studentId}/view`);
        revalidatePath('/admin/dashboard/finance');
        
        const finalMessage = `Successfully enrolled student in: ${successMessages.join(', ')}. ${psiraFeeMessages.join(' ')}`;
        return { message: finalMessage };

    } catch (e) {
        console.error('Error enrolling student in classes:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
          return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}
