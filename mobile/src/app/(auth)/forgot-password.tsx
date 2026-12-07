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
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/useAuthStore';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const { forgotPassword, verifyResetOtp, resetPassword, isLoading } = useAuthStore();

    const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [resetToken, setResetToken] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);

    const handleSendOtp = async () => {
        setLocalError(null);
        if (!email.trim()) {
            setLocalError('Please enter your registered email address.');
            return;
        }
        try {
            await forgotPassword(email.trim());
            setStep(2);
        } catch (err: any) {
            setLocalError(err.response?.data?.message || 'Failed to send reset OTP.');
        }
    };

    const handleVerifyOtp = async () => {
        setLocalError(null);
        if (otp.trim().length < 6) {
            setLocalError('Please enter the 6-digit OTP.');
            return;
        }
        try {
            const res = await verifyResetOtp(email.trim(), otp.trim());
            setResetToken(res.resetToken);
            setStep(3);
        } catch (err: any) {
            setLocalError(err.response?.data?.message || 'Invalid or expired OTP.');
        }
    };

    const handleResetPassword = async () => {
        setLocalError(null);
        if (newPassword.length < 8) {
            setLocalError('Password must be at least 8 characters.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setLocalError('Passwords do not match.');
            return;
        }
        try {
            await resetPassword(resetToken, newPassword);
            setStep(4);
        } catch (err: any) {
            setLocalError(err.response?.data?.message || 'Failed to reset password.');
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
                                {step === 1 && 'Reset Password'}
                                {step === 2 && 'Enter Reset OTP'}
                                {step === 3 && 'New Password'}
                                {step === 4 && 'Password Updated'}
                            </Text>
                            <Text style={[tw`mt-1.5 text-sm font-medium`, { color: COLORS.textMuted }]}>
                                {step === 1 && 'Enter your account email to receive a 6-digit reset code.'}
                                {step === 2 && `Enter the 6-digit code sent to ${email}.`}
                                {step === 3 && 'Choose a new password with at least 8 characters.'}
                                {step === 4 && 'Your password has been updated. You can now sign in.'}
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
                            {localError && (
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
                                        {localError}
                                    </Text>
                                </View>
                            )}

                            {step === 1 && (
                                <>
                                    <Text
                                        style={[
                                            tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                            { color: COLORS.textSecondary },
                                        ]}
                                    >
                                        University Email
                                    </Text>
                                    <View
                                        style={[
                                            tw`rounded-2xl px-3.5 py-3 flex-row items-center mb-6`,
                                            {
                                                backgroundColor: COLORS.surfaceMuted,
                                                borderWidth: 1,
                                                borderColor: COLORS.border,
                                            },
                                        ]}
                                    >
                                        <Ionicons name="mail-outline" size={19} color={COLORS.primary} />
                                        <TextInput
                                            style={[tw`flex-1 ml-3 text-sm font-semibold`, { color: COLORS.text }]}
                                            placeholder="student@campus.edu"
                                            placeholderTextColor={COLORS.textMuted}
                                            keyboardType="email-address"
                                            autoCapitalize="none"
                                            value={email}
                                            onChangeText={setEmail}
                                        />
                                    </View>
                                    <TouchableOpacity
                                        onPress={handleSendOtp}
                                        disabled={isLoading || !email.trim()}
                                        style={[
                                            tw`rounded-2xl py-3.5 items-center`,
                                            {
                                                backgroundColor: COLORS.primary,
                                                opacity: isLoading || !email.trim() ? 0.55 : 1,
                                            },
                                        ]}
                                    >
                                        {isLoading ? (
                                            <ActivityIndicator color="#FFFFFF" />
                                        ) : (
                                            <Text style={tw`text-white font-bold text-base`}>Send Reset OTP</Text>
                                        )}
                                    </TouchableOpacity>
                                </>
                            )}

                            {step === 2 && (
                                <>
                                    <Text
                                        style={[
                                            tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                            { color: COLORS.textSecondary },
                                        ]}
                                    >
                                        6-Digit OTP
                                    </Text>
                                    <View
                                        style={[
                                            tw`rounded-2xl px-4 py-3.5 flex-row items-center mb-6`,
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
                                                tw`flex-1 ml-3 text-lg font-extrabold tracking-widest`,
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
                                    <TouchableOpacity
                                        onPress={handleVerifyOtp}
                                        disabled={isLoading || otp.length < 6}
                                        style={[
                                            tw`rounded-2xl py-3.5 items-center`,
                                            {
                                                backgroundColor: COLORS.primary,
                                                opacity: isLoading || otp.length < 6 ? 0.55 : 1,
                                            },
                                        ]}
                                    >
                                        {isLoading ? (
                                            <ActivityIndicator color="#FFFFFF" />
                                        ) : (
                                            <Text style={tw`text-white font-bold text-base`}>Verify Code</Text>
                                        )}
                                    </TouchableOpacity>
                                </>
                            )}

                            {step === 3 && (
                                <>
                                    <Text
                                        style={[
                                            tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                            { color: COLORS.textSecondary },
                                        ]}
                                    >
                                        New Password
                                    </Text>
                                    <View
                                        style={[
                                            tw`rounded-2xl px-3.5 py-3 flex-row items-center mb-4`,
                                            {
                                                backgroundColor: COLORS.surfaceMuted,
                                                borderWidth: 1,
                                                borderColor: COLORS.border,
                                            },
                                        ]}
                                    >
                                        <Ionicons name="lock-closed-outline" size={19} color={COLORS.primary} />
                                        <TextInput
                                            style={[tw`flex-1 ml-3 text-sm font-semibold`, { color: COLORS.text }]}
                                            placeholder="Minimum 8 characters"
                                            placeholderTextColor={COLORS.textMuted}
                                            secureTextEntry={!showPassword}
                                            value={newPassword}
                                            onChangeText={setNewPassword}
                                        />
                                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                                            <Ionicons
                                                name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                                                size={20}
                                                color={COLORS.textMuted}
                                            />
                                        </TouchableOpacity>
                                    </View>

                                    <Text
                                        style={[
                                            tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                            { color: COLORS.textSecondary },
                                        ]}
                                    >
                                        Confirm Password
                                    </Text>
                                    <View
                                        style={[
                                            tw`rounded-2xl px-3.5 py-3 flex-row items-center mb-6`,
                                            {
                                                backgroundColor: COLORS.surfaceMuted,
                                                borderWidth: 1,
                                                borderColor: COLORS.border,
                                            },
                                        ]}
                                    >
                                        <Ionicons name="lock-closed-outline" size={19} color={COLORS.primary} />
                                        <TextInput
                                            style={[tw`flex-1 ml-3 text-sm font-semibold`, { color: COLORS.text }]}
                                            placeholder="Re-enter password"
                                            placeholderTextColor={COLORS.textMuted}
                                            secureTextEntry={!showPassword}
                                            value={confirmPassword}
                                            onChangeText={setConfirmPassword}
                                        />
                                    </View>

                                    <TouchableOpacity
                                        onPress={handleResetPassword}
                                        disabled={isLoading || newPassword.length < 8}
                                        style={[
                                            tw`rounded-2xl py-3.5 items-center`,
                                            {
                                                backgroundColor: COLORS.primary,
                                                opacity: isLoading || newPassword.length < 8 ? 0.55 : 1,
                                            },
                                        ]}
                                    >
                                        {isLoading ? (
                                            <ActivityIndicator color="#FFFFFF" />
                                        ) : (
                                            <Text style={tw`text-white font-bold text-base`}>Update Password</Text>
                                        )}
                                    </TouchableOpacity>
                                </>
                            )}

                            {step === 4 && (
                                <View style={tw`items-center py-4`}>
                                    <View
                                        style={[
                                            tw`w-16 h-16 rounded-full items-center justify-center mb-4`,
                                            { backgroundColor: COLORS.foundBg },
                                        ]}
                                    >
                                        <Ionicons name="checkmark-circle" size={38} color={COLORS.found} />
                                    </View>
                                    <TouchableOpacity
                                        onPress={() => router.replace('/(auth)/login')}
                                        style={[
                                            tw`w-full rounded-2xl py-3.5 items-center mt-2`,
                                            { backgroundColor: COLORS.primary },
                                        ]}
                                    >
                                        <Text style={tw`text-white font-bold text-base`}>Back to Sign In</Text>
                                    </TouchableOpacity>
                                </View>
                            )}
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
