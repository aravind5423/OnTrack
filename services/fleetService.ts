
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit, 
  writeBatch,
  addDoc
} from "firebase/firestore";
import { db, auth } from "./firebase";
import { Trainset, ActivityLog } from "../types";
import { INITIAL_TRAINSETS } from "../constants";

const TRAINSETS_COLLECTION = "trainsets";
const LOGS_COLLECTION = "activity_logs";

export const fleetService = {
  // Real-time listener for trainsets
  subscribeToTrainsets: (callback: (trainsets: Trainset[]) => void) => {
    const q = collection(db, TRAINSETS_COLLECTION);
    return onSnapshot(q, (snapshot) => {
      const trainsets = snapshot.docs.map(doc => ({ ...doc.data() } as Trainset));
      // Sort by ID naturally (e.g., T-101, T-102...)
      trainsets.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
      callback(trainsets);
    }, (error) => {
      // Graceful error handling for snapshots, often occurs right at logout
      if (error.code !== 'permission-denied') {
        console.error("Error in trainsets snapshot listener:", error);
      }
    });
  },

  // Real-time listener for logs
  subscribeToLogs: (callback: (logs: ActivityLog[]) => void) => {
    const q = query(collection(db, LOGS_COLLECTION), orderBy("timestamp", "desc"), limit(50));
    return onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as ActivityLog));
      callback(logs);
    }, (error) => {
      // Graceful error handling for snapshots
      if (error.code !== 'permission-denied') {
        console.error("Error in logs snapshot listener:", error);
      }
    });
  },

  // Update a specific trainset in Firestore
  updateTrainset: async (trainId: string, updates: Partial<Trainset>) => {
    try {
      const docRef = doc(db, TRAINSETS_COLLECTION, trainId);
      await updateDoc(docRef, updates);
    } catch (error) {
      console.error(`Failed to update trainset ${trainId}:`, error);
      throw error;
    }
  },

  // Add a new activity log to Firestore
  addLog: async (log: Omit<ActivityLog, 'id'>) => {
    try {
      await addDoc(collection(db, LOGS_COLLECTION), log);
    } catch (error) {
      console.error("Failed to add activity log:", error);
    }
  },

  // Seed the database if empty
  seedDatabaseIfEmpty: async () => {
    // Only attempt seeding if we have an authenticated session
    if (!auth.currentUser) return;

    try {
      const snapshot = await getDocs(collection(db, TRAINSETS_COLLECTION));
      if (snapshot.empty) {
        console.log("Seeding Firestore with initial trainset data...");
        const batch = writeBatch(db);
        INITIAL_TRAINSETS.forEach((train) => {
          const docRef = doc(db, TRAINSETS_COLLECTION, train.id);
          batch.set(docRef, train);
        });
        await batch.commit();
      }
    } catch (error) {
      // Log seeding errors specifically as they usually relate to Firebase Rules
      console.error("Error seeding database (check Firebase permissions):", error);
    }
  }
};
