'use server';

import * as admin from 'firebase-admin';

export async function initializeAdmin() {
  if (admin.apps.length === 0) {
    const serviceAccountString = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (serviceAccountString) {
      try {
        const serviceAccount = JSON.parse(serviceAccountString);
        return admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
      } catch (e) {
        console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT JSON:', e);
      }
    }
    // Fallback to default credentials (works on App Hosting / Firebase environment automatically)
    return admin.initializeApp();
  }
  return admin.app();
}

export async function getAdminDb() {
  const app = await initializeAdmin();
  return app.firestore();
}

export async function getAdminAuth() {
  const app = await initializeAdmin();
  return app.auth();
}
