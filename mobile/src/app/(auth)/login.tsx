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

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(true);
    const { login, isLoading, error } = useAuthStore();
    const router = useRouter();

    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(16)).current;

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, { toValue: 1, duration: 450, useNativeDriver: Platform.OS !== 'web' }),
            Animated.spring(slideAnim, { toValue: 0, tension: 60, friction: 9, useNativeDriver: Platform.OS !== 'web' }),
        ]).start();
    }, [fadeAnim, slideAnim]);

    const handleLogin = async () => {
        if (!email.trim() || !password) return;
        try {
            await login(email.trim(), password);
        } catch {
            // error surfaced via store
        }
    };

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
                        {/* Brand Header */}
                        <View style={tw`items-center mb-7`}>
                            <View
                                style={[
                                    tw`w-14 h-14 rounded-2xl items-center justify-center mb-4`,
                                    { backgroundColor: COLORS.primary },
                                ]}
                            >
                                <Ionicons name="compass" size={28} color="#FFFFFF" />
                            </View>
                            <Text style={[tw`text-3xl font-extrabold tracking-tight`, { color: COLORS.text }]}>
                                Campus Search{' '}
                                <Text style={{ color: COLORS.primary }}>AI</Text>
                            </Text>
                            <Text
                                style={[
                                    tw`text-xs font-bold uppercase tracking-widest mt-1.5`,
                                    { color: COLORS.textMuted },
                                ]}
                            >
                                Connect • Recover • Return
                            </Text>
                        </View>

                        {/* Auth Card */}
                        <View
                            style={[
                                tw`rounded-3xl p-6`,
                                {
                                    backgroundColor: COLORS.surface,
                                    borderWidth: 1,
                                    borderColor: COLORS.border,
                                },
                            ]}
                        >
                            <View style={tw`mb-5`}>
                                <Text style={[tw`text-2xl font-extrabold tracking-tight`, { color: COLORS.text }]}>
                                    Sign in
                                </Text>
                                <Text style={[tw`text-sm font-medium mt-1`, { color: COLORS.textMuted }]}>
                                    Access your Campus Search AI account
                                </Text>
                            </View>

                            {error && (
                                <View
                                    style={[
                                        tw`p-3.5 rounded-2xl mb-4 flex-row items-center`,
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

                            <View style={tw`mb-3.5`}>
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

                            <View style={tw`mb-4`}>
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
                                        placeholder="••••••••"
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

                            <View style={tw`flex-row justify-between items-center mb-5 px-1`}>
                                <TouchableOpacity
                                    onPress={() => setRememberMe(!rememberMe)}
                                    style={tw`flex-row items-center`}
                                >
                                    <View
                                        style={[
                                            tw`w-5 h-5 rounded-md mr-2 items-center justify-center`,
                                            {
                                                backgroundColor: rememberMe ? COLORS.primary : COLORS.surfaceMuted,
                                                borderWidth: 1,
                                                borderColor: rememberMe ? COLORS.primary : COLORS.borderStrong,
                                            },
                                        ]}
                                    >
                                        {rememberMe && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                                    </View>
                                    <Text style={[tw`font-semibold text-xs`, { color: COLORS.textSecondary }]}>
                                        Remember me
                                    </Text>
                                </TouchableOpacity>

                                <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password' as any)}>
                                    <Text style={[tw`font-bold text-xs`, { color: COLORS.primary }]}>
                                        Forgot password?
                                    </Text>
                                </TouchableOpacity>
                            </View>

                            <TouchableOpacity
                                onPress={handleLogin}
                                disabled={isLoading || !email.trim() || !password}
                                style={[
                                    tw`rounded-2xl py-3.5 flex-row justify-center items-center`,
                                    {
                                        backgroundColor: COLORS.primary,
                                        opacity: !email.trim() || !password || isLoading ? 0.55 : 1,
                                    },
                                ]}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <>
                                        <Text style={tw`text-white font-bold text-base mr-2`}>Sign in</Text>
                                        <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                                    </>
                                )}
                            </TouchableOpacity>

                            <View style={tw`flex-row items-center justify-center my-5`}>
                                <View style={[tw`h-[1px] flex-1`, { backgroundColor: COLORS.border }]} />
                                <Text
                                    style={[
                                        tw`font-bold text-[10px] mx-3 uppercase tracking-widest`,
                                        { color: COLORS.textMuted },
                                    ]}
                                >
                                    New here?
                                </Text>
                                <View style={[tw`h-[1px] flex-1`, { backgroundColor: COLORS.border }]} />
                            </View>

                            <TouchableOpacity
                                onPress={() => router.push('/(auth)/register')}
                                style={[
                                    tw`rounded-2xl py-3.5 flex-row items-center justify-center`,
                                    {
                                        backgroundColor: COLORS.primarySoft,
                                        borderWidth: 1,
                                        borderColor: COLORS.primaryMuted,
                                    },
                                ]}
                            >
                                <Ionicons name="person-add-outline" size={18} color={COLORS.primary} style={tw`mr-2`} />
                                <Text style={[tw`font-bold text-sm`, { color: COLORS.primary }]}>
                                    Create Student Account
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {/* Trust Highlights */}
                        <View style={tw`flex-row justify-between mt-5 gap-2.5`}>
                            <View
                                style={[
                                    tw`flex-1 rounded-2xl p-3 items-center`,
                                    { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                                ]}
                            >
                                <Ionicons name="sparkles-outline" size={18} color={COLORS.primary} />
                                <Text style={[tw`text-[11px] font-bold mt-1 text-center`, { color: COLORS.text }]}>
                                    CLIP + AI Match
                                </Text>
                            </View>
                            <View
                                style={[
                                    tw`flex-1 rounded-2xl p-3 items-center`,
                                    { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                                ]}
                            >
                                <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.found} />
                                <Text style={[tw`text-[11px] font-bold mt-1 text-center`, { color: COLORS.text }]}>
                                    Campus Verified
                                </Text>
                            </View>
                            <View
                                style={[
                                    tw`flex-1 rounded-2xl p-3 items-center`,
                                    { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                                ]}
                            >
                                <Ionicons name="qr-code-outline" size={18} color={COLORS.lost} />
                                <Text style={[tw`text-[11px] font-bold mt-1 text-center`, { color: COLORS.text }]}>
                                    Smart QR Tags
                                </Text>
                            </View>
                        </View>
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
