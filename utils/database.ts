import * as SQLite from "expo-sqlite";

export interface Device {
  id?: number;
  name: string;
  url: string;
  port: number;
}

class DatabaseManager {
  private db: SQLite.SQLiteDatabase | null = null;
  private isInitializing: boolean = false;
  private initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

  async init() {
    // If already initialized, return the database
    if (this.db) {
      return this.db;
    }

    // If initialization is in progress, wait for it to complete
    if (this.isInitializing && this.initPromise) {
      return this.initPromise;
    }

    // Start initialization
    this.isInitializing = true;

    try {
      this.initPromise = SQLite.openDatabaseAsync("devices.db");
      this.db = await this.initPromise;
      await this.createTable();
      return this.db;
    } catch (error) {
      console.error("Database initialization error:", error);
      this.isInitializing = false;
      this.initPromise = null;
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  private async createTable() {
    if (!this.db) throw new Error("Database not initialized");

    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        port INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }

  async addDevice(device: Omit<Device, "id">): Promise<number> {
    if (!this.db) await this.init();

    // First check if device already exists to prevent race conditions
    const exists = await this.deviceExists(device.url, device.port);
    if (exists) {
      const existingDevice = await this.getDeviceByUrlAndPort(
        device.url,
        device.port
      );
      if (existingDevice && existingDevice.id) {
        return existingDevice.id;
      }
      throw new Error("Device already exists but couldn't retrieve ID");
    }

    try {
      // Run in a transaction to ensure atomicity
      const result = await this.db!.runAsync(
        "INSERT INTO devices (name, url, port) VALUES (?, ?, ?)",
        [device.name, device.url, device.port]
      );

      return result.lastInsertRowId;
    } catch (error) {
      console.error("Error adding device:", error);
      throw error;
    }
  }

  async getDevices(): Promise<Device[]> {
    if (!this.db) await this.init();

    const result = (await this.db!.getAllAsync(
      "SELECT * FROM devices ORDER BY created_at DESC"
    )) as Device[];

    return result;
  }

  async getDeviceById(id: number): Promise<Device | null> {
    if (!this.db) await this.init();

    const result = (await this.db!.getFirstAsync(
      "SELECT * FROM devices WHERE id = ?",
      [id]
    )) as Device | null;

    return result;
  }

  async updateDevice(id: number, device: Omit<Device, "id">): Promise<void> {
    if (!this.db) await this.init();

    await this.db!.runAsync(
      "UPDATE devices SET name = ?, url = ?, port = ? WHERE id = ?",
      [device.name, device.url, device.port, id]
    );
  }

  async deleteDevice(id: number): Promise<void> {
    if (!this.db) await this.init();

    await this.db!.runAsync("DELETE FROM devices WHERE id = ?", [id]);
  }

  async deviceExists(url: string, port: number): Promise<boolean> {
    if (!this.db) await this.init();

    const result = await this.db!.getFirstAsync(
      "SELECT id FROM devices WHERE url = ? AND port = ?",
      [url, port]
    );

    return result !== null;
  }

  async getDeviceByUrlAndPort(
    url: string,
    port: number
  ): Promise<Device | null> {
    if (!this.db) await this.init();

    const result = (await this.db!.getFirstAsync(
      "SELECT * FROM devices WHERE url = ? AND port = ?",
      [url, port]
    )) as Device | null;

    return result;
  }
}

export const database = new DatabaseManager();
