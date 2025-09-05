
'use server';

import * as admin from 'firebase-admin';

// This is a global flag to ensure we only initialize the app once.
let isInitialized = false;

// A helper function to initialize the Firebase Admin app.
// It checks if the app is already initialized to prevent errors.
export async function getAdminApp() {
    if (isInitialized) {
        return admin.app();
    }
    
    // Check if the service account key is available in environment variables
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!serviceAccountString) {
        throw new Error(
            'The FIREBASE_SERVICE_ACCOUNT environment variable is not set. ' +
            'Please go to your Firebase project settings, generate a new private key, ' +
            'and set the content of the JSON file as the value for this variable.'
        );
    }
    
    // Try to parse the service account key from the environment variable.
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
    
    // Initialize the app with the service account credentials
    try {
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
        isInitialized = true;
        console.log("Firebase Admin SDK initialized successfully.");
    } catch (error: any) {
        // If initialization fails for other reasons, log the error.
        if (error.code !== 'auth/invalid-credential') {
             console.error('Firebase Admin SDK initialization error:', error);
        }
        // Don't re-throw if it's just already initialized, which can happen with hot-reloading
        if (error.code !== 'app/duplicate-app') {
            throw error;
        }
    }
    
    // Return the initialized app instance.
    return admin.app();
}
