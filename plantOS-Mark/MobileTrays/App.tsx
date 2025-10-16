import React, {useEffect, useState} from 'react';
import {
  SafeAreaView,
  Text,
  Button,
  Alert,
  StyleSheet,
  View,
  StatusBar,
} from 'react-native';
import NfcManager, {NfcEvents, Ndef, NfcTech} from 'react-native-nfc-manager';

// Initialize NFC Manager
NfcManager.start();

export default function App() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState<{id?: string; text?: string} | null>(null);
  const [scanHistory, setScanHistory] = useState<Array<{id: string; text?: string; timestamp: string}>>([]);

  useEffect(() => {
    // Check if NFC is supported
    NfcManager.isSupported().then(setSupported);

    // Set up NFC tag discovery listener
    const subscription = NfcManager.addListener(NfcEvents.DiscoverTag, async (tag: any) => {
      console.log('NFC Tag discovered:', tag);
      
      let textPayload: string | undefined;
      try {
        // Try to read NDEF text record if available
        const ndefRecord = tag?.ndefMessage?.[0];
        if (ndefRecord) {
          textPayload = Ndef.text.decodePayload(ndefRecord.payload);
        }
      } catch (error) {
        console.log('No NDEF text record found');
      }

      // Get tag ID
      const tagId = (tag?.id || tag?.tagID || '').toString();
      const timestamp = new Date().toLocaleString();
      
      // Update state
      setLastScan({id: tagId, text: textPayload});
      setScanHistory(prev => [...prev, {id: tagId, text: textPayload, timestamp}].slice(-10)); // Keep last 10 scans

      // Send to your plantOS backend
      try {
        await fetch('http://localhost:80/api/scan', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            tagId: tagId,
            payload: textPayload,
            scannedAt: new Date().toISOString(),
            deviceType: 'mobile',
            source: 'nfc-scanner'
          }),
        });
        console.log('Scan data sent to backend successfully');
      } catch (error) {
        console.warn('Failed to send scan data to backend:', error);
        Alert.alert('Network Error', 'Could not connect to plantOS backend. Scan recorded locally.');
      }

      // Stop current session
      await NfcManager.setAlertMessageIOS?.('Tray scanned successfully!');
      await NfcManager.unregisterTagEvent();
      setScanning(false);
    });

    // Cleanup
    return () => {
      subscription.remove();
      NfcManager.unregisterTagEvent().catch(() => {});
    };
  }, []);

  const startScan = async () => {
    try {
      setScanning(true);
      await NfcManager.requestTechnology(NfcTech.Ndef);
      await NfcManager.registerTagEvent();
    } catch (error) {
      setScanning(false);
      Alert.alert('NFC Error', `Failed to start scanning: ${error}`);
    }
  };

  const clearHistory = () => {
    setScanHistory([]);
    setLastScan(null);
  };

  if (supported === false) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.centerContent}>
          <Text style={styles.title}>NFC Not Supported</Text>
          <Text style={styles.subtitle}>
            This device doesn't support NFC scanning.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.title}>🌱 plantOS Tray Scanner</Text>
        <Text style={styles.subtitle}>Tap NFC tags to track trays</Text>
      </View>

      <View style={styles.scanSection}>
        <Button
          title={scanning ? 'Scanning... Tap a Tag' : 'Start NFC Scan'}
          onPress={startScan}
          disabled={scanning}
        />
      </View>

      {lastScan && (
        <View style={styles.lastScanSection}>
          <Text style={styles.sectionTitle}>Last Scan:</Text>
          <Text style={styles.scanText}>Tag ID: {lastScan.id || '—'}</Text>
          <Text style={styles.scanText}>Payload: {lastScan.text || '—'}</Text>
        </View>
      )}

      {scanHistory.length > 0 && (
        <View style={styles.historySection}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>Recent Scans:</Text>
            <Button title="Clear" onPress={clearHistory} />
          </View>
          {scanHistory.slice(-5).map((scan, index) => (
            <View key={index} style={styles.historyItem}>
              <Text style={styles.historyText}>
                {scan.id.substring(0, 8)}... | {scan.timestamp}
              </Text>
              {scan.text && (
                <Text style={styles.historyPayload}>{scan.text}</Text>
              )}
            </View>
          ))}
        </View>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Connect to plantOS at: http://localhost:80
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
  },
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  scanSection: {
    padding: 20,
    backgroundColor: 'white',
    margin: 10,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  lastScanSection: {
    padding: 15,
    backgroundColor: 'white',
    margin: 10,
    borderRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  scanText: {
    fontSize: 14,
    marginBottom: 4,
    color: '#666',
  },
  historySection: {
    flex: 1,
    padding: 15,
    backgroundColor: 'white',
    margin: 10,
    borderRadius: 8,
    elevation: 2,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historyItem: {
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  historyText: {
    fontSize: 12,
    color: '#666',
  },
  historyPayload: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
  },
  footer: {
    padding: 10,
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
  },
  footerText: {
    fontSize: 12,
    color: '#666',
  },
});