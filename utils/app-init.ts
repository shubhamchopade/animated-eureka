import { database } from "@/utils/database";

// Flag to track if initialization has been completed
let isInitialized = false;

export const initializeApp = async () => {
  // Prevent multiple initializations
  if (isInitialized) {
    return;
  }

  try {
    isInitialized = true;
    await database.init();
    console.log("Database initialized successfully");
  } catch (error) {
    console.error("Failed to initialize database:", error);
    isInitialized = false;
  }
};
