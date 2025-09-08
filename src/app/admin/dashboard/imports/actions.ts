

'use server';

import { z } from 'zod';
import { firestore, auth } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, writeBatch, query, where, runTransaction, getDoc, updateDoc, arrayUnion, limit, setDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { type UserData } from '../actions';
import { add, format, parseISO, addBusinessDays, isValid, areIntervalsOverlapping } from 'date-fns';
import { getCurrentPsiraReportPrice } from '../psira-prices/actions';
import { getStudentCreditBalance } from '../finance/actions';
import { getCourses, getCourseById } from '../courses/actions';
import { unenrollStudent } from '../classes/actions';
import type { ClassData, EnrolledStudent } from '../classes/actions';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { logAction } from '@/lib/logger';


const importedUserSchema = z.object({
    firstName: z.string(),
    surname: z.string(),
    email: z.string().email(),
    password: z.string().min(6).optional(),
    identityNumber: z.string().optional(),
    address: z.string().optional(),
    cellNumber: z.string().optional(),
    psiraNumber: z.string().optional(),
    studentNumber: z.string().optional(),
    createdAt: z.string().optional(),
});
const importedUsersArraySchema = z.array(importedUserSchema);

export async function importUsers(data: any[], role: 'student' | 'employee'): Promise<{message?: string; error?: string}> {
    const validation = importedUsersArraySchema.safeParse(data);
    if (!validation.success) {
        console.error("Import validation error:", validation.error.flatten());
        return { error: 'The provided data has an invalid structure. Please check the file and try again.' };
    }

    const usersToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];
    const skipped: string[] = [];

    const usersRef = collection(firestore, 'users');
    

    for (const [index, user] of usersToImport.entries()) {
        const rowNum = index + 2;
        try {
            const batch = writeBatch(firestore); // Create a new batch for each user to isolate failures
            const name = `${user.firstName} ${user.surname}`;
            const emailQuery = query(usersRef, where('email', '==', user.email));
            const emailSnapshot = await getDocs(emailQuery);
            const existingUserDoc = emailSnapshot.empty ? null : emailSnapshot.docs[0];

            if (user.identityNumber) {
                const idQuery = query(usersRef, where('identityNumber', '==', user.identityNumber));
                const idSnapshot = await getDocs(idQuery);
                if (!idSnapshot.empty) {
                    const userWithId = idSnapshot.docs[0];
                    if (!existingUserDoc || userWithId.id !== existingUserDoc.id) {
                         throw new Error(`Identity Number '${user.identityNumber}' is already registered to another user (${userWithId.data().name}).`);
                    }
                }
            }
            
            if (user.psiraNumber && user.psiraNumber.trim().toLowerCase() !== 'pending') {
                const psiraQuery = query(usersRef, where('psiraNumber', '==', user.psiraNumber));
                const psiraSnapshot = await getDocs(psiraQuery);
                if (!psiraSnapshot.empty) {
                    const userWithPsira = psiraSnapshot.docs[0];
                    if (!existingUserDoc || userWithPsira.id !== userWithPsira.id) {
                        throw new Error(`PSIRA Number '${user.psiraNumber}' is already registered to another user (${userWithPsira.data().name}).`);
                    }
                }
            }

            if (existingUserDoc) {
                const existingUserData = existingUserDoc.data();
                if (existingUserData.roles && existingUserData.roles.includes(role)) {
                    skipped.push(`Row ${rowNum} (${user.email})`);
                    continue; 
                }
                 batch.update(existingUserDoc.ref, { roles: [...(existingUserData.roles || []), role], ...user });
            } else {
                if (!user.password) {
                    throw new Error(`Password is required for new user at row ${rowNum} (${user.email}).`);
                }
                
                let processedStudentNumber = user.studentNumber;
                if (role === 'student' && processedStudentNumber && !String(processedStudentNumber).toLowerCase().startsWith('stu')) {
                    processedStudentNumber = `stu${processedStudentNumber}`;
                }

                const baseData = {
                    name,
                    ...user,
                    roles: [role, 'user'],
                    studentNumber: processedStudentNumber,
                    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
                }

                const newDocRef = doc(usersRef);
                batch.set(newDocRef, baseData);
            }
            await batch.commit();
            successCount++;
        } catch (e: any) {
            errorCount++;
            errors.push(`Row ${rowNum}: ${e.message}`);
        }
    }
    
    const finalMessage = `Successfully imported ${successCount} user records.`;
    
    await logAction({
        action: 'import_data',
        user: { id: '', name: 'Admin Action', email: '' },
        details: `User Import: ${finalMessage}. Errors: ${errorCount > 0 ? errors.slice(0,5).join(', ') : 'None'}. Skipped: ${skipped.length}.`,
    });

    revalidatePath('/admin/dashboard/users');
    revalidatePath('/admin/dashboard/students');

    if (errorCount > 0) {
        const errorDetails = `Import finished with issues. ${successCount} records imported, ${skipped.length} skipped, and ${errorCount} failed.\n\nErrors:\n- ${errors.slice(0,5).join('\n- ')}`;
        return { error: errorDetails };
    }
    
    return { message: `${finalMessage} ${skipped.length > 0 ? `${skipped.length} record(s) were skipped.` : ''}` };
}

const ImportedOldUserSchema = z.object({
    firstName: z.string().min(1, 'firstName is required.'),
    surname: z.string().min(1, 'surname is required.'),
    email: z.string().email(),
    password: z.string().min(6),
    studentNumber: z.string().min(1, 'studentNumber is required.'),
    identityNumber: z.string().optional(),
    address: z.string().optional(),
    cellNumber: z.string().optional(),
    psiraNumber: z.string().optional(),
    createdAt: z.string().optional(),
});
const ImportedOldUsersArraySchema = z.array(ImportedOldUserSchema);

function generateAuthCode(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

export async function importOldUsers(data: any[]): Promise<{message?: string; error?: string}> {
    const validation = ImportedOldUsersArraySchema.safeParse(data);
    if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => {
            const rowNumber = Number(issue.path[0]) + 2; 
            return `Invalid data on row ${rowNumber}: The '${issue.path[1]}' field ${issue.message.toLowerCase()}.`;
        });
        const uniqueErrorMessages = [...new Set(errorMessages)];
        return { error: `The provided data has an invalid structure. Please check the file and try again.\n\nDetails:\n- ${uniqueErrorMessages.join('\n- ')}` };
    }

    const usersToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];
    const usersRef = collection(firestore, 'users');

    for (const [index, user] of usersToImport.entries()) {
        const rowNum = index + 2;
        try {
            const emailQuery = query(usersRef, where('email', '==', user.email));
            const emailSnapshot = await getDocs(emailQuery);
            if (!emailSnapshot.empty) {
                throw new Error(`Email '${user.email}' already exists.`);
            }
            
            let processedStudentNumber = user.studentNumber;
            if (!String(processedStudentNumber).toLowerCase().startsWith('stu')) {
                processedStudentNumber = `stu${processedStudentNumber}`;
            }
            processedStudentNumber = processedStudentNumber.toLowerCase();

            const studentNumberQuery = query(usersRef, where('studentNumber', '==', processedStudentNumber));
            const studentNumberSnapshot = await getDocs(studentNumberQuery);
            if (!studentNumberSnapshot.empty) {
                 throw new Error(`Student number '${processedStudentNumber}' already exists.`);
            }

            const userCredential = await createUserWithEmailAndPassword(auth, user.email, user.password);
            const firebaseUser = userCredential.user;

            const authCode = generateAuthCode(20);

            const userData = {
                name: `${user.firstName} ${user.surname}`,
                firstName: user.firstName,
                surname: user.surname,
                email: user.email,
                studentNumber: processedStudentNumber,
                identityNumber: user.identityNumber || '',
                address: user.address || '',
                cellNumber: user.cellNumber || '',
                psiraNumber: user.psiraNumber || '',
                roles: ['student', 'user'],
                createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : new Date().toISOString(),
                authUids: [firebaseUser.uid],
                authCode: authCode,
            };

            await setDoc(doc(firestore, 'users', firebaseUser.uid), userData);
            successCount++;

        } catch (e: any) {
            errorCount++;
            const errorMessage = e.code === 'auth/email-already-in-use' ? 'Email already in use in Firebase Authentication.' : e.message;
            errors.push(`Row ${rowNum}: ${errorMessage}`);
        }
    }
    
     if (successCount > 0) {
        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported ${successCount} old student records. Errors: ${errorCount}`,
        });
        revalidatePath('/admin/dashboard/users');
        revalidatePath('/admin/dashboard/students');
    }

    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} users created, ${errorCount} failed. Errors: ${errors.slice(0, 5).join(', ')}...`};
    }
    
    return { message: `Successfully created ${successCount} student accounts.` };
}


const ResultRowSchema = z.record(z.string(), z.any().optional().nullable());
const importResultsSchema = z.array(ResultRowSchema);

export type ResultsImportState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function importResults(classId: string, courseModules: { id: string, name: string}[], prevState: ResultsImportState, formData: FormData): Promise<ResultsImportState> {
    const resultsJson = formData.get('resultsJson') as string;
    let data;
    try {
        data = JSON.parse(resultsJson);
    } catch(e) {
        return { error: 'Invalid data format submitted from form.'};
    }

    const validation = importResultsSchema.safeParse(data);
    if (!validation.success) {
        console.error("Result import validation error:", validation.error.flatten());
        return { error: 'The provided data has an invalid structure. Please check the file and try again.' };
    }
    
    const resultsData = validation.data;
    
    try {
        const batch = writeBatch(firestore);
        let hasDataToSave = false;

        // Group data by Student Number first
        const studentResultsMap = new Map<string, any[]>();
        resultsData.forEach(row => {
            const studentNumber = row['Student Number'];
            if (!studentNumber) return;
            if (!studentResultsMap.has(studentNumber)) {
                studentResultsMap.set(studentNumber, []);
            }
            studentResultsMap.get(studentNumber)!.push(row);
        });

        // Fetch all students for the given class once
        const classDoc = await getDoc(doc(firestore, 'classes', classId));
        if (!classDoc.exists()) {
            return { error: 'Class not found.' };
        }
        const enrolledStudents: EnrolledStudent[] = classDoc.data().enrolledStudents || [];
        const studentNumberToIdMap = new Map(enrolledStudents.map(s => [s.studentNumber, s.studentId]));

        for (const [studentNumber, rows] of studentResultsMap.entries()) {
            const studentId = studentNumberToIdMap.get(studentNumber);
            if (!studentId) {
                console.warn(`Skipping student number ${studentNumber} as they are not enrolled in class ${classId}`);
                continue;
            }

            const resultsDocRef = doc(firestore, 'classResults', `${classId}_${studentId}`);
            
            const modulesForFirestore: Record<string, any> = {};

            // Find rows for final (1) and practical (2) marks
            const finalMarkRow = rows.find(r => r.classAssignmentId === 1);
            const practicalMarkRow = rows.find(r => r.classAssignmentId === 2);

            for (const module of courseModules) {
                const finalMark = finalMarkRow ? finalMarkRow[module.name] : undefined;
                const practicalMark = practicalMarkRow ? practicalMarkRow[module.name] : undefined;
                
                const finalMarkNumber = finalMark !== null && finalMark !== undefined ? Number(finalMark) : undefined;
                const practicalMarkNumber = practicalMark !== null && practicalMark !== undefined ? Number(practicalMark) : undefined;

                if ((finalMarkNumber !== undefined && !isNaN(finalMarkNumber)) || (practicalMarkNumber !== undefined && !isNaN(practicalMarkNumber))) {
                    hasDataToSave = true;
                    if (!modulesForFirestore[module.id]) {
                        modulesForFirestore[module.id] = { moduleName: module.name };
                    }
                    if (finalMarkNumber !== undefined && !isNaN(finalMarkNumber)) {
                        modulesForFirestore[module.id].finalMark = finalMarkNumber;
                    }
                    if (practicalMarkNumber !== undefined && !isNaN(practicalMarkNumber)) {
                        modulesForFirestore[module.id].practicalMark = practicalMarkNumber;
                    }
                }
            }
            
            if (Object.keys(modulesForFirestore).length > 0) {
                batch.set(resultsDocRef, {
                    classId,
                    studentId,
                    modules: modulesForFirestore,
                    updatedAt: new Date().toISOString(),
                }, { merge: true });
            }
        }
        
        if (!hasDataToSave) {
            return { error: 'No valid results were found in the file to import.' };
        }

        await batch.commit();

        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported results for class ${classDoc.data().courseName} (${classDoc.data().classCode}).`,
        });
        
        revalidatePath(`/admin/dashboard/classes/${classId}/results`);
        return { message: 'Results imported successfully.' };
    } catch (e) {
        console.error('Error importing results:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}


const ImportedPaymentSchema = z.object({
  studentNumber: z.string().min(1, 'studentNumber is required.'),
  amount: z.coerce.number().positive('Amount must be a positive number.'),
  paymentDate: z.string().min(1, 'Payment date is required.'), // We expect YYYY-MM-DD string
  paymentMethod: z.enum(['Cash', 'Card', 'Bank Transfer', 'Other', 'Deposito']),
  paymentNumber: z.coerce.number().optional(),
  bankReference: z.string().optional().default(''),
  companyReference: z.string().optional().default(''),
  notes: z.string().optional().default(''),
});
const ImportedPaymentsArraySchema = z.array(ImportedPaymentSchema);

export type PaymentsImportState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function importPayments(data: any[]): Promise<PaymentsImportState> {
    const validation = ImportedPaymentsArraySchema.safeParse(data);
    if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => {
            const rowNumber = Number(issue.path[0]) + 2; 
            return `Invalid data on row ${rowNumber}: The '${issue.path[1]}' field ${issue.message.toLowerCase()}.`;
        });
        
        const uniqueErrorMessages = [...new Set(errorMessages)];

        return { error: `The provided data has an invalid structure. Please check the file and try again.\n\nDetails:\n- ${uniqueErrorMessages.join('\n- ')}` };
    }

    const paymentsToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    const paymentsRef = collection(firestore, 'payments');
    const existingPaymentsSnap = await getDocs(paymentsRef);
    const existingPaymentNumbers = new Set(existingPaymentsSnap.docs.map(doc => doc.data().paymentNumber));

    const usersRef = collection(firestore, 'users');
    const allStudentsSnap = await getDocs(query(usersRef, where('roles', 'array-contains', 'student')));
    const studentMap = new Map(allStudentsSnap.docs.map(doc => [doc.data().studentNumber, { id: doc.id, ...doc.data() } as UserData]));

    const batch = writeBatch(firestore);

    for (const [index, payment] of paymentsToImport.entries()) {
        const rowNum = index + 2;
        try {
            let processedStudentNumber = payment.studentNumber;
            if (processedStudentNumber && !String(processedStudentNumber).toLowerCase().startsWith('stu')) {
                processedStudentNumber = `stu${processedStudentNumber}`;
            }

            const student = studentMap.get(processedStudentNumber);

            if (!student) {
                throw new Error(`Student with number '${processedStudentNumber}' not found.`);
            }

            let finalPaymentNumber = payment.paymentNumber;

            if (finalPaymentNumber) {
                if (existingPaymentNumbers.has(finalPaymentNumber)) {
                    throw new Error(`Payment number '${finalPaymentNumber}' already exists.`);
                }
            } else {
                finalPaymentNumber = await runTransaction(firestore, async (transaction) => {
                    const counterRef = doc(firestore, 'counters', 'payments');
                    const counterSnap = await transaction.get(counterRef);
                    const newSequence = (counterSnap.exists() ? Number(counterSnap.data().currentNumber) || 0 : 0) + 1;
                    transaction.set(counterRef, { currentNumber: newSequence }, { merge: true });
                    return newSequence;
                });
            }
            
            existingPaymentNumbers.add(finalPaymentNumber);

            const newPaymentRef = doc(paymentsRef);
            batch.set(newPaymentRef, {
                studentId: student.id,
                studentName: student.name,
                studentNumber: student.studentNumber,
                amount: payment.amount,
                paymentDate: new Date(payment.paymentDate).toISOString(),
                paymentMethod: payment.paymentMethod,
                notes: `Imported payment. ${payment.notes || ''}`.trim(),
                bankReference: payment.bankReference,
                companyReference: payment.companyReference,
                createdAt: new Date().toISOString(),
                allocated: false,
                courses: [],
                paymentNumber: finalPaymentNumber,
            });
            successCount++;
        } catch(e: any) {
            errorCount++;
            errors.push(`Row ${rowNum}: ${e.message}`);
        }
    }

    if (successCount > 0) {
        await batch.commit();
         await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported ${successCount} payment records. Errors: ${errorCount}`,
        });
    }
    
    revalidatePath('/admin/dashboard/finance');

    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} records imported, ${errorCount} failed. Errors: ${errors.slice(0, 3).join(', ')}...`};
    }
    
    return { message: `Successfully imported ${successCount} payment records.` };
}


const ImportedCourseSchema = z.object({
  name: z.string().min(1, "Course name is required."),
  description: z.string().optional(),
  courseCode: z.string().min(1, "Course code is required.").transform(val => val.trim()),
  price: z.coerce.number().positive("Price must be a positive number."),
  validFrom: z.string().min(1, "Effective date (validFrom) is required."),
});
const ImportedCoursesArraySchema = z.array(ImportedCourseSchema);

export async function importCourses(data: any[]): Promise<{ message?: string; error?: string }> {
    const validation = ImportedCoursesArraySchema.safeParse(data);
    if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => {
            const rowNumber = Number(issue.path[0]) + 2; 
            return `Row ${rowNumber}: Invalid data for field '${issue.path[1]}' (${issue.message}).`;
        });
        const uniqueErrorMessages = [...new Set(errorMessages)];
        return { error: `The file has an invalid structure.\n\nDetails:\n- ${uniqueErrorMessages.join('\n- ')}` };
    }

    const coursesToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];
    
    const coursesRef = collection(firestore, 'courses');
    const existingCoursesSnap = await getDocs(coursesRef);
    const existingCourseCodes = new Set(existingCoursesSnap.docs.map(doc => doc.data().courseCode?.toUpperCase()));
    const batch = writeBatch(firestore);

    for (const [index, course] of coursesToImport.entries()) {
        const rowNum = index + 2;
        try {
            if (existingCourseCodes.has(course.courseCode.toUpperCase())) {
                throw new Error(`Course code '${course.courseCode}' already exists.`);
            }

            const courseData = {
                name: course.name,
                description: course.description || '',
                courseCode: course.courseCode,
                modules: [],
                assignments: [],
                imageUrl: '',
            };
            const courseRef = doc(coursesRef);
            batch.set(courseRef, courseData);

            const priceData = {
                courseId: courseRef.id,
                price: course.price,
                validFrom: course.validFrom,
                createdAt: new Date().toISOString(),
            };
            const priceRef = doc(collection(firestore, 'coursePrices'));
            batch.set(priceRef, priceData);
            
            existingCourseCodes.add(course.courseCode.toUpperCase());
            successCount++;
        } catch(e: any) {
            errorCount++;
            errors.push(`Row ${rowNum}: ${e.message}`);
        }
    }
    
    if (successCount > 0) {
        await batch.commit();
        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported ${successCount} course records. Errors: ${errorCount}`,
        });
    }

    revalidatePath('/admin/dashboard/courses');
    revalidatePath('/admin/dashboard/prices');
    
    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} courses imported, ${errorCount} failed.\n\nErrors:\n- ${errors.join('\n- ')}` };
    }

    return { message: `Successfully imported ${successCount} course records.` };
}

const ImportedClassSchema = z.object({
  classIdNumber: z.coerce.number().int().positive(),
  courseCode: z.coerce.string().trim().min(1, 'courseCode is required.'),
  classroomNumber: z.coerce.string().min(1, 'classroomNumber is required.'),
  startDate: z.coerce.date(),
  durationWeeks: z.coerce.number().min(0).default(0),
  durationDays: z.coerce.number().min(0).default(0),
  dayType: z.enum(['consecutive', 'working']),
  classCapacity: z.coerce.number().min(1, 'classCapacity must be at least 1.'),
  instructorEmployeeNumber: z.string().min(1, 'instructorEmployeeNumber is required.'),
  trainingManagerEmployeeNumber: z.string().min(1, 'trainingManagerEmployeeNumber is required.'),
}).refine(data => data.durationWeeks > 0 || data.durationDays > 0, {
    message: 'Total duration (weeks + days) cannot be zero.',
    path: ['durationDays'],
});
const ImportedClassesArraySchema = z.array(ImportedClassSchema);

export async function importClasses(data: any[]): Promise<{ message?: string; error?: string }> {
    const validation = ImportedClassesArraySchema.safeParse(data);
    if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => {
            const rowNumber = Number(issue.path[0]) + 2;
            return `Row ${rowNumber}: Invalid data for field '${issue.path[1]}' (${issue.message}).`;
        });
        return { error: `The file has an invalid structure.\n\nDetails:\n- ${[...new Set(errorMessages)].join('\n- ')}` };
    }

    const classesToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];
    
    const classesRef = collection(firestore, 'classes');
    const existingClassesSnap = await getDocs(classesRef);
    const existingClassIdNumbers = new Set(existingClassesSnap.docs.map(doc => doc.data().classIdNumber));

    const batch = writeBatch(firestore);

    const [coursesSnap, usersSnap] = await Promise.all([
        getDocs(collection(firestore, 'courses')),
        getDocs(collection(firestore, 'users'))
    ]);
    const coursesMap = new Map(coursesSnap.docs.map(doc => [doc.data().courseCode.toUpperCase(), { id: doc.id, ...doc.data() }]));
    
    const instructorsMap = new Map();
    const managersMap = new Map();
    usersSnap.docs.forEach(doc => {
        const userData = doc.data() as UserData;
        if (userData.employeeNumber) {
            if (userData.isInstructor) {
                instructorsMap.set(userData.employeeNumber, { id: doc.id, ...userData });
            }
            if (userData.isTrainingManager) {
                managersMap.set(userData.employeeNumber, { id: doc.id, ...userData });
            }
        }
    });


    for (const [index, cls] of classesToImport.entries()) {
        const rowNum = index + 2;
        try {
            if (existingClassIdNumbers.has(cls.classIdNumber)) {
                throw new Error(`Class ID Number '${cls.classIdNumber}' already exists.`);
            }

            const course = coursesMap.get(cls.courseCode.toUpperCase());
            if (!course) throw new Error(`Course with code '${cls.courseCode}' not found.`);
            
            const instructor = instructorsMap.get(String(cls.instructorEmployeeNumber));
            if (!instructor) throw new Error(`Instructor with employee number '${cls.instructorEmployeeNumber}' not found or is not an instructor.`);

            const manager = managersMap.get(String(cls.trainingManagerEmployeeNumber));
            if (!manager) throw new Error(`Training Manager with employee number '${cls.trainingManagerEmployeeNumber}' not found or is not a training manager.`);
            
            const parsedStartDate = cls.startDate;

            let endDate: Date;
            if (cls.dayType === 'consecutive') {
                endDate = add(parsedStartDate, { days: Math.max(0, (cls.durationWeeks * 7 + cls.durationDays) - 1) });
            } else {
                endDate = addBusinessDays(parsedStartDate, Math.max(0, (cls.durationWeeks * 5 + cls.durationDays) - 1));
            }
            
            const autoGeneratedClassCode = `${cls.courseCode.toUpperCase()}-${cls.classroomNumber}-${format(parsedStartDate, 'ddMMyyyy')}`;
            
            const newClassData = {
                classIdNumber: cls.classIdNumber,
                courseId: course.id, 
                courseName: course.name, 
                courseCode: course.courseCode || null,
                classCode: autoGeneratedClassCode,
                classroomNumber: cls.classroomNumber, 
                startDate: format(parsedStartDate, 'yyyy-MM-dd'),
                durationWeeks: cls.durationWeeks, 
                durationDays: cls.durationDays, 
                dayType: cls.dayType, 
                classCapacity: cls.classCapacity, 
                instructorId: instructor.id, 
                instructorName: instructor.name,
                trainingManagerId: manager.id, 
                trainingManagerName: manager.name,
                endDate: format(endDate, 'yyyy-MM-dd'),
                createdAt: new Date().toISOString(),
                enrolledStudents: [],
            };
            
            const newClassRef = doc(collection(firestore, 'classes'));
            batch.set(newClassRef, newClassData);
            
            existingClassIdNumbers.add(cls.classIdNumber);
            successCount++;

        } catch (e: any) {
            errorCount++;
            errors.push(`Row ${rowNum}: ${e.message}`);
        }
    }
    
    if (successCount > 0) {
        await batch.commit();
        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported ${successCount} class records. Errors: ${errorCount}`,
        });
    }

    revalidatePath('/admin/dashboard/classes');
    
    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} classes imported, ${errorCount} failed.\n\nErrors:\n- ${errors.join('\n- ')}` };
    }

    return { message: `Successfully imported ${successCount} class records.` };
}

export async function importCoursePrices(data: any[]): Promise<{ message?: string; error?: string }> {
    const validation = z.array(z.object({
        courseCode: z.string().min(1, 'courseCode is required.').transform(val => val.trim()),
        price: z.coerce.number().positive('Price must be a positive number.'),
        validFrom: z.coerce.date({
             errorMap: (issue, ctx) => ({ message: "validFrom must be a valid date format (e.g., YYYY-MM-DD)." }),
        }),
    })).safeParse(data);

     if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => {
            const rowNumber = Number(issue.path[0]) + 2;
            return `Row ${rowNumber}: Invalid data for field '${issue.path[1]}' (${issue.message}).`;
        });
        return { error: `The file has an invalid structure.\n\nDetails:\n- ${[...new Set(errorMessages)].join('\n- ')}` };
    }

    const pricesToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    const pricesRef = collection(firestore, 'coursePrices');
    const coursesRef = collection(firestore, 'courses');
    const coursesSnap = await getDocs(coursesRef);
    const coursesMap = new Map(coursesSnap.docs.map(doc => [doc.data().courseCode.toUpperCase(), doc.id]));
    
    const batch = writeBatch(firestore);

    for (const [index, priceInfo] of pricesToImport.entries()) {
        const rowNum = index + 2;
        try {
            const courseId = coursesMap.get(priceInfo.courseCode.toUpperCase());
            if (!courseId) {
                throw new Error(`Course with code '${priceInfo.courseCode}' not found.`);
            }

            const priceData = {
                courseId: courseId,
                price: priceInfo.price,
                validFrom: format(priceInfo.validFrom, 'yyyy-MM-dd'),
                createdAt: new Date().toISOString(),
            };
            const priceRef = doc(pricesRef);
            batch.set(priceRef, priceData);
            
            successCount++;
        } catch (e: any) {
            errorCount++;
            errors.push(`Row ${rowNum}: ${e.message}`);
        }
    }
    
    if (successCount > 0) {
        await batch.commit();
        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported ${successCount} course price records. Errors: ${errorCount}`,
        });
    }

    revalidatePath('/admin/dashboard/prices');
    
    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} prices imported, ${errorCount} failed.\n\nErrors:\n- ${errors.join('\n- ')}` };
    }

    return { message: `Successfully imported ${successCount} course price records.` };
}

export async function importPsiraPrices(data: any[]): Promise<{ message?: string; error?: string }> {
    const validation = z.array(z.object({
        price: z.coerce.number().positive('Price must be a positive number.'),
        validFrom: z.coerce.date({
             errorMap: (issue, ctx) => ({ message: "validFrom must be a valid date format (e.g., YYYY-MM-DD)." }),
        }),
    })).safeParse(data);

     if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => {
            const rowNumber = Number(issue.path[0]) + 2; 
            return `Row ${rowNumber}: Invalid data for field '${issue.path[1]}' (${issue.message}).`;
        });
        const uniqueErrorMessages = [...new Set(errorMessages)];
        return { error: `The file has an invalid structure.\n\nDetails:\n- ${uniqueErrorMessages.join('\n- ')}` };
    }

    const pricesToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    const pricesRef = collection(firestore, 'psiraReportPrices');
    const existingPricesSnap = await getDocs(pricesRef);
    const existingDates = new Set(existingPricesSnap.docs.map(doc => doc.data().validFrom));

    const batch = writeBatch(firestore);

    for (const [index, price] of pricesToImport.entries()) {
        const rowNum = index + 2;
        try {
            const validFromStr = format(price.validFrom, 'yyyy-MM-dd');
            if (existingDates.has(validFromStr)) {
                throw new Error(`A price with the effective date '${validFromStr}' already exists.`);
            }

            const priceData = {
                price: price.price,
                validFrom: validFromStr,
                createdAt: new Date().toISOString(),
            };
            const priceRef = doc(pricesRef);
            batch.set(priceRef, priceData);
            
            existingDates.add(validFromStr);
            successCount++;
        } catch (e: any) {
            errorCount++;
            errors.push(`Row ${rowNum}: ${e.message}`);
        }
    }
    
    if (successCount > 0) {
        await batch.commit();
        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported ${successCount} PSIRA report prices. Errors: ${errorCount}`,
        });
    }

    revalidatePath('/admin/dashboard/psira-prices');
    
    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} prices imported, ${errorCount} failed.\n\nErrors:\n- ${errors.join('\n- ')}` };
    }

    return { message: `Successfully imported ${successCount} PSIRA report prices.` };
}

const ImportedAllocationSchema = z.object({
  paymentNumber: z.coerce.number().int().positive(),
  studentNumber: z.coerce.string().trim().min(1),
  classIdNumber: z.coerce.number().int().positive(),
  courseCode: z.string().trim().min(1, "Course code is required."),
  allocatedAt: z.coerce.date().optional(),
  courseAmount: z.coerce.number().positive().optional(),
  psiraAmount: z.coerce.number().min(0).optional(),
  courseCancelled: z.string().optional(),
});
const ImportedAllocationsArraySchema = z.array(ImportedAllocationSchema);

type GroupedAllocation = z.infer<typeof ImportedAllocationSchema> & {
    rowNum: number;
}

export async function importAndAllocatePayments(data: any[]): Promise<{ message?: string; error?: string }> {
    const validationResult = ImportedAllocationsArraySchema.safeParse(data.map((row, index) => ({...row, rowNum: index + 2})));
    if (!validationResult.success) {
        const errorMessages = validationResult.error.issues.map(issue => `Row ${Number(issue.path[0]) + 2}: Invalid data for field '${issue.path[1]}' (${issue.message}).`);
        return { error: `The file has an invalid structure.\n\nDetails:\n- ${[...new Set(errorMessages)].join('\n- ')}` };
    }

    const allocationsToImport = validationResult.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    // --- Pre-fetch all necessary data ---
    const usersSnap = await getDocs(query(collection(firestore, 'users'), where('roles', 'array-contains', 'student')));
    const studentsMap = new Map(usersSnap.docs.map(doc => [doc.data().studentNumber, { id: doc.id, ...doc.data() } as UserData]));

    const classesSnap = await getDocs(collection(firestore, 'classes'));
    const classesMap = new Map(classesSnap.docs.map(doc => [doc.data().classIdNumber, { id: doc.id, ...doc.data() }]));

    const coursesSnap = await getDocs(collection(firestore, 'courses'));
    const coursesMap = new Map(coursesSnap.docs.map(doc => [doc.data().courseCode.toUpperCase(), { id: doc.id, ...doc.data() }]));

    const allPaymentNumbers = new Set(allocationsToImport.map(a => a.paymentNumber));
    const paymentsSnap = await getDocs(query(collection(firestore, 'payments'), where('paymentNumber', 'in', Array.from(allPaymentNumbers))));
    const paymentsMap = new Map(paymentsSnap.docs.map(doc => [doc.data().paymentNumber, { id: doc.id, ...doc.data() }]));

    // --- Group allocations by payment number ---
    const allocationsByPayment = new Map<number, GroupedAllocation[]>();
    for (const alloc of allocationsToImport) {
        if (!allocationsByPayment.has(alloc.paymentNumber)) {
            allocationsByPayment.set(alloc.paymentNumber, []);
        }
        allocationsByPayment.get(alloc.paymentNumber)!.push(alloc);
    }
    
    // --- Process each payment's allocations ---
    const batch = writeBatch(firestore);

    for (const [paymentNumber, allocations] of allocationsByPayment.entries()) {
        try {
            const paymentDocData = paymentsMap.get(paymentNumber);
            if (!paymentDocData) throw new Error(`Payment with code '${paymentNumber}' not found.`);
            
            const paymentRef = doc(firestore, 'payments', paymentDocData.id);
            const currentAllocations = paymentDocData.courses || [];
            const allocationDate = allocations[0].allocatedAt ? allocations[0].allocatedAt.toISOString() : new Date().toISOString();

            for (const alloc of allocations) {
                const isCancellation = alloc.courseCancelled?.trim().toLowerCase() === 'cancelled';

                const student = studentsMap.get(alloc.studentNumber.trim());
                if (!student) throw new Error(`Student with number '${alloc.studentNumber.trim()}' not found.`);

                const classData = classesMap.get(alloc.classIdNumber);
                if (!classData) throw new Error(`Class with ID number '${alloc.classIdNumber}' not found.`);
                
                const course = coursesMap.get(alloc.courseCode.toUpperCase());
                if (!course) throw new Error(`Course with code '${alloc.courseCode}' not found.`);

                if (paymentDocData.studentNumber?.trim() !== student.studentNumber?.trim()) {
                    throw new Error(`Student number mismatch. File has "${student.studentNumber}" but payment record #${paymentNumber} belongs to student "${paymentDocData.studentNumber}".`);
                }
                if (course.courseCode.toUpperCase() !== classData.courseCode.toUpperCase()) {
                     throw new Error(`The provided course code '${course.courseCode}' does not match the course code '${classData.courseCode}' of the found class '${classData.classIdNumber}'.`);
                }

                if (isCancellation) {
                    await unenrollStudent(classData.id, student.id);
                    continue; 
                }

                // Check for existing enrollment to prevent duplicates
                if (classData.enrolledStudents.some((s: any) => s.studentId === student.id)) {
                    // Skip if already enrolled
                    continue;
                }

                const courseAllocationAmount = alloc.courseAmount ?? paymentDocData.amount - (alloc.psiraAmount ?? 0);
                const psiraAllocationAmount = alloc.psiraAmount ?? 0;

                const courseAllocationId = `ALC${String(paymentNumber).padStart(5, '0')}-${course.courseCode}`.toUpperCase();
                if (!currentAllocations.some((a: any) => a.allocationId === courseAllocationId)) {
                    currentAllocations.push({
                        allocationId: courseAllocationId, courseId: classData.courseId, courseName: course.name,
                        coursePrice: course.price || 0, allocatedAmount: courseAllocationAmount, isPsiraFee: false,
                    });
                }
                
                if (psiraAllocationAmount > 0) {
                    const psiraAllocationId = `ALC${String(paymentNumber).padStart(5, '0')}-PSIRA-${course.courseCode}`.toUpperCase();
                     if (!currentAllocations.some((a: any) => a.allocationId === psiraAllocationId)) {
                        currentAllocations.push({
                            allocationId: psiraAllocationId, courseId: 'PSIRA_REPORT', courseName: `PSIRA Course Report Fee for ${course.name}`,
                            coursePrice: psiraAllocationAmount, allocatedAmount: psiraAllocationAmount, isPsiraFee: true,
                        });
                    }
                }

                // Enroll student and create payables
                const newEnrolledStudent = {
                    studentId: student.id,
                    studentName: student.name,
                    studentNumber: student.studentNumber || null,
                    identityNumber: student.identityNumber || null,
                    enrolledAt: allocationDate,
                };

                const classRef = doc(firestore, 'classes', classData.id);
                batch.update(classRef, { enrolledStudents: arrayUnion(newEnrolledStudent) });

                const payablesRef = collection(firestore, 'accountsPayable');
                batch.set(doc(payablesRef), {
                    studentId: student.id, studentName: student.name, studentNumber: student.studentNumber, classId: classData.id,
                    courseId: classData.courseId, courseName: classData.courseName, classCode: classData.classCode,
                    type: 'Course Fee', amount: courseAllocationAmount, dateGenerated: allocationDate,
                });
                if (psiraAllocationAmount > 0) {
                    batch.set(doc(payablesRef), {
                        studentId: student.id, studentName: student.name, studentNumber: student.studentNumber, classId: classData.id,
                        courseId: classData.courseId, courseName: classData.courseCode, classCode: classData.classCode,
                        type: 'PSIRA Fee', amount: psiraAllocationAmount, dateGenerated: allocationDate,
                    });
                }
            }

            batch.update(paymentRef, { courses: currentAllocations, allocated: true, allocatedAt: allocationDate });
            successCount += allocations.length;
            
        } catch (e: any) {
            errorCount += allocations.length;
            errors.push(`Rows for Payment #${paymentNumber}: ${e.message}`);
        }
    }
    
    if (successCount > 0) {
        await batch.commit();
        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported and processed ${successCount} allocation/enrollment records. Errors: ${errorCount}`,
        });
    }
    
    if (errorCount > 0) {
        return { error: `Import finished with errors. ${successCount} records processed, ${errorCount} failed.\n\nErrors:\n- ${errors.slice(0, 5).join('\n- ')}` };
    }

    revalidatePath('/admin/dashboard/finance');
    revalidatePath('/admin/dashboard/classes');
    revalidatePath('/admin/dashboard/enrollment');
    revalidatePath('/admin/dashboard/reports/accounts-payable');
    return { message: `Successfully processed ${successCount} records.` };
}

const normalizeHeader = (header: string) => {
    if (!header) return '';
    return header.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

export async function importGradeResults(prevState: ResultsImportState, formData: FormData): Promise<ResultsImportState> {
    const resultsJson = formData.get('resultsJson') as string;
    const classIdsJson = formData.get('classIdsJson') as string;
    
    let data;
    let classIds;
    try {
        data = JSON.parse(resultsJson);
        classIds = JSON.parse(classIdsJson);
    } catch (e) {
        return { error: 'Invalid data format submitted from form.' };
    }

    const validation = importResultsSchema.safeParse(data);
    if (!validation.success) {
        console.error("Result import validation error:", validation.error.flatten());
        return { error: 'The provided data has an invalid structure. Please check the file and try again.' };
    }
    
    const resultsData = validation.data;
    const fileHeaders = resultsData.length > 0 ? Object.keys(resultsData[0]) : [];

    try {
        const batch = writeBatch(firestore);
        let hasDataToSave = false;
        
        const classDocs = await Promise.all(classIds.map((id: string) => getDoc(doc(firestore, 'classes', id))));
        
        const studentNumberToClassMap = new Map<string, { classId: string, studentId: string }>();
        const allCourseModules: Record<string, { id: string; name: string }[]> = {};
        
        for (const classDoc of classDocs) {
            if (classDoc.exists()) {
                const classData = { id: classDoc.id, ...classDoc.data() } as ClassData;
                const course = await getCourseById(classData.courseId);
                allCourseModules[classDoc.id] = course?.modules || [];
                (classData.enrolledStudents || []).forEach(student => {
                    studentNumberToClassMap.set(student.studentNumber!, { classId: classData.id, studentId: student.studentId });
                });
            }
        }
        
        for (const row of resultsData) {
            const studentNumber = row['Student Number'];
            const classIdNumber = row['classIdNumber'];
            const classAssignmentId = row['classAssignmentId'];
            
            if (!studentNumber || !classIdNumber || !classAssignmentId) continue;
            
            const studentInfo = studentNumberToClassMap.get(studentNumber);
            const targetClassDoc = classDocs.find(c => c.data()?.classIdNumber === classIdNumber);

            if (!studentInfo || !targetClassDoc || !targetClassDoc.exists() || studentInfo.classId !== targetClassDoc.id) {
                console.warn(`Skipping row for student ${studentNumber} - not found in selected classes or class ID mismatch.`);
                continue;
            }

            const { classId, studentId } = studentInfo;
            const resultsDocRef = doc(firestore, 'classResults', `${classId}_${studentId}`);
            
            const modulesForFirestore: Record<string, any> = {};

            const relevantModules = allCourseModules[classId] || [];
            
            for (const module of relevantModules) {
                const normalizedModuleName = normalizeHeader(module.name);
                const fileHeader = fileHeaders.find(h => normalizeHeader(h) === normalizedModuleName);
                
                if (fileHeader) {
                    const mark = row[fileHeader];
                    if (mark !== null && mark !== undefined && !isNaN(Number(mark))) {
                        hasDataToSave = true;
                        if (!modulesForFirestore[module.id]) {
                            modulesForFirestore[module.id] = { moduleName: module.name };
                        }
                        if (classAssignmentId === 1) {
                            modulesForFirestore[module.id].finalMark = Number(mark);
                        } else if (classAssignmentId === 2) {
                            modulesForFirestore[module.id].practicalMark = Number(mark);
                        }
                    }
                }
            }
            
             if (Object.keys(modulesForFirestore).length > 0) {
                batch.set(resultsDocRef, {
                    classId,
                    studentId,
                    modules: modulesForFirestore,
                    updatedAt: new Date().toISOString(),
                }, { merge: true });
            }
        }

        if (!hasDataToSave) {
            return { error: 'No valid results found in the file to import.' };
        }

        await batch.commit();

        await logAction({
            action: 'import_data',
            user: { id: '', name: 'Admin Action', email: '' },
            details: `Imported grade results for ${classIds.length} classes.`,
        });

        revalidatePath(`/admin/dashboard/classes`);
        return { message: 'Results imported successfully for the selected classes.' };
    } catch (e) {
        console.error('Error importing grade results:', e);
        if (e instanceof Error && e.message.includes('permission-denied')) {
            return { error: 'Database permission denied.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}
