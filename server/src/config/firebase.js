import admin from 'firebase-admin';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db = null;
let isFirebaseEnabled = false;
let firebaseMode = 'local-json';
let projectId = null;

function initFirebase() {
  try {
    const serviceAccountPathEnv = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    const candidatePath = serviceAccountPathEnv
      ? path.resolve(process.cwd(), serviceAccountPathEnv)
      : path.resolve(__dirname, '../../serviceAccountKey.json');

    if (fs.existsSync(candidatePath)) {
      const raw = fs.readFileSync(candidatePath, 'utf-8');
      const serviceAccount = JSON.parse(raw);
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
        });
      }
      db = admin.firestore();
      isFirebaseEnabled = true;
      firebaseMode = 'firebase-firestore';
      projectId = serviceAccount.project_id || null;
      console.log(`[Firebase] Connected to Firestore using service account (${projectId || 'default'})`);
      return;
    }

    const envProjectId = process.env.FIREBASE_PROJECT_ID;
    const envClientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const envPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

    if (envProjectId && envClientEmail && envPrivateKey) {
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: envProjectId,
            clientEmail: envClientEmail,
            privateKey: envPrivateKey.replace(/\\n/g, '\n'),
          }),
        });
      }
      db = admin.firestore();
      isFirebaseEnabled = true;
      firebaseMode = 'firebase-firestore';
      projectId = envProjectId;
      console.log(`[Firebase] Connected to Firestore using env vars (${projectId})`);
      return;
    }

    console.log(
      '[Firebase] No Firebase credentials detected. Running with automatic local JSON fallback (server/data/db.json). See README.md to connect Firestore.'
    );
  } catch (err) {
    console.warn(`[Firebase] Initialization failed (${err.message}). Falling back to local JSON storage.`);
    db = null;
    isFirebaseEnabled = false;
    firebaseMode = 'local-json';
  }
}

initFirebase();

export { db, isFirebaseEnabled, firebaseMode, projectId, admin };
