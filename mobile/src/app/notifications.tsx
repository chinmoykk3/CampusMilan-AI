import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import api from '../api/axios';
import { COLORS } from '../theme/tokens';
import tw from 'twrnc';

export default function NotificationsScreen() {
    const router = useRouter();
    const [notifications, setNotifications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            setNotifications(
                res.data.data?.notifications ||
                    (Array.isArray(res.data.data) ? res.data.data : [])
            );
        } catch (error) {
            console.warn('Failed to fetch notifications', error);
        }
    };

    useEffect(() => {
        fetchNotifications().finally(() => setLoading(false));
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchNotifications().finally(() => setRefreshing(false));
    }, []);

    const markAllAsRead = async () => {
        try {
            await api.put('/notifications/mark-all-read');
            setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        } catch (error) {
            console.warn('Failed to mark all notifications as read', error);
        }
    };

    const handleNotificationPress = async (item: any) => {
        if (!item.isRead) {
            try {
                await api.put(`/notifications/${item._id}/read`);
                setNotifications((prev) =>
                    prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
                );
            } catch (error) {
                console.warn('Failed to mark notification as read', error);
            }
        }

        if (item.relatedMatchId) {
            router.push(`/match/${item.relatedMatchId}` as any);
        } else if (item.relatedReportId) {
            router.push(`/report/${item.relatedReportId}` as any);
        }
    };

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/' as any);
        }
    };

    const hasUnread = notifications.some((n) => !n.isRead);

    return (
        <SafeAreaView edges={['top']} style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            <View
                style={[
                    tw`flex-row items-center justify-between px-4 py-3.5`,
                    { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderBottomColor: COLORS.border },
                ]}
            >
                <View style={tw`flex-row items-center`}>
                    <TouchableOpacity
                        onPress={handleBack}
                        style={[
                            tw`p-2 rounded-xl mr-3`,
                            { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Ionicons name="arrow-back" size={20} color={COLORS.text} />
                    </TouchableOpacity>
                    <Text style={[tw`font-extrabold text-lg`, { color: COLORS.text }]}>Notifications</Text>
                </View>

                {hasUnread && (
                    <TouchableOpacity
                        onPress={markAllAsRead}
                        style={[
                            tw`px-3 py-1.5 rounded-lg`,
                            { backgroundColor: COLORS.primarySoft, borderWidth: 1, borderColor: COLORS.primaryMuted },
                        ]}
                    >
                        <Text style={[tw`text-xs font-bold`, { color: COLORS.primary }]}>Mark all read</Text>
                    </TouchableOpacity>
                )}
            </View>

            <ScrollView
                contentContainerStyle={tw`p-4 pb-20`}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
                }
            >
                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={tw`mt-8`} />
                ) : notifications.length === 0 ? (
                    <View
                        style={[
                            tw`items-center justify-center py-12 rounded-2xl`,
                            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Ionicons name="notifications-off-outline" size={42} color={COLORS.textMuted} />
                        <Text style={[tw`mt-3 text-center text-sm font-medium`, { color: COLORS.textMuted }]}>
                            No notifications yet.
                        </Text>
                    </View>
                ) : (
                    notifications.map((item) => (
                        <TouchableOpacity
                            key={item._id}
                            onPress={() => handleNotificationPress(item)}
                            style={[
                                tw`p-4 rounded-2xl mb-3`,
                                {
                                    backgroundColor: item.isRead ? COLORS.surface : COLORS.primarySoft,
                                    borderWidth: 1,
                                    borderColor: item.isRead ? COLORS.border : COLORS.primaryMuted,
                                },
                            ]}
                        >
                            <View style={tw`flex-row justify-between items-start mb-1.5`}>
                                <Text style={[tw`font-bold text-sm flex-1`, { color: COLORS.text }]}>
                                    {item.title}
                                </Text>
                                {!item.isRead && (
                                    <View style={[tw`w-2.5 h-2.5 rounded-full ml-2 mt-1`, { backgroundColor: COLORS.primary }]} />
                                )}
                            </View>
                            <Text style={[tw`text-xs leading-5 mb-2.5`, { color: COLORS.textSecondary }]}>
                                {item.message}
                            </Text>
                            <View style={tw`flex-row items-center justify-between`}>
                                <Text style={[tw`text-[11px]`, { color: COLORS.textMuted }]}>
                                    {new Date(item.createdAt).toLocaleString()}
                                </Text>
                                {(item.relatedMatchId || item.relatedReportId) && (
                                    <Text style={[tw`text-[11px] font-bold`, { color: COLORS.primary }]}>
                                        View details →
                                    </Text>
                                )}
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
