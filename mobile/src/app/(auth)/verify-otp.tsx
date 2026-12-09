import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';

export default function VerifyOtpScreen() {
    const { email } = useLocalSearchParams();
    const [otp, setOtp] = useState('');
    const [resendMessage, setResendMessage] = useState<string | null>(null);
    const { verifyOtp, resendOtp, isLoading, error } = useAuthStore();
    const router = useRouter();

    const handleVerify = async () => {
        setResendMessage(null);
        if (otp.trim().length < 6) return;
        try {
            await verifyOtp(email as string, otp.trim());
        } catch {
            // surfaced via store
        }
    };

    const handleResend = async () => {
        setResendMessage(null);
        try {
            const res = await resendOtp(email as string);
            setResendMessage(res?.message || 'A fresh OTP has been sent to your email.');
        } catch {
            // surfaced via store
        }
    };

    return (
        <SafeAreaView style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={tw`flex-1`}
            >
                <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
                    <View style={tw`flex-1 px-6 justify-center py-8 w-full max-w-[460px] self-center`}>
                        <View style={tw`items-start mb-6`}>
                            <TouchableOpacity
                                onPress={() => router.back()}
                                style={[
                                    tw`w-10 h-10 rounded-full items-center justify-center mb-5`,
                                    {
                                        backgroundColor: COLORS.surface,
                                        borderWidth: 1,
                                        borderColor: COLORS.border,
                                    },
                                ]}
                            >
                                <Ionicons name="arrow-back" size={20} color={COLORS.text} />
                            </TouchableOpacity>
                            <Text style={[tw`text-3xl font-extrabold tracking-tight`, { color: COLORS.text }]}>
                                Verify Email
                            </Text>
                            <Text style={[tw`mt-1.5 text-sm font-medium`, { color: COLORS.textMuted }]}>
                                Enter the 6-digit verification code sent to {email}.
                            </Text>
                        </View>

                        <View
                            style={[
                                tw`p-6 rounded-3xl`,
                                {
                                    backgroundColor: COLORS.surface,
                                    borderWidth: 1,
                                    borderColor: COLORS.border,
                                },
                            ]}
                        >
                            {error && (
                                <View
                                    style={[
                                        tw`p-3.5 rounded-2xl mb-5 flex-row items-center`,
                                        {
                                            backgroundColor: COLORS.dangerBg,
                                            borderWidth: 1,
                                            borderColor: COLORS.dangerBorder,
                                        },
                                    ]}
                                >
                                    <Ionicons name="warning" size={18} color={COLORS.danger} />
                                    <Text style={[tw`ml-2.5 font-semibold flex-1 text-xs`, { color: COLORS.danger }]}>
                                        {error}
                                    </Text>
                                </View>
                            )}

                            <View style={tw`mb-6`}>
                                <Text
                                    style={[
                                        tw`text-[11px] font-bold uppercase tracking-wider mb-2 ml-1`,
                                        { color: COLORS.textSecondary },
                                    ]}
                                >
                                    6-Digit OTP Code
                                </Text>
                                <View
                                    style={[
                                        tw`rounded-2xl px-4 py-3.5 flex-row items-center`,
                                        {
                                            backgroundColor: COLORS.surfaceMuted,
                                            borderWidth: 1,
                                            borderColor: COLORS.border,
                                        },
                                    ]}
                                >
                                    <Ionicons name="keypad-outline" size={20} color={COLORS.primary} />
                                    <TextInput
                                        style={[
                                            tw`flex-1 ml-3 text-xl font-extrabold tracking-widest`,
                                            { color: COLORS.text },
                                        ]}
                                        placeholder="••••••"
                                        placeholderTextColor={COLORS.textMuted}
                                        keyboardType="number-pad"
                                        maxLength={6}
                                        value={otp}
                                        onChangeText={setOtp}
                                    />
                                </View>
                                <Text style={[tw`text-xs mt-2 ml-1`, { color: COLORS.textMuted }]}>
                                    Check your inbox or spam folder. Code expires in 10 minutes.
                                </Text>
                                {resendMessage && (
                                    <Text style={[tw`text-xs mt-2 ml-1 font-bold`, { color: COLORS.found }]}>
                                        {resendMessage}
                                    </Text>
                                )}
                            </View>

                            <TouchableOpacity
                                onPress={handleVerify}
                                disabled={isLoading || otp.length < 6}
                                style={[
                                    tw`rounded-2xl py-3.5 flex-row justify-center items-center`,
                                    {
                                        backgroundColor: COLORS.primary,
                                        opacity: otp.length < 6 || isLoading ? 0.55 : 1,
                                    },
                                ]}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Text style={tw`text-white font-bold text-base mr-2`}>Verify &amp; Continue</Text>
                                        <Ionicons name="checkmark-circle-outline" size={19} color="#FFFFFF" />
                                    </>
                                )}
                            </TouchableOpacity>

                            <TouchableOpacity
                                onPress={handleResend}
                                disabled={isLoading}
                                style={tw`mt-4 py-2 items-center`}
                            >
                                <Text style={[tw`text-xs font-bold`, { color: COLORS.primary }]}>
                                    Didn&apos;t receive it? Resend Verification Code
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
