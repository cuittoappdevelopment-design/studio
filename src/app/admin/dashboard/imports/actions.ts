

'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, writeBatch, query, where, runTransaction, getDoc, updateDoc, arrayUnion, limit } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { type UserData } from '../actions';
import { add, format, parseISO, addBusinessDays, isValid, areIntervalsOverlapping } from 'date-fns';
import { getCurrentPsiraReportPrice } from '../psira-prices/actions';
import { getStudentCreditBalance } from '../finance/actions';
import { getCourses, getCourseById } from '../courses/actions';
import { unenrollStudent } from '../classes/actions';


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

    revalidatePath('/admin/dashboard/users');
    revalidatePath('/admin/dashboard/students');

    let finalMessage = `Successfully imported ${successCount} user records.`;
    if (skipped.length > 0) {
        finalMessage += ` ${skipped.length} record(s) were skipped because the user already had the specified role: ${skipped.slice(0,5).join(', ')}.`;
    }

    if (errorCount > 0) {
        const errorDetails = `Import finished with issues. ${successCount} records imported, ${skipped.length} skipped, and ${errorCount} failed.\n\nErrors:\n- ${errors.slice(0,5).join('\n- ')}`;
        return { error: errorDetails };
    }
    
    return { message: finalMessage };
}

const ResultRowSchema = z.record(z.string(), z.coerce.number().min(60).max(100).optional().nullable());
const importResultsSchema = z.array(ResultRowSchema);

export type ResultsImportState = {
  message?: string | null;
  error?: string | null;
  errors?: z.ZodIssue[];
};

export async function importResults(classId: string, courseModules: { id: string, name: string}[], data: any[]): Promise<ResultsImportState> {
    const validation = importResultsSchema.safeParse(data);
    if (!validation.success) {
        console.error("Result import validation error:", validation.error.flatten());
        return { error: 'The provided data has an invalid structure. Please check the file and try again.' };
    }
    
    const resultsData = validation.data;
    
    try {
        const batch = writeBatch(firestore);
        let hasDataToSave = false;

        for (const row of resultsData) {
            const studentId = row['Student ID'] as string | undefined;
            if (!studentId) continue;

            const resultsDocRef = doc(firestore, 'classResults', `${classId}_${studentId}`);
            
            const modulesForFirestore: Record<string, any> = {};

            for (const module of courseModules) {
                 // The header in Excel might be 'Module Name (T)' or 'Module Name (P)'
                const finalMarkKey = `${module.name} (T)`;
                const practicalMarkKey = `${module.name} (P)`;

                const finalMark = row[finalMarkKey];
                const practicalMark = row[practicalMarkKey];
                
                if (finalMark !== undefined || practicalMark !== undefined) {
                    hasDataToSave = true;
                    modulesForFirestore[module.id] = {
                        moduleName: module.name,
                        finalMark: finalMark ?? null,
                        practicalMark: practicalMark ?? null,
                    };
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

export async function importAndAllocatePayments(data: any[]): Promise<{ message?: string; error?: string }> {
    const validation = ImportedAllocationsArraySchema.safeParse(data);
    if (!validation.success) {
        const errorMessages = validation.error.issues.map(issue => `Row ${Number(issue.path[0]) + 2}: Invalid data for field '${issue.path[1]}' (${issue.message}).`);
        return { error: `The file has an invalid structure.\n\nDetails:\n- ${[...new Set(errorMessages)].join('\n- ')}` };
    }

    const allocationsToImport = validation.data;
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];
    
    const batch = writeBatch(firestore);

    for (const [index, alloc] of allocationsToImport.entries()) {
        const rowNum = index + 2;
        try {
            const isCancellation = alloc.courseCancelled?.trim().toLowerCase() === 'cancelled';

            const userQuery = query(collection(firestore, 'users'), where('studentNumber', '==', alloc.studentNumber.trim()), limit(1));
            const classQuery = query(collection(firestore, 'classes'), where('classIdNumber', '==', alloc.classIdNumber), limit(1));
            
            const [userSnap, classSnap] = await Promise.all([
                getDocs(userQuery),
                getDocs(classQuery),
            ]);

            if (userSnap.empty) throw new Error(`Student with number '${alloc.studentNumber.trim()}' not found.`);
            const userDoc = userSnap.docs[0];
            const userData = userDoc.data() as UserData;
            
            if (classSnap.empty) throw new Error(`Class with ID number '${alloc.classIdNumber}' not found.`);
            const classDoc = classSnap.docs[0];
            const classData = classDoc.data();

            if (isCancellation) {
                // This function needs to be adapted to work with batch writes or run its own transaction.
                // For simplicity in this fix, we'll perform it separately. This is less atomic but will work.
                await unenrollStudent(classDoc.id, userDoc.id);
                successCount++;
                continue; // Move to next row
            }

            // --- ALL READS MUST HAPPEN BEFORE ANY WRITES ---

            const paymentQuery = query(collection(firestore, 'payments'), where('paymentNumber', '==', alloc.paymentNumber), limit(1));
            const paymentSnap = await getDocs(paymentQuery);
            if (paymentSnap.empty) throw new Error(`Payment with code '${alloc.paymentNumber}' not found.`);
            const paymentDoc = paymentSnap.docs[0];
            const paymentData = paymentDoc.data();
            
            const courseDoc = await getDoc(doc(firestore, 'courses', classData.courseId));
            if (!courseDoc.exists()) throw new Error(`Course details for class '${alloc.classIdNumber}' could not be found.`);
            const course = courseDoc.data();

            // Verify data integrity before proceeding
            const paymentStudentNumberTrimmed = paymentData.studentNumber?.trim();
            if (alloc.studentNumber.trim() !== paymentStudentNumberTrimmed) {
                throw new Error(`Student number mismatch. File has "${alloc.studentNumber.trim()}" but payment record #${alloc.paymentNumber} belongs to student "${paymentStudentNumberTrimmed}".`);
            }
            if (course.courseCode.toUpperCase() !== alloc.courseCode.toUpperCase()) {
                 throw new Error(`The provided course code '${alloc.courseCode}' does not match the course code '${course.courseCode}' of the found class '${alloc.classIdNumber}'.`);
            }
            
            const allocationDate = alloc.allocatedAt ? alloc.allocatedAt.toISOString() : new Date().toISOString();
            const courseAllocationAmount = alloc.courseAmount ?? paymentData.amount - (alloc.psiraAmount ?? 0);
            const psiraAllocationAmount = alloc.psiraAmount ?? 0;
            if (courseAllocationAmount + psiraAllocationAmount > paymentData.amount + 0.001) {
                throw new Error(`The sum of course amount (${courseAllocationAmount}) and PSIRA amount (${psiraAllocationAmount}) exceeds the total payment amount of ${paymentData.amount}.`);
            }

            // --- PREPARE ALL WRITES ---
            const existingAllocations = paymentData.courses || [];
            const newAllocationsToSave = [...existingAllocations];

            const courseAllocationId = `ALC${String(paymentData.paymentNumber).padStart(5, '0')}-${course.courseCode}`.toUpperCase();
            
            // Check if this specific course allocation already exists to prevent duplicates
            if (!newAllocationsToSave.some(a => a.allocationId === courseAllocationId)) {
                newAllocationsToSave.push({
                    allocationId: courseAllocationId,
                    courseId: classData.courseId,
                    courseName: course.name,
                    coursePrice: course.price || 0,
                    allocatedAmount: courseAllocationAmount,
                    isPsiraFee: false,
                });
            }
            
            if (psiraAllocationAmount > 0) {
                const psiraAllocationId = `ALC${String(paymentData.paymentNumber).padStart(5, '0')}-PSIRA-${course.courseCode}`.toUpperCase();
                 if (!newAllocationsToSave.some(a => a.allocationId === psiraAllocationId)) {
                    newAllocationsToSave.push({
                        allocationId: psiraAllocationId,
                        courseId: 'PSIRA_REPORT',
                        courseName: `PSIRA Course Report Fee for ${course.name}`,
                        coursePrice: psiraAllocationAmount,
                        allocatedAmount: psiraAllocationAmount,
                        isPsiraFee: true,
                    });
                }
            }
            
            const newEnrolledStudent = {
                studentId: userDoc.id,
                studentName: userData.name,
                studentNumber: userData.studentNumber || null,
                identityNumber: userData.identityNumber || null,
                enrolledAt: new Date().toISOString(),
            };
            
            const payablesRef = collection(firestore, 'accountsPayable');
            // Add payable for course fee
            const coursePayableRef = doc(payablesRef);
            batch.set(coursePayableRef, {
                studentId: userDoc.id,
                studentName: userData.name,
                studentNumber: userData.studentNumber,
                classId: classDoc.id,
                courseId: classData.courseId,
                courseName: classData.courseName,
                classCode: classData.classCode,
                type: 'Course Fee',
                amount: courseAllocationAmount,
                dateGenerated: allocationDate,
            });
            
            // Add payable for PSIRA fee
            if (psiraAllocationAmount > 0) {
                 const psiraPayableRef = doc(payablesRef);
                 batch.set(psiraPayableRef, {
                    studentId: userDoc.id,
                    studentName: userData.name,
                    studentNumber: userData.studentNumber,
                    classId: classDoc.id,
                    courseId: classData.courseId,
                    courseName: classData.courseName,
                    classCode: classData.classCode,
                    type: 'PSIRA Fee',
                    amount: psiraAllocationAmount,
                    dateGenerated: allocationDate,
                 });
            }

            // Add writes to the batch
            batch.update(paymentDoc.ref, {
                courses: newAllocationsToSave,
                allocated: true,
                allocatedAt: allocationDate,
            });
            batch.update(classDoc.ref, {
                enrolledStudents: arrayUnion(newEnrolledStudent)
            });

            successCount++;

        } catch (e: any) {
            errorCount++;
            errors.push(`Row ${rowNum}: ${e.message}`);
        }
    }
    
    // Commit all successful writes at once
    if (successCount > 0) {
        await batch.commit();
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

