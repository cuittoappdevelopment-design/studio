
'use server';

import { firestore } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { getCompanyDetails } from '@/app/admin/dashboard/company/actions';
import { getUsers, type UserData } from '@/app/admin/dashboard/actions';
import type { ClassData } from '@/app/admin/dashboard/classes/actions';
import type { Course } from '@/app/admin/dashboard/courses/actions';
import type { SavedResult } from '@/app/admin/dashboard/classes/[id]/results/actions';


const calculateStudentAverage = (courseModules: any[], studentResults?: SavedResult): number | null => {
    if (!courseModules || courseModules.length === 0 || !studentResults?.modules) return null;
    
    const calculateModuleAverage = (finalMark?: number, practicalMark?: number): number | null => {
        const marks = [];
        if (finalMark !== undefined && finalMark !== null && !isNaN(finalMark)) marks.push(finalMark);
        if (practicalMark !== undefined && practicalMark !== null && !isNaN(practicalMark)) marks.push(practicalMark);

        if (marks.length === 0) return null;
        
        const sum = marks.reduce((acc, mark) => acc + mark, 0);
        return sum / marks.length;
    };

    const moduleAverages = courseModules.map(module => {
        const moduleResult = studentResults.modules?.[module.id];
        // A student must have a result for every module to get an overall average
        if (!moduleResult) return null;
        
        const moduleAverage = calculateModuleAverage(moduleResult.finalMark, moduleResult.practicalMark);
        
        // A student must pass every individual module average
        if (moduleAverage === null || moduleAverage < 60) return null;

        return moduleAverage;
    }).filter((avg): avg is number => avg !== null);
    
    // If the number of passed module averages does not match the total number of modules,
    // the student hasn't passed the whole course.
    if (moduleAverages.length !== courseModules.length) return null;

    if (moduleAverages.length === 0) return null;

    const sum = moduleAverages.reduce((acc, avg) => acc + avg, 0);
    return sum / moduleAverages.length;
};

const calculateModuleAverage = (finalMark?: number, practicalMark?: number): number | null => {
    const marks = [];
    if (finalMark !== undefined && finalMark !== null) marks.push(finalMark);
    if (practicalMark !== undefined && practicalMark !== null) marks.push(practicalMark);
    if (marks.length === 0) return null;
    const sum = marks.reduce((acc, mark) => acc + mark, 0);
    return sum / marks.length;
};

const calculateAllModuleAverages = (
    enrolledStudents: ClassData['enrolledStudents'],
    courseModules: Course['modules'],
    allClassResults: Record<string, SavedResult>
): Record<string, number | null> => {
    const averages: Record<string, number | null> = {};
    (courseModules || []).forEach(module => {
        const moduleMarks = enrolledStudents
            .map(student => {
                const studentModuleResult = allClassResults[student.studentId]?.modules?.[module.id];
                if (!studentModuleResult) return null;
                return calculateModuleAverage(studentModuleResult.finalMark, studentModuleResult.practicalMark);
            })
            .filter((avg): avg is number => avg !== null);

        if (moduleMarks.length === 0) {
            averages[module.id] = null;
        } else {
            const sum = moduleMarks.reduce((acc, mark) => acc + mark, 0);
            averages[module.id] = sum / moduleMarks.length;
        }
    });
    return averages;
};

async function getResultsForClass(classId: string): Promise<Record<string, SavedResult>> {
    try {
        const resultsRef = collection(firestore, 'classResults');
        const q = query(resultsRef, where('classId', '==', classId));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            return {};
        }

        const resultsMap: Record<string, SavedResult> = {};
        querySnapshot.forEach(doc => {
            const data = doc.data();
            resultsMap[data.studentId] = {
                modules: data.modules || {},
                updatedAt: data.updatedAt,
                resultSheetImageUri: data.resultSheetImageUri,
            };
        });

        return resultsMap;
    } catch (e) {
        console.error('Error fetching results:', e);
        return {};
    }
}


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
        
        const [allClassResults, companyDetails, allUsers] = await Promise.all([
            getResultsForClass(classId),
            getCompanyDetails(),
            getUsers(),
        ]);
        
        const studentResults = allClassResults[studentId] || null;
        
        const instructor = allUsers.find(u => u.id === classData.instructorId);
        const trainingManager = allUsers.find(u => u.id === classData.trainingManagerId);
        
        const finalMark = calculateStudentAverage(course.modules || [], studentResults || undefined);
        const hasPassed = finalMark !== null && finalMark >= 60;
        
        const classModuleAverages = calculateAllModuleAverages(classData.enrolledStudents, course.modules || [], allClassResults);

        return {
            classData,
            course,
            studentResults,
            companyDetails,
            instructor,
            trainingManager,
            hasPassed,
            classModuleAverages,
        };

    } catch (error) {
        console.error("Error fetching student data for class:", error);
        return {
            classData: null,
            course: null,
            studentResults: null,
            companyDetails: null,
            instructor: undefined,
            trainingManager: undefined,
            hasPassed: false,
            classModuleAverages: {},
        };
    }
}
