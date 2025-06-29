'use server';

import { firestore } from '@/lib/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import type { UserData } from '@/app/admin/dashboard/actions';

// This is a placeholder for a real authentication system.
// It fetches the first student found in the database to represent the logged-in user.
export async function getUserProfile(): Promise<UserData | null> {
    try {
        const usersRef = collection(firestore, 'users');
        const q = query(usersRef, where('roles', 'array-contains', 'student'), limit(1));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            console.warn("No student user found for profile page.");
            return null;
        }

        const userDoc = querySnapshot.docs[0];
        const data = userDoc.data();

        return {
            id: userDoc.id,
            name: data.name,
            email: data.email,
            roles: data.roles || [],
            studentNumber: data.studentNumber,
            employeeNumber: data.employeeNumber,
            identityNumber: data.identityNumber,
            payrollNumber: data.payrollNumber,
        } as UserData;

    } catch (e) {
        console.error('Error fetching user profile: ', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            console.error("Firestore permission denied. Check your security rules.");
        }
        return null;
    }
}
