


'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, writeBatch, query, where, runTransaction } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import type { UserData } from '../../actions';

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
                    if (!existingUserDoc || userWithPsira.id !== existingUserDoc.id) {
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
        finalMessage += ` ${skipped.length} record(s) were skipped because the user already had the specified role: ${skipped.join(', ')}.`;
    }

    if (errorCount > 0) {
        const errorDetails = `Import finished with issues. ${successCount} records imported, ${skipped.length} skipped, and ${errorCount} failed.\n\nErrors:\n- ${errors.join('\n- ')}`;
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
  courseCode: z.string().min(1, "Course code is required."),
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
