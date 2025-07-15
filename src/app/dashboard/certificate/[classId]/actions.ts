
'use server';

import { firestore } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';


const calculateStudentAverage = (courseModules: any[], studentResults?: SavedResult): number | null => {
    if (!courseModules || courseModules.length === 0 || !studentResults) return null;
    
    const calculateModuleAverage = (finalMark?: number, practicalMark?: number): number | null => {
        const marks = [];
        if (finalMark !== undefined && finalMark !== null) marks.push(finalMark);
        if (practicalMark !== undefined && practicalMark !== null) marks.push(practicalMark);
        if (marks.length === 0) return null;
        const sum = marks.reduce((acc, mark) => acc + mark, 0);
        return sum / marks.length;
    };

    const moduleAverages = courseModules.map(module => {
        const moduleResult = studentResults.modules?.[module.id];
        if (!moduleResult) return null;
        return calculateModuleAverage(moduleResult.finalMark, moduleResult.practicalMark);
    }).filter((avg): avg is number => avg !== null);

    if (moduleAverages.length === 0) return null;
    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    return sum / moduleAverages.length;
};


export async function getStudentDashboardDataForClass(studentId: string, classId: string) {
    try {
        const classRef = doc(firestore, 'classes', classId);
        const classSnap = await getDoc(classRef);
        if (!classSnap.exists()) throw new Error('Class not found');
        const classData = { id: classSnap.id, ...classSnap.data() } as ClassData;

        const courseRef = doc(firestore, 'courses', classData.courseId);
        const courseSnap = await getDoc(courseRef);
        if (!courseSnap.exists()) throw new Error('Course not found');
        const course = { id: courseSnap.id, ...courseSnap.data() } as Course;
        
        const resultsRef = collection(firestore, 'classResults');
        const q = query(resultsRef, where('classId', '==', classId), where('studentId', '==', studentId));
        const querySnapshot = await getDocs(q);
        const studentResults = querySnapshot.empty ? null : querySnapshot.docs[0].data() as SavedResult;
        
        const companyDetails = await getCompanyDetails();
        
        const finalMark = calculateStudentAverage(course.modules || [], studentResults || undefined);
        const hasPassed = finalMark !== null && finalMark >= 60;

        return {
            classData,
            course,
            studentResults,
            companyDetails,
            hasPassed,
        };

    } catch (error) {
        console.error("Error fetching student data for class:", error);
        return {
            classData: null,
            course: null,
            studentResults: null,
            companyDetails: null,
            hasPassed: false,
        };
    }
}
