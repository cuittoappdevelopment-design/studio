
'use server';

import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, limit, doc, getDoc } from 'firebase/firestore';
import type { UserData } from '@/app/admin/dashboard/actions';
import { getPaymentsForStudent, getAccountsPayable } from '@/app/admin/dashboard/finance/actions';
import { getClassesForStudent } from '@/app/admin/dashboard/classes/actions';
import { getAllClassResults } from '@/app/admin/dashboard/classes/[id]/results/actions';
import { getCoursesWithCurrentPrices } from '@/app/admin/dashboard/prices/actions';
import { getCurrentPsiraReportPrice } from '@/app/admin/dashboard/psira-prices/actions';

export async function getUserProfileByEmail(email: string): Promise<UserData | null> {
    if (!email) {
        return null;
    }

    try {
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('email', '==', email), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            console.warn(`No user found with email: ${email}`);
            return null;
        }
        
        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();

        return {
            id: userDoc.id,
            name: data.name,
            firstName: data.firstName,
            surname: data.surname,
            email: data.email,
            roles: data.roles || [],
            studentNumber: data.studentNumber,
            employeeNumber: data.employeeNumber,
            userNumber: data.userNumber,
            identityNumber: data.identityNumber,
            payrollNumber: data.payrollNumber,
            address: data.address,
            cellNumber: data.cellNumber,
            idPhotoDataUri: data.idPhotoDataUri,
            psiraNumber: data.psiraNumber,
            authCode: data.authCode,
            createdAt: data.createdAt,
        } as UserData;

    } catch (e) {
        console.error('Error fetching user profile by email: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            console.error("Firestore permission denied. Check your security rules.");
        }
        return null;
    }
}

export async function getStudentDashboardData(studentId: string) {
    if (!studentId) {
        return {
            paymentHistory: [],
            classHistory: [],
            allResults: {},
            coursesWithPrices: [],
            currentPsiraPrice: null,
            payableHistory: [],
        };
    }
    
    const studentDoc = await getDoc(doc(firestore, 'users', studentId));
    if (!studentDoc.exists()) {
         return {
            paymentHistory: [],
            classHistory: [],
            allResults: {},
            coursesWithPrices: [],
            currentPsiraPrice: null,
            payableHistory: [],
        };
    }
    const studentData = studentDoc.data();


    // Await all promises in parallel for better performance
    const [
        paymentHistory,
        classHistory,
        allResults,
        coursesWithPrices,
        currentPsiraPrice,
        allPayables
    ] = await Promise.all([
        getPaymentsForStudent(studentId),
        getClassesForStudent(studentId),
        getAllClassResults(),
        getCoursesWithCurrentPrices(),
        getCurrentPsiraReportPrice(),
        getAccountsPayable()
    ]);
    
    const payableHistory = allPayables.filter(p => p.studentNumber === studentData.studentNumber);

    return {
        paymentHistory,
        classHistory,
        allResults,
        coursesWithPrices,
        currentPsiraPrice,
        payableHistory,
    };
}
