import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/useAuthStore';
import { useRouter } from 'expo-router';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';

export default function ProfileScreen() {
    const { user, logout } = useAuthStore();
    const router = useRouter();

    const confirmLogout = () => {
        Alert.alert('Log Out', 'Are you sure you want to log out of Campus Search AI?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Log Out', style: 'destructive', onPress: logout },
        ]);
    };

    const userId = user?._id || user?.id || '';

    return (
        <SafeAreaView edges={['top']} style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            <View
                style={[
                    tw`flex-row items-center justify-between px-5 py-3.5`,
                    {
                        backgroundColor: COLORS.surface,
                        borderBottomWidth: 1,
                        borderBottomColor: COLORS.border,
                    },
                ]}
            >
                <View>
                    <Text style={[tw`text-[11px] font-bold uppercase tracking-widest`, { color: COLORS.primary }]}>
                        Campus Search AI
                    </Text>
                    <Text style={[tw`text-xl font-extrabold tracking-tight`, { color: COLORS.text }]}>
                        Profile
                    </Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36 }}>
                <View style={tw`w-full max-w-[540px] self-center`}>
                {/* Campus Member Pass */}
                <View style={[tw`rounded-3xl p-6 mb-6`, { backgroundColor: COLORS.primary }]}>
                    <View style={tw`flex-row justify-between items-start mb-9`}>
                        <View>
                            <Text style={tw`text-emerald-200 font-bold tracking-widest text-[10px] uppercase`}>
                                Account Role
                            </Text>
                            <Text style={tw`text-white font-black text-base uppercase mt-0.5`}>
                                {user?.role || 'Student'}
                            </Text>
                        </View>
                        <View style={tw`w-10 h-10 rounded-xl bg-white/15 items-center justify-center`}>
                            <Ionicons name="shield-checkmark" size={22} color="#FFFFFF" />
                        </View>
                    </View>

                    <Text style={tw`text-white font-extrabold text-2xl mb-0.5`}>
                        {user?.name || 'Campus Member'}
                    </Text>
                    {user?.username && (
                        <Text style={tw`text-emerald-200 font-bold text-xs mb-1`}>@{user.username}</Text>
                    )}
                    <Text style={tw`text-emerald-100/90 font-medium text-sm`}>{user?.email || 'N/A'}</Text>

                    <View style={tw`mt-6 pt-4 border-t border-white/20 flex-row justify-between items-end`}>
                        <View>
                            <Text style={tw`text-emerald-200/80 text-[10px] font-bold uppercase tracking-widest`}>
                                Member ID
                            </Text>
                            <Text style={tw`text-white font-bold text-sm tracking-widest font-mono mt-0.5`}>
                                {userId ? userId.substring(0, 12).toUpperCase() : '----------------'}
                            </Text>
                        </View>
                        <Ionicons name="qr-code-outline" size={24} color="#FFFFFF" />
                    </View>
                </View>

                <Text style={[tw`text-xs font-bold uppercase tracking-wider mb-3 ml-1`, { color: COLORS.textMuted }]}>
                    Quick Links
                </Text>

                <TouchableOpacity
                    onPress={() => router.push('/notifications' as any)}
                    style={[
                        tw`p-4 rounded-2xl flex-row items-center justify-between mb-6`,
                        {
                            backgroundColor: COLORS.surface,
                            borderWidth: 1,
                            borderColor: COLORS.border,
                        },
                    ]}
                >
                    <View style={tw`flex-row items-center`}>
                        <View
                            style={[
                                tw`w-10 h-10 rounded-xl items-center justify-center mr-3.5`,
                                { backgroundColor: COLORS.primarySoft },
                            ]}
                        >
                            <Ionicons name="notifications-outline" size={19} color={COLORS.primary} />
                        </View>
                        <Text style={[tw`font-bold text-base`, { color: COLORS.text }]}>Notifications</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={19} color={COLORS.textMuted} />
                </TouchableOpacity>

                {user?.role === 'admin' && (
                    <>
                        <Text style={[tw`text-xs font-bold uppercase tracking-wider mb-3 ml-1`, { color: COLORS.lost }]}>
                            Admin Controls
                        </Text>
                        <TouchableOpacity
                            onPress={() => router.push('/admin-cases' as any)}
                            style={[
                                tw`p-4 rounded-2xl flex-row items-center justify-between mb-3`,
                                {
                                    backgroundColor: COLORS.surface,
                                    borderWidth: 1,
                                    borderColor: COLORS.border,
                                },
                            ]}
                        >
                            <View style={tw`flex-row items-center`}>
                                <View
                                    style={[
                                        tw`w-10 h-10 rounded-xl items-center justify-center mr-3.5`,
                                        { backgroundColor: COLORS.lostBg },
                                    ]}
                                >
                                    <Ionicons name="briefcase-outline" size={19} color={COLORS.lost} />
                                </View>
                                <Text style={[tw`font-bold text-base`, { color: COLORS.text }]}>Case Management</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={19} color={COLORS.textMuted} />
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => router.push('/admin-users' as any)}
                            style={[
                                tw`p-4 rounded-2xl flex-row items-center justify-between mb-6`,
                                {
                                    backgroundColor: COLORS.surface,
                                    borderWidth: 1,
                                    borderColor: COLORS.border,
                                },
                            ]}
                        >
                            <View style={tw`flex-row items-center`}>
                                <View
                                    style={[
                                        tw`w-10 h-10 rounded-xl items-center justify-center mr-3.5`,
                                        { backgroundColor: COLORS.lostBg },
                                    ]}
                                >
                                    <Ionicons name="people-outline" size={19} color={COLORS.lost} />
                                </View>
                                <Text style={[tw`font-bold text-base`, { color: COLORS.text }]}>Manage Users</Text>
                            </View>
                            <Ionicons name="chevron-forward" size={19} color={COLORS.textMuted} />
                        </TouchableOpacity>
                    </>
                )}

                <TouchableOpacity
                    onPress={confirmLogout}
                    style={[
                        tw`p-4 rounded-2xl flex-row items-center justify-between`,
                        {
                            backgroundColor: COLORS.dangerBg,
                            borderWidth: 1,
                            borderColor: COLORS.dangerBorder,
                        },
                    ]}
                >
                    <View style={tw`flex-row items-center`}>
                        <View style={tw`w-10 h-10 bg-white rounded-xl items-center justify-center mr-3.5`}>
                            <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
                        </View>
                        <Text style={[tw`font-bold text-base`, { color: COLORS.danger }]}>Log Out</Text>
                    </View>
                </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
