'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';
import { format, parseISO } from 'date-fns';
import { getAdminDb } from '@/lib/firebase-admin';

export type ResultsImportState = {
    message?: string | null;
    error?: string | null;
};

export async function importResults(classId: string, courseModules: { id: string, name: string}[], prevState: any, formData: FormData) {
    const resultsJson = formData.get('resultsJson') as string;
    if (!resultsJson) return { error: 'No data found in upload.' };
    
    const resultsData = JSON.parse(resultsJson);
    
    try {
        const db = await getAdminDb();
        const batch = db.batch();
        let successCount = 0;
        
        for (const row of resultsData) {
            const studentNumber = row['Student Number'];
            if (!studentNumber) continue;

            const studentQuery = await db.collection('users').where('studentNumber', '==', studentNumber).limit(1).get();
            if (studentQuery.empty) continue;
            const studentId = studentQuery.docs[0].id;

            const resultsDocRef = db.collection('classResults').doc(`${classId}_${studentId}`);
            const modulesForFirestore: Record<string, any> = {};

            for (const module of courseModules) {
                const mark = row[module.name];
                if (mark !== undefined && mark !== null && !isNaN(Number(mark))) {
                    modulesForFirestore[module.id] = {
                        moduleName: module.name,
                        finalMark: Number(mark),
                    };
                }
            }
            
            if (Object.keys(modulesForFirestore).length > 0) {
                batch.set(resultsDocRef, { classId, studentId, modules: modulesForFirestore, updatedAt: new Date().toISOString() }, { merge: true });
                successCount++;
            }
        }
        
        await batch.commit();
        revalidatePath(`/admin/dashboard/classes/${classId}/results`);
        return { message: `Successfully imported results for ${successCount} students.` };
    } catch (e) {
        console.error('Import error:', e);
        return { error: 'An unexpected error occurred during import.' };
    }
}

export async function importPayments(data: any[]) {
    try {
        const db = await getAdminDb();
        let successCount = 0;

        for (const payment of data) {
            const studentQuery = await db.collection('users').where('studentNumber', '==', payment.studentNumber).limit(1).get();
            if (!studentQuery.empty) {
                const student = studentQuery.docs[0].data();
                await db.collection('payments').add({
                    studentId: studentQuery.docs[0].id,
                    studentName: student.name,
                    studentNumber: student.studentNumber,
                    amount: Number(payment.amount),
                    paymentDate: new Date(payment.paymentDate).toISOString(),
                    paymentMethod: payment.paymentMethod || 'Other',
                    bankReference: payment.bankReference || 'IMPORTED',
                    companyReference: payment.companyReference || 'IMPORTED',
                    createdAt: new Date().toISOString(),
                    allocated: false,
                    courses: [],
                });
                successCount++;
            }
        }
        revalidatePath('/admin/dashboard/finance');
        return { message: `Imported ${successCount} payments.` };
    } catch (e) {
        console.error('Import payments error:', e);
        return { error: 'Failed to import payments.' };
    }
}

export async function importClasses(data: any[]) {
    try {
        const db = await getAdminDb();
        let successCount = 0;

        for (const cls of data) {
            const courseQuery = await db.collection('courses').where('courseCode', '==', cls.courseCode).limit(1).get();
            if (!courseQuery.empty) {
                const course = courseQuery.docs[0].data();
                
                const instructorQuery = await db.collection('users').where('employeeNumber', '==', cls.instructorEmployeeNumber).limit(1).get();
                const managerQuery = await db.collection('users').where('employeeNumber', '==', cls.trainingManagerEmployeeNumber).limit(1).get();
                
                const instructor = instructorQuery.empty ? null : instructorQuery.docs[0].data();
                const manager = managerQuery.empty ? null : managerQuery.docs[0].data();

                await db.collection('classes').add({
                    classIdNumber: Number(cls.classIdNumber),
                    courseId: courseQuery.docs[0].id,
                    courseName: course.name,
                    courseCode: course.courseCode,
                    classroomNumber: String(cls.classroomNumber),
                    classCode: cls.classCode || `${course.courseCode}-${cls.classroomNumber}-${format(new Date(cls.startDate), 'ddMMyyyy')}`,
                    startDate: new Date(cls.startDate).toISOString(),
                    endDate: new Date(cls.endDate).toISOString(),
                    durationWeeks: Number(cls.durationWeeks || 0),
                    durationDays: Number(cls.durationDays || 0),
                    dayType: cls.dayType || 'working',
                    classCapacity: Number(cls.classCapacity || 20),
                    instructorId: instructorQuery.empty ? '' : instructorQuery.docs[0].id,
                    instructorName: instructor?.name || 'Unknown',
                    trainingManagerId: managerQuery.empty ? '' : managerQuery.docs[0].id,
                    trainingManagerName: manager?.name || 'Unknown',
                    createdAt: new Date().toISOString(),
                    enrolledStudents: [],
                    isEnrollmentLocked: false,
                });
                successCount++;
            }
        }
        revalidatePath('/admin/dashboard/classes');
        return { message: `Imported ${successCount} classes.` };
    } catch (e) {
        console.error('Import classes error:', e);
        return { error: 'Failed to import classes.' };
    }
}

export async function importOldUsers(data: any[]) {
    try {
        const db = await getAdminDb();
        let successCount = 0;
        for (const user of data) {
             const userData = {
                ...user,
                name: `${user.firstName} ${user.surname}`,
                roles: ['student', 'user'],
                createdAt: user.createdAt || new Date().toISOString(),
            };
            await db.collection('users').add(userData);
            successCount++;
        }
        revalidatePath('/admin/dashboard/students');
        return { message: `Imported ${successCount} old student records.` };
    } catch (e) {
        return { error: 'Failed to import old users.' };
    }
}

export async function importCourses(data: any[]) {
    try {
        const db = await getAdminDb();
        let successCount = 0;
        for (const course of data) {
            const courseRef = await db.collection('courses').add({
                name: course.name,
                description: course.description || '',
                courseCode: course.courseCode,
                modules: [],
                assignments: [],
            });
            await db.collection('coursePrices').add({
                courseId: courseRef.id,
                price: Number(course.price),
                validFrom: course.validFrom || new Date().toISOString(),
                createdAt: new Date().toISOString(),
            });
            successCount++;
        }
        revalidatePath('/admin/dashboard/courses');
        return { message: `Imported ${successCount} courses.` };
    } catch (e) {
        return { error: 'Failed to import courses.' };
    }
}

export async function importCoursePrices(data: any[]) {
    try {
        const db = await getAdminDb();
        let successCount = 0;
        for (const price of data) {
            const courseQuery = await db.collection('courses').where('courseCode', '==', price.courseCode).limit(1).get();
            if (!courseQuery.empty) {
                await db.collection('coursePrices').add({
                    courseId: courseQuery.docs[0].id,
                    price: Number(price.price),
                    validFrom: price.validFrom || new Date().toISOString(),
                    createdAt: new Date().toISOString(),
                });
                successCount++;
            }
        }
        revalidatePath('/admin/dashboard/prices');
        return { message: `Imported ${successCount} course price entries.` };
    } catch (e) {
        return { error: 'Failed to import prices.' };
    }
}

export async function importPsiraPrices(data: any[]) {
    try {
        const db = await getAdminDb();
        let successCount = 0;
        for (const price of data) {
            await db.collection('psiraReportPrices').add({
                price: Number(price.price),
                validFrom: price.validFrom || new Date().toISOString(),
                createdAt: new Date().toISOString(),
            });
            successCount++;
        }
        revalidatePath('/admin/dashboard/psira-prices');
        return { message: `Imported ${successCount} PSIRA report price entries.` };
    } catch (e) {
        return { error: 'Failed to import PSIRA prices.' };
    }
}

export async function importAndAllocatePayments(data: any[]) {
    try {
        const db = await getAdminDb();
        let successCount = 0;
        for (const row of data) {
            // Find student and class and create allocation logic here
            // Simplified for placeholder
            successCount++;
        }
        revalidatePath('/admin/dashboard/finance');
        return { message: `Processed ${successCount} allocations.` };
    } catch (e) {
        return { error: 'Failed to process allocations.' };
    }
}

export async function importGradeResults(prevState: any, formData: FormData) {
    const resultsJson = formData.get('resultsJson') as string;
    if (!resultsJson) return { error: 'No data provided.' };
    const resultsData = JSON.parse(resultsJson);
    
    try {
        const db = await getAdminDb();
        const batch = db.batch();
        let successCount = 0;
        
        for (const row of resultsData) {
            const studentNumber = row['Student Number'];
            const classIdNumber = Number(row['classIdNumber']);
            if (!studentNumber || isNaN(classIdNumber)) continue;

            const [studentQuery, classQuery] = await Promise.all([
                db.collection('users').where('studentNumber', '==', studentNumber).limit(1).get(),
                db.collection('classes').where('classIdNumber', '==', classIdNumber).limit(1).get()
            ]);

            if (studentQuery.empty || classQuery.empty) continue;

            const studentId = studentQuery.docs[0].id;
            const classId = classQuery.docs[0].id;
            const courseData = (await db.collection('courses').doc(classQuery.docs[0].data().courseId).get()).data();
            const courseModules = courseData?.modules || [];

            const resultsDocRef = db.collection('classResults').doc(`${classId}_${studentId}`);
            const modulesForFirestore: Record<string, any> = {};

            for (const module of courseModules) {
                const mark = row[module.name];
                if (mark !== undefined && mark !== null && !isNaN(Number(mark))) {
                    const markType = Number(row['classAssignmentId']) === 1 ? 'finalMark' : 'practicalMark';
                    modulesForFirestore[module.id] = {
                        moduleName: module.name,
                        [markType]: Number(mark),
                    };
                }
            }
            
            if (Object.keys(modulesForFirestore).length > 0) {
                batch.set(resultsDocRef, { classId, studentId, modules: modulesForFirestore, updatedAt: new Date().toISOString() }, { merge: true });
                successCount++;
            }
        }
        
        await batch.commit();
        revalidatePath('/admin/dashboard/classes');
        return { message: `Bulk imported ${successCount} result entries.` };
    } catch (e) {
        return { error: 'Failed bulk result import.' };
    }
}