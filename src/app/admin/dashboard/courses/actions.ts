'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import * as admin from 'firebase-admin';

// Helper function to initialize Firebase Admin SDK
function initializeAdminApp() {
    if (admin.apps.length === 0) {
        const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (serviceAccountString) {
            try {
                const serviceAccount = JSON.parse(serviceAccountString);
                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount),
                });
            } catch (error) {
                console.error('Firebase Admin SDK initialization error:', error);
                admin.initializeApp();
            }
        } else {
            admin.initializeApp();
        }
    }
    return admin;
}

const CourseSchema = z.object({
  name: z.string().min(1, 'Course name is required.'),
  description: z.string().optional(),
  courseCode: z.string().min(1, 'Course code is required.'),
  price: z.coerce.number().positive('Price must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
});

const UpdateCourseSchema = z.object({
  name: z.string().min(1, 'Course name is required.'),
  description: z.string().optional(),
  psiraPrice: z.coerce.number().min(0, 'PSIRA Price must be a positive number.').optional(),
  imageUrl: z.string().optional(),
});

export type Course = z.infer<typeof CourseSchema> & {
    id: string;
    modules?: Module[];
    assignments?: Assignment[];
    imageUrl?: string;
    psiraPrice?: number;
};

export type Module = { 
    id: string;
    masterModuleId: string;
    name: string; 
    description?: string; 
    status: 'Pending' | 'Active' | 'Completed';
    date: string;
};

export type Assignment = {
    id: string;
    masterAssignmentId: string;
    name: string;
    description?: string;
    weight: number;
};

export type CourseActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    description?: string[];
    courseCode?: string[];
    price?: string[];
    validFrom?: string[];
    psiraPrice?: string[];
  }
};

export type ManageCourseActionState = {
    message?: string | null;
    error?: string | null;
    errors?: any;
};

export async function addCourse(prevState: CourseActionState, formData: FormData): Promise<CourseActionState> {
    const rawData = {
        name: formData.get('name'),
        description: formData.get('description'),
        courseCode: formData.get('courseCode'),
        price: formData.get('price'),
        validFrom: formData.get('validFrom'),
    };

    const validatedFields = CourseSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { name, description, courseCode, price, validFrom } = validatedFields.data;

    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();

        const courseData = {
            name,
            description: description || '',
            courseCode,
            modules: [],
            assignments: [],
            imageUrl: '',
        };

        const courseRef = await db.collection('courses').add(courseData);

        const priceData = {
            courseId: courseRef.id,
            price,
            validFrom,
            createdAt: new Date().toISOString(),
        };
        await db.collection('coursePrices').add(priceData);

        revalidatePath('/admin/dashboard/courses');
        revalidatePath('/admin/dashboard/prices');
        return { message: `Course "${name}" and its initial price have been added successfully.` };
    } catch (e) {
        console.error('Error adding course:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function updateCourse(courseId: string, prevState: CourseActionState, formData: FormData): Promise<CourseActionState> {
    const rawData: any = {
        name: formData.get('name'),
        description: formData.get('description'),
        psiraPrice: formData.get('psiraPrice')
    };
    
    if (rawData.psiraPrice === '' || rawData.psiraPrice === null) {
        delete rawData.psiraPrice;
    } else {
         rawData.psiraPrice = Number(rawData.psiraPrice);
    }
    
    const imageFile = formData.get('image') as File | undefined;
    if (imageFile && imageFile.size > 0) {
        try {
            const buffer = await imageFile.arrayBuffer();
            const base64 = Buffer.from(buffer).toString('base64');
            rawData.imageUrl = `data:${imageFile.type};base64,${base64}`;
        } catch (e) {
            console.error('Error processing image upload:', e);
            return { error: 'Failed to process image file.' };
        }
    }

    const validatedFields = UpdateCourseSchema.safeParse(rawData);

    if (!validatedFields.success) {
        return {
            error: 'Invalid course data.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }

    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        await db.collection('courses').doc(courseId).update(validatedFields.data);

        revalidatePath('/admin/dashboard/courses');
        revalidatePath(`/admin/dashboard/courses/${courseId}/edit`);

        return { message: 'Course updated successfully.' };
    } catch (e) {
        console.error('Error updating course:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function getCourses(): Promise<Course[]> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const snapshot = await db.collection('courses').get();
        return snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        })) as Course[];
    } catch (e) {
        console.error('Error fetching courses:', e);
        return [];
    }
}

export async function getCourseById(id: string): Promise<Course | null> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const doc = await db.collection('courses').doc(id).get();
        if (doc.exists) {
            return { id: doc.id, ...doc.data() } as Course;
        }
        return null;
    } catch (e) {
        console.error('Error fetching course by ID:', e);
        return null;
    }
}

export async function deleteCourse(courseId: string): Promise<{ error?: string, message?: string }> {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        await db.collection('courses').doc(courseId).delete();
        revalidatePath('/admin/dashboard/courses');
        return { message: 'Course deleted successfully.' };
    } catch (e) {
        console.error('Error deleting course:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function addModuleToCourse(courseId: string, prevState: ManageCourseActionState, formData: FormData) {
    const moduleId = formData.get('moduleId') as string;
    
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const courseRef = db.collection('courses').doc(courseId);
        const courseSnap = await courseRef.get();

        if (!courseSnap.exists) return { error: 'Course not found.' };
        
        const courseData = courseSnap.data() as Course;
        if ((courseData.modules || []).some(m => m.masterModuleId === moduleId)) {
            return { error: 'This module is already in the course.' };
        }

        const masterModuleSnap = await db.collection('modules').doc(moduleId).get();
        if (!masterModuleSnap.exists) return { error: 'Module not found.' };
        const masterModule = masterModuleSnap.data();

        const newModule: Module = {
            id: `mod_${Date.now()}`,
            masterModuleId: moduleId,
            name: masterModule?.description || 'Unnamed Module',
            description: masterModule?.description,
            status: 'Pending',
            date: new Date().toISOString(),
        };

        await courseRef.update({
            modules: admin.firestore.FieldValue.arrayUnion(newModule)
        });

        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Module added successfully.' };
    } catch (e) {
        console.error('Error adding module:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function addAllAvailableModulesToCourse(courseId: string, prevState: ManageCourseActionState, formData: FormData) {
    const moduleIds = formData.getAll('moduleIds') as string[];
    if (moduleIds.length === 0) return { error: 'No modules to add.' };
    
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const courseRef = db.collection('courses').doc(courseId);
        const courseSnap = await courseRef.get();
        if (!courseSnap.exists) return { error: 'Course not found.' };
        
        const courseData = courseSnap.data() as Course;
        const existingMasterModuleIds = new Set((courseData.modules || []).map(m => m.masterModuleId));

        const batch = db.batch();
        const newModules: Module[] = [];

        for (const moduleId of moduleIds) {
            if (existingMasterModuleIds.has(moduleId)) continue;
            
            const masterModuleSnap = await db.collection('modules').doc(moduleId).get();
            if (!masterModuleSnap.exists) continue;
            const masterModule = masterModuleSnap.data();

            newModules.push({
                id: `mod_${Date.now()}_${moduleId.substring(0,4)}`,
                masterModuleId: moduleId,
                name: masterModule?.description || 'Unnamed Module',
                description: masterModule?.description,
                status: 'Pending',
                date: new Date().toISOString(),
            });
        }

        if (newModules.length > 0) {
            await courseRef.update({
                modules: admin.firestore.FieldValue.arrayUnion(...newModules)
            });
        }

        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: `Successfully added ${newModules.length} modules.` };
    } catch (e) {
        console.error('Error adding modules:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function addAssignmentToCourse(courseId: string, prevState: ManageCourseActionState, formData: FormData) {
    const assignmentId = formData.get('assignmentId') as string;
    const weight = Number(formData.get('weight'));
    
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const courseRef = db.collection('courses').doc(courseId);
        const courseSnap = await courseRef.get();

        if (!courseSnap.exists) return { error: 'Course not found.' };
        
        const masterAssignmentSnap = await db.collection('assignments').doc(assignmentId).get();
        if (!masterAssignmentSnap.exists) return { error: 'Assignment not found.' };
        const masterAssignment = masterAssignmentSnap.data();

        const newAssignment: Assignment = {
            id: `asn_${Date.now()}`,
            masterAssignmentId: assignmentId,
            name: masterAssignment?.name || 'Unnamed Assignment',
            description: masterAssignment?.description,
            weight,
        };

        await courseRef.update({
            assignments: admin.firestore.FieldValue.arrayUnion(newAssignment)
        });

        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Assignment added successfully.' };
    } catch (e) {
        console.error('Error adding assignment:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function deleteModuleFromCourse(courseId: string, moduleId: string) {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const courseRef = db.collection('courses').doc(courseId);
        const courseSnap = await courseRef.get();

        if (!courseSnap.exists) return { error: 'Course not found.' };
        
        const modules = (courseSnap.data()?.modules || []) as Module[];
        const updatedModules = modules.filter(m => m.id !== moduleId);

        await courseRef.update({ modules: updatedModules });
        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Module removed.' };
    } catch (e) {
        console.error('Error deleting module:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function deleteAssignmentFromCourse(courseId: string, assignmentId: string) {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const courseRef = db.collection('courses').doc(courseId);
        const courseSnap = await courseRef.get();

        if (!courseSnap.exists) return { error: 'Course not found.' };
        
        const assignments = (courseSnap.data()?.assignments || []) as Assignment[];
        const updatedAssignments = assignments.filter(a => a.id !== assignmentId);

        await courseRef.update({ assignments: updatedAssignments });
        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Assignment removed.' };
    } catch (e) {
        console.error('Error deleting assignment:', e);
        return { error: 'An unexpected error occurred.' };
    }
}

export async function reorderCourseModules(courseId: string, moduleId: string, direction: 'up' | 'down') {
    try {
        const adminApp = initializeAdminApp();
        const db = adminApp.firestore();
        const courseRef = db.collection('courses').doc(courseId);
        const courseSnap = await courseRef.get();

        if (!courseSnap.exists) return { error: 'Course not found.' };
        
        const modules = [...(courseSnap.data()?.modules || [])] as Module[];
        const index = modules.findIndex(m => m.id === moduleId);

        if (index === -1) return { error: 'Module not found.' };

        if (direction === 'up' && index > 0) {
            [modules[index], modules[index - 1]] = [modules[index - 1], modules[index]];
        } else if (direction === 'down' && index < modules.length - 1) {
            [modules[index], modules[index + 1]] = [modules[index + 1], modules[index]];
        }

        await courseRef.update({ modules });
        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Modules reordered.' };
    } catch (e) {
        console.error('Error reordering modules:', e);
        return { error: 'An unexpected error occurred.' };
    }
}