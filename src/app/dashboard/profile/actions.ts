'use server';

import { firestore } from '@/lib/firebase';
import { collection, query, getDocs, limit } from 'firebase/firestore';
import type { UserData } from '@/app/admin/dashboard/actions';

// This is a placeholder for a real authentication system.
// In a real app, you would get the logged-in user's ID from their session.
// Here, we're fetching the first non-admin user to represent the "logged-in" user for the profile page.
export async function getUserProfile(): Promise<UserData | null> {
    try {
        const usersRef = collection(firestore, 'users');
        
        // Since we can't query for "role is not admin", we fetch a few users
        // and find the first one who isn't an admin. This is more likely to
        // show a representative user profile than the admin's.
        const q = query(usersRef, limit(10));
        const querySnapshot = await getDocs(q);

        const userDoc = querySnapshot.docs.find(doc => {
            const data = doc.data();
            const roles = data.roles || [];
            return !roles.includes('admin');
        });

        if (!userDoc) {
            console.warn("No non-admin user found for profile page. If you are an admin, please create a separate user account to see a representative profile.");
            return null;
        }
        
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
