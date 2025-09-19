import { Camera, CameraView } from "expo-camera";
import React, { useEffect, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// Keep QRData interface for parsing
export interface QRData {
  name: string;
  url: string;
  port: number;
}

interface QRScannerProps {
  onClose: () => void;
  onScan: (data: QRData) => Promise<void>; // Changed to pass parsed QR data to parent
}

export default function QRScanner({ onClose, onScan }: QRScannerProps) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastScannedData, setLastScannedData] = useState<string | null>(null);
  const [scanDebounceTimestamp, setScanDebounceTimestamp] = useState(0);

  // Clean up function for when component unmounts or is closed
  const cleanup = () => {
    setScanned(false);
    setIsProcessing(false);
    setLastScannedData(null);
  };

  // Effect to initialize camera permissions
  useEffect(() => {
    const getCameraPermissions = async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    };

    getCameraPermissions();

    // Clean up when unmounting
    return () => {
      cleanup();
    };
  }, []);

  const parseQRData = (data: string): QRData | null => {
    try {
      // Try parsing as JSON first
      const parsed = JSON.parse(data);
      if (parsed.name && parsed.url && parsed.port) {
        return {
          name: String(parsed.name),
          url: String(parsed.url),
          port: parseInt(parsed.port.toString(), 10),
        };
      }
    } catch {
      // If JSON parsing fails, try other formats

      // Try URL format with query parameters
      try {
        const url = new URL(data);
        const name = url.searchParams.get("name");
        const port = url.searchParams.get("port");

        if (name && port) {
          return {
            name: String(name),
            url: `${url.protocol}//${url.hostname}`,
            port: parseInt(port, 10),
          };
        }
      } catch {
        // If URL parsing fails, try custom format like "name:url:port"
        const parts = data.split(":");
        if (parts.length >= 3) {
          const name = parts[0];
          const port = parseInt(parts[parts.length - 1], 10);
          const url = parts.slice(1, -1).join(":");

          if (name && url && !isNaN(port)) {
            return {
              name: String(name),
              url: String(url),
              port: port,
            };
          }
        }
      }
    }

    return null;
  };

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    // Prevent processing if already scanning or processing
    if (scanned || isProcessing) return;

    // Debounce scans
    const now = Date.now();
    if (now - scanDebounceTimestamp < 2000) {
      return; // Ignore if less than 2 seconds since last scan
    }

    // Check for duplicate scan of the same data
    if (data === lastScannedData) {
      return; // Ignore duplicate scan of the same QR code
    }

    // Set state to prevent multiple scans
    setScanned(true);
    setIsProcessing(true);
    setLastScannedData(data);
    setScanDebounceTimestamp(now);

    try {
      const qrData = parseQRData(data);

      if (!qrData) {
        // Clean up scanner state
        cleanup();
        // Close the camera first, then show the alert
        onClose();
        setTimeout(() => {
          Alert.alert(
            "Invalid QR Code Format",
            'The QR code format is invalid. Please scan a code with: {"name": "Device Name", "url": "http://example.com", "port": 8080}'
          );
        }, 100);
        return;
      }

      // Clean up scanner state
      cleanup();
      // Close the camera first, then pass the data to parent
      onClose();

      // Pass the data to parent after camera is closed
      setTimeout(() => {
        onScan(qrData).catch((error) => {
          console.error("Error handling scan:", error);
        });
      }, 100);
    } catch (error) {
      // Clean up scanner state
      cleanup();
      // Close the camera first, then show the error
      onClose();
      setTimeout(() => {
        console.error("Error processing QR code:", error);
        Alert.alert("Error", "Failed to process QR code. Please try again.");
      }, 100);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={styles.container}>
        <Text>Requesting camera permission...</Text>
      </View>
    );
  }

  if (hasPermission === false) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>No access to camera</Text>
        <TouchableOpacity style={styles.button} onPress={onClose}>
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
      />

      {/* Overlay using absolute positioning */}
      <View style={styles.overlay}>
        <View style={styles.scanArea}>
          <View style={styles.scanFrame} />
        </View>

        <View style={styles.instructions}>
          <Text style={styles.instructionText}>
            {isProcessing
              ? "Processing..."
              : "Scan a QR code containing device information"}
          </Text>
          <Text style={styles.formatText}>
            Expected format: {"\n"}
            {JSON.stringify({
              name: "Device Name",
              url: "http://example.com",
              port: 8080,
            })}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => {
            // Ensure we can't trigger multiple actions
            if (isProcessing) return;
            // Clean up before closing
            cleanup();
            onClose();
          }}
        >
          <Text style={styles.closeButtonText}>Close</Text>
        </TouchableOpacity>

        {scanned && !isProcessing && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => setScanned(false)}
          >
            <Text style={styles.retryButtonText}>Tap to Scan Again</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  camera: {
    flex: 1,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "space-between",
  },
  scanArea: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "transparent",
  },
  instructions: {
    padding: 20,
    alignItems: "center",
  },
  instructionText: {
    color: "#fff",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 10,
  },
  formatText: {
    color: "#ccc",
    fontSize: 12,
    textAlign: "center",
    fontFamily: "monospace",
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 10,
    borderRadius: 5,
  },
  closeButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  retryButton: {
    position: "absolute",
    bottom: 100,
    left: 50,
    right: 50,
    backgroundColor: "rgba(255,255,255,0.2)",
    padding: 15,
    borderRadius: 5,
    alignItems: "center",
  },
  retryButtonText: {
    color: "#fff",
    fontSize: 16,
  },
  text: {
    color: "#fff",
    fontSize: 18,
    textAlign: "center",
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 5,
    margin: 20,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});
