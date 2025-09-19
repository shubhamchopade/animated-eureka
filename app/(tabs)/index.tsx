import React, { useRef, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import DeviceList from "@/components/device-list";
import DeviceWebView from "@/components/device-webview";
import QRScanner, { QRData } from "@/components/qr-scanner";
import { Device, database } from "@/utils/database";

type ViewMode = "devices" | "scanner" | "webview";

export default function HomeScreen() {
  const [viewMode, setViewMode] = useState<ViewMode>("devices");
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const processingRef = useRef<boolean>(false);

  const handleScan = async (qrData: QRData) => {
    // Prevent concurrent processing
    if (processingRef.current) {
      console.log("Already processing a scan, ignoring duplicate");
      return;
    }

    // Set processing flag
    processingRef.current = true;

    try {
      // Always ensure we're on the devices screen first
      setViewMode("devices");

      const { name, url, port } = qrData;

      // Check if device already exists
      const exists = await database.deviceExists(url, port);

      if (exists) {
        // Camera is already closed, now show the alert
        Alert.alert(
          "Device Already Exists",
          "This device has already been added."
        );
        return;
      }

      // Add device to database
      const deviceId = await database.addDevice({ name, url, port });
      console.log(`Device added with ID: ${deviceId}`);

      // Refresh device list immediately
      setRefreshTrigger((prev) => prev + 1);

      // Camera is already closed, now show success alert
      Alert.alert("Device Added", `Successfully added ${name}`);
    } catch (error) {
      console.error("Error handling device:", error);
      Alert.alert("Error", "Failed to process device. Please try again.");
    } finally {
      // Clear processing flag after a short delay to prevent race conditions
      setTimeout(() => {
        processingRef.current = false;
      }, 1000);
    }
  };

  const handleDeviceSelect = (device: Device) => {
    setSelectedDevice(device);
    changeViewMode("webview");
  };

  const handleDeviceDelete = (deletedDeviceId: number) => {
    console.log(`Device deleted with ID: ${deletedDeviceId}`);

    // If the currently selected device is the one being deleted, clear it from memory
    if (selectedDevice && selectedDevice.id === deletedDeviceId) {
      setSelectedDevice(null);
      // If we're currently viewing this device, return to device list
      if (viewMode === "webview") {
        changeViewMode("devices");
      }
    }

    // Force a refresh of the device list
    setRefreshTrigger((prev) => prev + 1);
  };

  // Function to safely change view mode, ensuring cleanup
  const changeViewMode = (newMode: ViewMode) => {
    // If we're moving away from a view, perform any necessary cleanup
    if (viewMode === "webview" && newMode !== "webview") {
      // Clean up webview state if needed
    } else if (viewMode === "scanner" && newMode !== "scanner") {
      // Clean up scanner state if needed
    }

    // Set the new view mode
    setViewMode(newMode);
  };

  const renderContent = () => {
    // Clear existing content and render only the current view
    switch (viewMode) {
      case "scanner":
        return (
          <View style={styles.fullScreenContainer} key="scanner-view">
            <QRScanner
              onClose={() => changeViewMode("devices")}
              onScan={handleScan}
            />
          </View>
        );

      case "webview":
        return selectedDevice ? (
          <View style={styles.fullScreenContainer} key="webview-view">
            <DeviceWebView
              device={selectedDevice}
              onClose={() => changeViewMode("devices")}
            />
          </View>
        ) : null;

      default:
        return (
          <View style={styles.container} key="devices-view">
            <DeviceList
              onDeviceSelect={handleDeviceSelect}
              onDeviceDelete={handleDeviceDelete}
              refreshTrigger={refreshTrigger}
            />
            {/* Floating Action Button */}
            <TouchableOpacity
              style={styles.fab}
              onPress={() => changeViewMode("scanner")}
            >
              <Text style={styles.fabIcon}>📷</Text>
            </TouchableOpacity>
          </View>
        );
    }
  };

  return renderContent();
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  fullScreenContainer: {
    flex: 1,
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  fab: {
    position: "absolute",
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    right: 20,
    bottom: 30,
    backgroundColor: "#007AFF",
    borderRadius: 30,
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  fabIcon: {
    fontSize: 24,
    color: "white",
  },
});
