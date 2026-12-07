import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS } from '../theme/tokens';
import tw from 'twrnc';

export default function ScanTagScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const router = useRouter();

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/' as any);
        }
    };

    useEffect(() => {
        if (permission && !permission.granted) {
            requestPermission();
        }
    }, [permission]);

    if (!permission) {
        return <View style={tw`flex-1 bg-black`} />;
    }

    if (!permission.granted) {
        return (
            <SafeAreaView style={[tw`flex-1 justify-center items-center px-8`, { backgroundColor: COLORS.bg }]}>
                <View
                    style={[
                        tw`w-16 h-16 rounded-2xl items-center justify-center mb-4`,
                        { backgroundColor: COLORS.primarySoft },
                    ]}
                >
                    <Ionicons name="camera-outline" size={32} color={COLORS.primary} />
                </View>
                <Text style={[tw`text-center font-extrabold text-xl mb-2`, { color: COLORS.text }]}>
                    Camera Access Needed
                </Text>
                <Text style={[tw`text-center text-sm mb-6`, { color: COLORS.textSecondary }]}>
                    Allow camera access to scan Campus Search AI Smart QR Tags.
                </Text>
                <TouchableOpacity
                    onPress={requestPermission}
                    style={[tw`px-6 py-3.5 rounded-xl`, { backgroundColor: COLORS.primary }]}
                >
                    <Text style={tw`text-white font-bold`}>Grant Permission</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const handleBarCodeScanned = ({ data }: { type: string; data: string }) => {
        setScanned(true);
        const match = data.match(/\/report\/([a-zA-Z0-9]+)/);
        const resolvedId = match ? match[1] : data;

        if (/^[a-fA-F0-9]{24}$/.test(resolvedId)) {
            router.push(`/report/${resolvedId}` as any);
        } else {
            Alert.alert(
                'Unrecognized QR Tag',
                `This QR code does not match a Campus Search AI report.\n\nPayload: ${data}`,
                [{ text: 'Dismiss', onPress: () => setScanned(false) }]
            );
        }
    };

    return (
        <SafeAreaView style={tw`flex-1 bg-black`}>
            <View style={tw`flex-row items-center px-4 py-4 absolute z-10 w-full`}>
                <TouchableOpacity
                    onPress={handleBack}
                    style={tw`p-2 bg-black/60 rounded-full border border-white/15`}
                >
                    <Ionicons name="close" size={24} color="white" />
                </TouchableOpacity>
                <Text style={tw`text-white font-bold text-lg ml-3.5`}>Scan Smart QR Tag</Text>
            </View>

            <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            />

            <View style={tw`absolute inset-x-0 bottom-12 items-center`}>
                <View style={tw`bg-black/75 px-6 py-3 rounded-full border border-white/20`}>
                    <Text style={tw`text-white font-semibold text-sm`}>Align QR code inside the frame</Text>
                </View>
                {scanned && (
                    <TouchableOpacity
                        onPress={() => setScanned(false)}
                        style={[tw`mt-4 px-6 py-3 rounded-full`, { backgroundColor: COLORS.primary }]}
                    >
                        <Text style={tw`text-white font-bold`}>Tap to Scan Again</Text>
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}
