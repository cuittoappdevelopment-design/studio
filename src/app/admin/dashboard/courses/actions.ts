'use server';

import { z } from 'zod';
import { firestore } from '@/lib/firebase';
import { collection, addDoc, getDocs, doc, getDoc, updateDoc, arrayUnion, query, where, deleteDoc } from 'firebase/firestore';
import { revalidatePath } from 'next/cache';
import { getModuleById as getMasterModuleById } from '../modules/actions';
import { getAssignmentById as getMasterAssignmentById } from '../assignments/actions';

// --- Course Schema and Type ---
const CourseSchema = z.object({
  name: z.string().min(1, 'Course name is required.'),
  description: z.string().optional(),
  courseCode: z.string().min(1, 'Course code is required.'),
  price: z.coerce.number().positive('Price must be a positive number.'),
  validFrom: z.string().min(1, 'Effective date is required.'),
});

export type Course = z.infer<typeof CourseSchema> & {
    id: string;
    modules?: Module[];
    assignments?: Assignment[];
};

// --- Module Schema and Type ---
const AddModuleSchema = z.object({
    moduleId: z.string().min(1, 'Please select a module.'),
});

export type Module = { 
    id: string;
    masterModuleId: string;
    name: string; 
    description?: string; 
    status: 'Pending' | 'Active' | 'Completed';
    date: string;
};


// --- Assignment Schema and Type ---
const AssignmentSchema = z.object({
    assignmentId: z.string().min(1, 'Please select an assignment.'),
    weight: z.coerce.number().min(0, 'Weight must be positive.').max(100, 'Weight cannot exceed 100.'),
});
export type Assignment = {
    id: string;
    masterAssignmentId: string;
    name: string;
    description?: string;
    weight: number;
};

const UpdateAssignmentWeightSchema = z.object({
  weight: z.coerce.number().min(0, 'Weight must be positive.').max(100, 'Weight cannot exceed 100.'),
});


// --- State Types ---
export type CourseActionState = {
  message?: string | null;
  error?: string | null;
  errors?: {
    name?: string[];
    description?: string[];
    courseCode?: string[];
    price?: string[];
    validFrom?: string[];
  }
};

export type ManageCourseActionState = {
    message?: string | null;
    error?: string | null;
    errors?: any;
};

export type CourseDeleteState = {
    message?: string | null;
    error?: string | null;
};

export type CourseAssignmentActionState = {
    message?: string | null;
    error?: string | null;
    errors?: {
        weight?: string[];
    };
    reset_form?: boolean;
};

export type CourseModuleActionState = {
    message?: string | null;
    error?: string | null;
};


// --- Server Actions ---

/**
 * Adds a new course to the database, and automatically populates it with
 * relevant modules and default assignments.
 */
export async function addCourse(prevState: CourseActionState, formData: FormData): Promise<CourseActionState> {
    const validatedFields = CourseSchema.safeParse({
        name: formData.get('name'),
        description: formData.get('description'),
        courseCode: formData.get('courseCode'),
        price: formData.get('price'),
        validFrom: formData.get('validFrom'),
    });

    if (!validatedFields.success) {
        return {
            error: 'Invalid data provided.',
            errors: validatedFields.error.flatten().fieldErrors,
        };
    }
    
    const { name, description, courseCode, price, validFrom } = validatedFields.data;

    try {
        // 1. Create the initial course document
        const courseData = {
            name,
            description: description || '',
            courseCode,
            modules: [],
            assignments: [],
        };
        const courseRef = await addDoc(collection(firestore, 'courses'), courseData);

        // 2. Add the initial price for the course
        const priceData = {
            courseId: courseRef.id,
            price,
            validFrom,
            createdAt: new Date().toISOString(),
        };
        await addDoc(collection(firestore, 'coursePrices'), priceData);


        const modulesToAdd: Module[] = [];
        const assignmentsToAdd: Assignment[] = [];
        const currentDate = new Date().toISOString();

        // 3. If courseCode is provided, fetch and add corresponding active modules
        if (courseCode) {
            const modulesRef = collection(firestore, 'modules');
            const q = query(modulesRef, where('courseCode', '==', courseCode.toUpperCase()), where('active', '==', true));
            const modulesSnapshot = await getDocs(q);

            modulesSnapshot.forEach((doc) => {
                const masterModule = doc.data();
                const newModule: Module = {
                    id: `mod_${Date.now()}_${doc.id}`,
                    masterModuleId: doc.id,
                    name: masterModule.description,
                    description: masterModule.description,
                    status: 'Pending',
                    date: currentDate,
                };
                modulesToAdd.push(newModule);
            });
        }

        // 4. Fetch and add default assignments
        const requiredAssignments = ['Final Assessment', 'Practical Assessment', 'Class Test 1'];
        const assignmentsRef = collection(firestore, 'assignments');
        const qAssignments = query(assignmentsRef, where('name', 'in', requiredAssignments));
        const assignmentsSnapshot = await getDocs(qAssignments);

        assignmentsSnapshot.forEach((doc) => {
            const masterAssignment = doc.data();
            let weight = 0;
            if (masterAssignment.name === 'Final Assessment') {
                weight = 50;
            } else if (masterAssignment.name === 'Practical Assessment') {
                weight = 50;
            }

            const newAssignment: Assignment = {
                id: `asn_${Date.now()}_${doc.id}`,
                masterAssignmentId: doc.id,
                name: masterAssignment.name,
                description: masterAssignment.description || '',
                weight: weight,
            };
            assignmentsToAdd.push(newAssignment);
        });
        
        // 5. Update the course with the new modules and assignments
        if (modulesToAdd.length > 0 || assignmentsToAdd.length > 0) {
            await updateDoc(courseRef, {
                modules: modulesToAdd,
                assignments: assignmentsToAdd,
            });
        }

        revalidatePath('/admin/dashboard/courses');
        revalidatePath('/admin/dashboard/prices');
        return { message: `Course "${name}" and its initial price have been added successfully.` };
    } catch (e) {
        console.error('Error adding course:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

/**
 * Fetches all courses from the database.
 */
export async function getCourses(): Promise<Course[]> {
    try {
        const coursesSnapshot = await getDocs(collection(firestore, 'courses'));
        const coursesList = coursesSnapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name,
            description: doc.data().description,
            courseCode: doc.data().courseCode,
            modules: doc.data().modules || [],
            assignments: doc.data().assignments || [],
        }));
        return coursesList as Course[];
    } catch (e) {
        console.error('Error fetching courses:', e);
        return [];
    }
}

/**
 * Fetches a single course by its ID.
 */
export async function getCourseById(id: string): Promise<Course | null> {
    try {
        const courseRef = doc(firestore, 'courses', id);
        const docSnap = await getDoc(courseRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            return {
                id: docSnap.id,
                name: data.name,
                description: data.description,
                courseCode: data.courseCode,
                modules: data.modules || [],
                assignments: data.assignments || [],
            } as Course;
        }
        return null;
    } catch (e) {
        console.error('Error fetching course by ID:', e);
        return null;
    }
}


/**
 * Adds a module to a specific course.
 */
export async function addModuleToCourse(courseId: string, prevState: ManageCourseActionState, formData: FormData) {
    const validatedFields = AddModuleSchema.safeParse({
        moduleId: formData.get('moduleId'),
    });
    
    if (!validatedFields.success) {
        return { error: 'Invalid module data.', errors: validatedFields.error.flatten().fieldErrors };
    }
    
    try {
        const courseRef = doc(firestore, 'courses', courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists()) {
            return { error: 'Course not found.' };
        }
        
        const courseData = courseSnap.data() as Course;
        const alreadyExists = (courseData.modules || []).some(m => m.masterModuleId === validatedFields.data.moduleId);
        if (alreadyExists) {
            return { error: 'This module has already been added to the course.' };
        }

        const masterModule = await getMasterModuleById(validatedFields.data.moduleId);
        if (!masterModule) {
            return { error: 'The selected module could not be found.' };
        }

        const newModule: Module = {
            id: `mod_${Date.now()}`, // Simple unique ID
            masterModuleId: validatedFields.data.moduleId,
            name: masterModule.description,
            description: masterModule.description,
            status: 'Pending',
            date: new Date().toISOString(),
        };

        await updateDoc(courseRef, {
            modules: arrayUnion(newModule)
        });

        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Module added successfully.' };
    } catch (e) {
        console.error('Error adding module:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while adding the module.' };
    }
}

/**
 * Adds an assignment to a specific course.
 */
export async function addAssignmentToCourse(courseId: string, prevState: ManageCourseActionState, formData: FormData) {
    const validatedFields = AssignmentSchema.safeParse({
        assignmentId: formData.get('assignmentId'),
        weight: formData.get('weight'),
    });
    
    if (!validatedFields.success) {
        return { error: 'Invalid assignment data.', errors: validatedFields.error.flatten().fieldErrors };
    }
    
    try {
        const courseRef = doc(firestore, 'courses', courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists()) {
            return { error: 'Course not found.' };
        }
        
        const courseData = courseSnap.data() as Course;
        const existingAssignments = courseData.assignments || [];
        
        // Prevent duplicate assignments
        const alreadyExists = existingAssignments.some(a => a.masterAssignmentId === validatedFields.data.assignmentId);
        if (alreadyExists) {
            return { error: 'This assignment has already been added to the course.' };
        }

        // Prevent total weight from exceeding 100%
        const totalWeight = existingAssignments.reduce((sum, a) => sum + a.weight, 0);
        const newWeight = validatedFields.data.weight;
        if (totalWeight + newWeight > 100) {
            return { error: `Adding this assignment would exceed 100%. Current total weight is ${totalWeight}%.` };
        }
        
        const masterAssignment = await getMasterAssignmentById(validatedFields.data.assignmentId);
        if (!masterAssignment) {
            return { error: 'The selected assignment could not be found.' };
        }

        const newAssignment: Assignment = {
            id: `asn_${Date.now()}`,
            masterAssignmentId: validatedFields.data.assignmentId,
            name: masterAssignment.name,
            description: masterAssignment.description,
            weight: validatedFields.data.weight,
        };

        await updateDoc(courseRef, {
            assignments: arrayUnion(newAssignment)
        });
        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Assignment added successfully.' };
    } catch (e) {
        console.error('Error adding assignment:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while adding the assignment.' };
    }
}


/**
 * Deletes a course from the database.
 */
export async function deleteCourse(courseId: string): Promise<CourseDeleteState> {
    if (!courseId) {
        return { error: 'Course ID is missing.' };
    }

    try {
        const courseRef = doc(firestore, 'courses', courseId);
        await deleteDoc(courseRef);

        revalidatePath('/admin/dashboard/courses');
        return { message: 'Course deleted successfully.' };

    } catch (e) {
        console.error('Error deleting course:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred while deleting the course.' };
    }
}


/**
 * Updates the weight of a specific assignment within a course.
 */
export async function updateAssignmentInCourse(courseId: string, assignmentId: string, prevState: CourseAssignmentActionState, formData: FormData): Promise<CourseAssignmentActionState> {
    const validatedFields = UpdateAssignmentWeightSchema.safeParse({
        weight: formData.get('weight'),
    });

    if (!validatedFields.success) {
        return { 
            error: 'Invalid weight value.', 
            errors: validatedFields.error.flatten().fieldErrors
        };
    }

    try {
        const courseRef = doc(firestore, 'courses', courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists()) {
            return { error: 'Course not found.' };
        }

        const courseData = courseSnap.data() as Course;
        const assignments = courseData.assignments || [];
        
        const assignmentIndex = assignments.findIndex(a => a.id === assignmentId);
        if (assignmentIndex === -1) {
            return { error: 'Assignment not found in this course.' };
        }

        // Check that new weight doesn't cause total to exceed 100%
        const newWeight = validatedFields.data.weight;
        const otherAssignmentsWeight = assignments
            .filter(a => a.id !== assignmentId)
            .reduce((sum, a) => sum + a.weight, 0);

        if (otherAssignmentsWeight + newWeight > 100) {
            return { error: `Updating this weight would exceed 100%. The weight of other assignments is ${otherAssignmentsWeight}%.` };
        }

        assignments[assignmentIndex].weight = newWeight;

        await updateDoc(courseRef, { assignments });

        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Assignment weight updated successfully.', reset_form: true };
    } catch (e) {
        console.error('Error updating assignment in course:', e);
        if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}


/**
 * Deletes an assignment from a specific course.
 */
export async function deleteAssignmentFromCourse(courseId: string, assignmentId: string): Promise<CourseAssignmentActionState> {
    try {
        const courseRef = doc(firestore, 'courses', courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists()) {
            return { error: 'Course not found.' };
        }

        const courseData = courseSnap.data() as Course;
        let assignments = courseData.assignments || [];
        
        const updatedAssignments = assignments.filter(a => a.id !== assignmentId);

        if (updatedAssignments.length === assignments.length) {
            return { error: 'Assignment not found in this course.' };
        }

        await updateDoc(courseRef, { assignments: updatedAssignments });

        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Assignment removed from course successfully.' };
    } catch (e) {
        console.error('Error deleting assignment from course:', e);
         if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}

/**
 * Deletes a module from a specific course.
 */
export async function deleteModuleFromCourse(courseId: string, moduleId: string): Promise<CourseModuleActionState> {
    try {
        const courseRef = doc(firestore, 'courses', courseId);
        const courseSnap = await getDoc(courseRef);

        if (!courseSnap.exists()) {
            return { error: 'Course not found.' };
        }

        const courseData = courseSnap.data() as Course;
        let modules = courseData.modules || [];
        
        const updatedModules = modules.filter(m => m.id !== moduleId);

        if (updatedModules.length === modules.length) {
            return { error: 'Module not found in this course.' };
        }

        await updateDoc(courseRef, { modules: updatedModules });

        revalidatePath(`/admin/dashboard/courses/${courseId}`);
        return { message: 'Module removed from course successfully.' };
    } catch (e) {
        console.error('Error deleting module from course:', e);
         if (e instanceof Error && (e.message.includes('permission-denied') || e.message.includes('insufficient permissions'))) {
            return { error: 'Database permission denied. Please check your Firestore security rules.' };
        }
        return { error: 'An unexpected error occurred.' };
    }
}
