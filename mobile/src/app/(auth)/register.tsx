import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/useAuthStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';

export default function RegisterScreen() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [localError, setLocalError] = useState<string | null>(null);
    const { register, isLoading, error } = useAuthStore();
    const router = useRouter();

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(16)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 400, useNativeDriver: Platform.OS !== 'web' }),
            Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 9, useNativeDriver: Platform.OS !== 'web' }),
        ]).start();
    }, [fadeAnim, slideAnim]);

    const handleRegister = async () => {
        setLocalError(null);
        if (!name.trim() || !email.trim() || !password) {
            setLocalError('Please fill out all fields.');
            return;
        }
        if (password.length < 8) {
            setLocalError('Password must be at least 8 characters.');
            return;
        }
        try {
            await register(name.trim(), email.trim(), password);
            router.push(`/(auth)/verify-otp?email=${encodeURIComponent(email.trim())}` as any);
        } catch {
            // surfaced via store
        }
    };

    const activeError = localError || error;

    return (
        <SafeAreaView style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={tw`flex-1`}
            >
                <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
                    <Animated.View
                        style={[
                            tw`flex-1 px-6 justify-center py-8 w-full max-w-[460px] self-center`,
                            { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
                        ]}
                    >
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
                                Join Campus Search AI
                            </Text>
                            <Text style={[tw`mt-1.5 text-sm font-medium`, { color: COLORS.textMuted }]}>
                                Create your verified student account.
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
                            {activeError && (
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
                                        {activeError}
                                    </Text>
                                </View>
                            )}

                            <View style={tw`mb-4`}>
                                <Text
                                    style={[
                                        tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                        { color: COLORS.textSecondary },
                                    ]}
                                >
                                    Full Name
                                </Text>
                                <View
                                    style={[
                                        tw`rounded-2xl px-3.5 py-3 flex-row items-center`,
                                        {
                                            backgroundColor: COLORS.surfaceMuted,
                                            borderWidth: 1,
                                            borderColor: COLORS.border,
                                        },
                                    ]}
                                >
                                    <Ionicons name="person-outline" size={19} color={COLORS.primary} />
                                    <TextInput
                                        style={[tw`flex-1 ml-3 text-sm font-semibold`, { color: COLORS.text }]}
                                        placeholder="John Doe"
                                        placeholderTextColor={COLORS.textMuted}
                                        autoCapitalize="words"
                                        value={name}
                                        onChangeText={setName}
                                    />
                                </View>
                            </View>

                            <View style={tw`mb-4`}>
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
                                        tw`rounded-2xl px-3.5 py-3 flex-row items-center`,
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
                            </View>

                            <View style={tw`mb-6`}>
                                <Text
                                    style={[
                                        tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                        { color: COLORS.textSecondary },
                                    ]}
                                >
                                    Password
                                </Text>
                                <View
                                    style={[
                                        tw`rounded-2xl px-3.5 py-3 flex-row items-center`,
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
                                        value={password}
                                        onChangeText={setPassword}
                                    />
                                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={tw`pl-2`}>
                                        <Ionicons
                                            name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                                            size={20}
                                            color={COLORS.textMuted}
                                        />
                                    </TouchableOpacity>
                                </View>
                            </View>

                            <TouchableOpacity
                                onPress={handleRegister}
                                disabled={isLoading || !name.trim() || !email.trim() || !password}
                                style={[
                                    tw`rounded-2xl py-3.5 flex-row justify-center items-center`,
                                    {
                                        backgroundColor: COLORS.primary,
                                        opacity: !name.trim() || !email.trim() || !password || isLoading ? 0.55 : 1,
                                    },
                                ]}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Text style={tw`text-white font-bold text-base mr-2`}>Create Account</Text>
                                        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                                    </>
                                )}
                            </TouchableOpacity>
                        </View>
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
