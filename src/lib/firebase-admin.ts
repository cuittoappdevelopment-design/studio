
'use server';

import * as admin from 'firebase-admin';

let app: admin.app.App;

async function initializeAdminApp() {
    if (admin.apps.length > 0) {
        app = admin.app();
        return;
    }

    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!serviceAccountString) {
        throw new Error(
            'The FIREBASE_SERVICE_ACCOUNT environment variable is not set. ' +
            'Please go to your Firebase project settings, generate a new private key, ' +
            'and set the content of the JSON file as the value for this variable.'
        );
    }

    let serviceAccount;
    try {
        serviceAccount = JSON.parse(serviceAccountString);
    } catch (error) {
        console.error('Error parsing FIREBASE_SERVICE_ACCOUNT:', error);
        throw new Error(
            'The FIREBASE_SERVICE_ACCOUNT environment variable is not a valid JSON string. ' +
            'Please ensure you have copied the entire contents of your service account JSON file.'
        );
    }
    
    try {
        app = admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
        console.log("Firebase Admin SDK initialized successfully.");
    } catch (error: any) {
        if (error.code !== 'app/duplicate-app') {
            console.error('Firebase Admin SDK initialization error:', error);
            throw error;
        }
        app = admin.app();
    }
}

// A helper function to get the initialized app.
// This is useful if you need to access different admin services (auth, firestore, etc.)
export async function getAdminApp() {
    if (!app) {
        await initializeAdminApp();
    }
    return app;
}
