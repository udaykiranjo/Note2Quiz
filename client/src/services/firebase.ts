import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  addDoc,
  collection,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  type Firestore,
} from "firebase/firestore";
import type { Difficulty, QuizAttempt, QuizMode } from "../types/quiz";

export interface FirestoreQuizRecord {
  id: string;
  topic: string;
  difficulty: Difficulty;
  questionCount: number;
  score: number;
  total: number;
  percentage: number;
  mode: QuizMode;
  sourceFiles: string[];
  timeTakenSeconds: number;
  timestamp: string;
}

const COLLECTION_NAME = "quiz_history";

function getFirebaseConfig() {
  return {
    apiKey: (import.meta.env.VITE_FIREBASE_API_KEY ?? "").trim(),
    authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? "").trim(),
    projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID ?? "").trim(),
    storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? "").trim(),
    messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? "").trim(),
    appId: (import.meta.env.VITE_FIREBASE_APP_ID ?? "").trim(),
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return Boolean(cfg.apiKey && cfg.projectId);
}

let cachedDb: Firestore | null = null;

function getDb(): Firestore | null {
  if (!isFirebaseConfigured()) return null;
  if (cachedDb) return cachedDb;

  try {
    const cfg = getFirebaseConfig();
    const app: FirebaseApp =
      getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
    cachedDb = getFirestore(app);
    return cachedDb;
  } catch {
    return null;
  }
}

/**
 * Saves a completed quiz result to Firestore (`quiz_history`).
 * Gracefully skips if Firebase env vars are not configured.
 */
export async function saveQuizResult(
  attempt: QuizAttempt
): Promise<{ saved: boolean; id?: string; reason?: string }> {
  const db = getDb();
  if (!db) {
    return { saved: false, reason: "Firebase environment variables not configured." };
  }

  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      topic: attempt.topic,
      difficulty: attempt.difficulty,
      questionCount: attempt.totalQuestions,
      score: attempt.correctCount,
      total: attempt.totalQuestions,
      percentage: attempt.percentage,
      mode: attempt.mode,
      sourceFiles: attempt.sourceFiles,
      timeTakenSeconds: attempt.timeTakenSeconds,
      timestamp: serverTimestamp(),
      completedAtIso: attempt.completedAt,
    });
    return { saved: true, id: docRef.id };
  } catch (err) {
    return {
      saved: false,
      reason: err instanceof Error ? err.message : "Failed to save to Firestore.",
    };
  }
}

/**
 * Reads recent quiz attempts from Firestore `quiz_history`.
 * Returns an empty array gracefully if Firebase is unconfigured or unavailable.
 */
export async function fetchQuizHistoryFromFirestore(
  maxItems = 25
): Promise<FirestoreQuizRecord[]> {
  const db = getDb();
  if (!db) return [];

  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy("timestamp", "desc"),
      limit(maxItems)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      let iso = typeof data.completedAtIso === "string" ? data.completedAtIso : "";
      if (!iso && data.timestamp instanceof Timestamp) {
        iso = data.timestamp.toDate().toISOString();
      }
      return {
        id: docSnap.id,
        topic: String(data.topic ?? "Quiz"),
        difficulty: (data.difficulty as Difficulty) || "Medium",
        questionCount: Number(data.questionCount ?? data.total ?? 0),
        score: Number(data.score ?? 0),
        total: Number(data.total ?? data.questionCount ?? 0),
        percentage: Number(data.percentage ?? 0),
        mode: (data.mode as QuizMode) === "live" ? "live" : "demo",
        sourceFiles: Array.isArray(data.sourceFiles)
          ? data.sourceFiles.map(String)
          : [],
        timeTakenSeconds: Number(data.timeTakenSeconds ?? 0),
        timestamp: iso || new Date().toISOString(),
      };
    });
  } catch {
    return [];
  }
}
