import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import api from '../api/axios';
import { useAuthStore } from '../store/useAuthStore';
import { COLORS } from '../theme/tokens';
import tw from 'twrnc';

export default function AdminUsersScreen() {
    const router = useRouter();
    const { user: currentUser } = useAuthStore();
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/' as any);
        }
    };

    const fetchUsers = async () => {
        try {
            setLoading(true);
            const res = await api.get('/admin/users?limit=50');
            setUsers(res.data.data.users || []);
        } catch {
            Alert.alert('Error', 'Failed to fetch users from server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const toggleStatus = async (id: string, currentStatus: boolean) => {
        try {
            setActionLoading(id);
            await api.patch(`/admin/users/${id}/status`, { isActive: !currentStatus });
            setUsers((prev) => prev.map((u) => (u._id === id ? { ...u, isActive: !currentStatus } : u)));
        } catch {
            Alert.alert('Error', 'Could not update user status.');
        } finally {
            setActionLoading(null);
        }
    };

    const confirmDelete = (id: string, email: string) => {
        Alert.alert('Delete User', `Are you sure you want to permanently remove ${email}?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: () => deleteUser(id) },
        ]);
    };

    const deleteUser = async (id: string) => {
        try {
            setActionLoading(id);
            await api.delete(`/admin/users/${id}`);
            setUsers((prev) => prev.filter((u) => u._id !== id));
            Alert.alert('Success', 'User removed.');
        } catch {
            Alert.alert('Error', 'Could not delete user.');
        } finally {
            setActionLoading(null);
        }
    };

    const selfId = currentUser?._id || currentUser?.id;

    return (
        <SafeAreaView edges={['top']} style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            <View
                style={[
                    tw`flex-row items-center px-4 py-3.5`,
                    { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
                ]}
            >
                <TouchableOpacity
                    onPress={handleBack}
                    style={[
                        tw`p-2 rounded-xl mr-3`,
                        { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                    ]}
                >
                    <Ionicons name="arrow-back" size={20} color={COLORS.text} />
                </TouchableOpacity>
                <View>
                    <Text style={[tw`font-extrabold text-lg`, { color: COLORS.text }]}>Manage Users</Text>
                    <Text style={[tw`text-[10px] font-bold uppercase tracking-widest`, { color: COLORS.primary }]}>
                        Admin Controls
                    </Text>
                </View>
                <TouchableOpacity onPress={fetchUsers} style={tw`ml-auto p-2`}>
                    <Ionicons name="refresh" size={20} color={COLORS.textMuted} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={tw`flex-1 justify-center items-center`}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 48 }}>
                    {users.length === 0 && (
                        <View
                            style={[
                                tw`items-center justify-center py-12 rounded-2xl`,
                                { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                            ]}
                        >
                            <Ionicons name="people-outline" size={42} color={COLORS.textMuted} />
                            <Text style={[tw`font-bold mt-3 text-xs uppercase tracking-widest`, { color: COLORS.textMuted }]}>
                                No users found
                            </Text>
                        </View>
                    )}

                    {users.map((u) => {
                        const isSelf = u._id === selfId;
                        return (
                            <View
                                key={u._id}
                                style={[
                                    tw`rounded-2xl p-4 mb-3.5`,
                                    { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                                ]}
                            >
                                <View
                                    style={[
                                        tw`flex-row justify-between items-start pb-2.5`,
                                        { borderBottomWidth: !isSelf ? 1 : 0, borderBottomColor: COLORS.border },
                                    ]}
                                >
                                    <View style={tw`flex-1 mr-3`}>
                                        <Text style={[tw`font-bold text-base`, { color: COLORS.text }]}>
                                            {u.name}{' '}
                                            {isSelf && <Text style={{ color: COLORS.primary, fontSize: 12 }}>(You)</Text>}
                                        </Text>
                                        <Text style={[tw`font-medium text-xs mt-0.5`, { color: COLORS.textMuted }]} numberOfLines={1}>
                                            {u.email}
                                        </Text>
                                    </View>
                                    <View style={tw`items-end`}>
                                        <Text
                                            style={[
                                                tw`text-[10px] font-extrabold uppercase tracking-wider`,
                                                { color: u.role === 'admin' ? COLORS.lost : COLORS.textSecondary },
                                            ]}
                                        >
                                            {u.role}
                                        </Text>
                                        <Text
                                            style={[
                                                tw`text-[10px] mt-1 font-bold uppercase`,
                                                { color: u.isActive ? COLORS.found : COLORS.danger },
                                            ]}
                                        >
                                            {u.isActive ? 'Active' : 'Suspended'}
                                        </Text>
                                    </View>
                                </View>

                                {!isSelf && (
                                    <View style={tw`flex-row gap-2 mt-3`}>
                                        <TouchableOpacity
                                            disabled={actionLoading === u._id}
                                            onPress={() => toggleStatus(u._id, u.isActive)}
                                            style={[
                                                tw`flex-1 rounded-xl py-2.5 items-center justify-center flex-row`,
                                                {
                                                    backgroundColor: u.isActive ? COLORS.lostBg : COLORS.foundBg,
                                                    borderWidth: 1,
                                                    borderColor: u.isActive ? COLORS.lostBorder : COLORS.foundBorder,
                                                },
                                            ]}
                                        >
                                            {actionLoading === u._id ? (
                                                <ActivityIndicator size="small" color={COLORS.text} />
                                            ) : (
                                                <>
                                                    <Ionicons
                                                        name={u.isActive ? 'pause-circle' : 'play-circle'}
                                                        size={16}
                                                        color={u.isActive ? COLORS.lost : COLORS.found}
                                                    />
                                                    <Text
                                                        style={[
                                                            tw`font-bold text-xs ml-1.5`,
                                                            { color: u.isActive ? COLORS.lost : COLORS.found },
                                                        ]}
                                                    >
                                                        {u.isActive ? 'Suspend' : 'Activate'}
                                                    </Text>
                                                </>
                                            )}
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                            disabled={actionLoading === u._id}
                                            onPress={() => confirmDelete(u._id, u.email)}
                                            style={[
                                                tw`rounded-xl px-4 py-2.5 items-center justify-center`,
                                                {
                                                    backgroundColor: COLORS.dangerBg,
                                                    borderWidth: 1,
                                                    borderColor: COLORS.dangerBorder,
                                                },
                                            ]}
                                        >
                                            <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                                        </TouchableOpacity>
                                    </View>
                                )}
                            </View>
                        );
                    })}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}
