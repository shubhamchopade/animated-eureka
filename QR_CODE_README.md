# QR Code Device Manager

This app has been enhanced with QR code scanning functionality to manage and connect to devices.

## Features

- **QR Code Scanning**: Use your device's camera to scan QR codes containing device information
- **Device Management**: Save and manage devices in a local SQLite database
- **WebView Integration**: Connect to devices directly through a built-in webview

## QR Code Format

The app expects QR codes to contain device information in JSON format:

```json
{
  "name": "My Device",
  "url": "http://192.168.1.100",
  "port": 8080
}
```

Alternative formats supported:

- URL with query parameters: `http://192.168.1.100?name=My Device&port=8080`
- Colon-separated: `My Device:http://192.168.1.100:8080`

## How to Use

1. **Home Screen**: Start from the main screen with "Device Manager" title
2. **Scan QR Code**: Tap "Open QR Scanner" to scan device QR codes
3. **View Devices**: Tap "View Devices" to see your saved devices
4. **Connect**: Tap on any device to open its interface in a webview
5. **Manage**: Delete devices by tapping the red "Delete" button

## Components Added

- `components/qr-scanner.tsx` - Camera-based QR code scanner
- `components/device-list.tsx` - List view of saved devices
- `components/device-webview.tsx` - WebView for device interfaces
- `utils/database.ts` - SQLite database management
- `utils/app-init.ts` - App initialization

## Dependencies Added

- `expo-camera` - Camera access for QR scanning
- `expo-sqlite` - Local database storage
- `expo-barcode-scanner` - QR code detection
- `react-native-webview` - WebView component

## Permissions

The app requires camera permissions to scan QR codes. Permissions are configured in `app.json`.

## Database Schema

```sql
CREATE TABLE devices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  port INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```
