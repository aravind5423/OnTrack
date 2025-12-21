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
import { db } from "./firebase";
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
    });
  },

  // Real-time listener for logs
  subscribeToLogs: (callback: (logs: ActivityLog[]) => void) => {
    const q = query(collection(db, LOGS_COLLECTION), orderBy("timestamp", "desc"), limit(50));
    return onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as ActivityLog));
      callback(logs);
    });
  },

  // Update a specific trainset in Firestore
  updateTrainset: async (trainId: string, updates: Partial<Trainset>) => {
    const docRef = doc(db, TRAINSETS_COLLECTION, trainId);
    await updateDoc(docRef, updates);
  },

  // Add a new activity log to Firestore
  addLog: async (log: Omit<ActivityLog, 'id'>) => {
    await addDoc(collection(db, LOGS_COLLECTION), log);
  },

  // Seed the database if empty
  seedDatabaseIfEmpty: async () => {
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
      console.error("Error seeding database:", error);
    }
  }
};