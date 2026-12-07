import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    RefreshControl,
    ActivityIndicator,
    TextInput,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../store/useAuthStore';
import { useState, useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'expo-router';
import api, { resolveAssetUrl } from '../../api/axios';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';

export default function DashboardScreen() {
    const { user } = useAuthStore();
    const router = useRouter();
    const [refreshing, setRefreshing] = useState(false);
    const [feed, setFeed] = useState<any[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');

    const fetchFeed = async () => {
        try {
            const [feedRes, notifRes] = await Promise.allSettled([
                api.get('/reports/public'),
                api.get('/notifications'),
            ]);
            if (feedRes.status === 'fulfilled') {
                setFeed(
                    feedRes.value.data.data?.reports ||
                        (Array.isArray(feedRes.value.data.data) ? feedRes.value.data.data : [])
                );
            }
            if (notifRes.status === 'fulfilled') {
                setUnreadCount(notifRes.value.data.data?.unreadCount || 0);
            }
        } catch (error) {
            console.warn('Failed to fetch feed', error);
        }
    };

    useEffect(() => {
        fetchFeed().finally(() => setLoading(false));
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchFeed().finally(() => setRefreshing(false));
    }, []);

    const lostCount = useMemo(() => feed.filter((item) => item.type === 'lost').length, [feed]);
    const foundCount = useMemo(() => feed.filter((item) => item.type === 'found').length, [feed]);

    const filteredFeed = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return feed.filter((item) => {
            if (typeFilter !== 'all' && item.type !== typeFilter) return false;
            if (!q) return true;
            const hay = `${item.itemName || ''} ${item.description || ''} ${item.locationId?.name || ''}`.toLowerCase();
            return hay.includes(q);
        });
    }, [feed, searchQuery, typeFilter]);

    return (
        <SafeAreaView edges={['top']} style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            {/* Top App Header */}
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
                <View style={tw`flex-row items-center`}>
                    <View
                        style={[
                            tw`w-9 h-9 rounded-xl items-center justify-center mr-3`,
                            { backgroundColor: COLORS.primary },
                        ]}
                    >
                        <Ionicons name="compass" size={20} color="#FFFFFF" />
                    </View>
                    <View>
                        <Text style={[tw`text-base font-extrabold tracking-tight`, { color: COLORS.text }]}>
                            Campus Search AI
                        </Text>
                        <Text style={[tw`text-[11px] font-semibold`, { color: COLORS.textMuted }]}>
                            Live Campus Wall
                        </Text>
                    </View>
                </View>

                <View style={tw`flex-row items-center gap-2.5`}>
                    <TouchableOpacity
                        onPress={() => router.push('/notifications' as any)}
                        style={[
                            tw`w-9 h-9 rounded-xl items-center justify-center relative`,
                            {
                                backgroundColor: COLORS.surfaceMuted,
                                borderWidth: 1,
                                borderColor: COLORS.border,
                            },
                        ]}
                    >
                        <Ionicons name="notifications-outline" size={18} color={COLORS.text} />
                        {unreadCount > 0 && (
                            <View
                                style={[
                                    tw`absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full items-center justify-center`,
                                    { backgroundColor: COLORS.danger },
                                ]}
                            >
                                <Text style={tw`text-white text-[10px] font-bold`}>
                                    {unreadCount > 9 ? '9+' : unreadCount}
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[
                            tw`w-9 h-9 rounded-xl items-center justify-center`,
                            {
                                backgroundColor: COLORS.primarySoft,
                                borderWidth: 1,
                                borderColor: COLORS.primaryMuted,
                            },
                        ]}
                        onPress={() => router.push('/(tabs)/profile' as any)}
                    >
                        <Text style={[tw`font-extrabold text-sm`, { color: COLORS.primary }]}>
                            {user?.name ? user.name[0].toUpperCase() : 'U'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={{ padding: 18, paddingBottom: 32 }}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
                }
            >
                {/* Welcome & Pulse Card */}
                <View
                    style={[
                        tw`mb-4 p-5 rounded-2xl`,
                        {
                            backgroundColor: COLORS.surface,
                            borderWidth: 1,
                            borderColor: COLORS.border,
                        },
                    ]}
                >
                    <View style={tw`flex-row items-center justify-between mb-3`}>
                        <View
                            style={[
                                tw`px-2.5 py-1 rounded-full flex-row items-center`,
                                { backgroundColor: COLORS.primarySoft },
                            ]}
                        >
                            <View style={[tw`w-2 h-2 rounded-full mr-1.5`, { backgroundColor: COLORS.found }]} />
                            <Text style={[tw`text-[11px] font-bold`, { color: COLORS.primary }]}>
                                AI Matching Active
                            </Text>
                        </View>
                        <Text style={[tw`text-xs font-semibold`, { color: COLORS.textMuted }]}>
                            {feed.length} active
                        </Text>
                    </View>

                    <Text style={[tw`text-2xl font-extrabold tracking-tight mb-1`, { color: COLORS.text }]}>
                        Hi, {user?.name?.split(' ')[0] || 'Student'}
                    </Text>
                    <Text style={[tw`text-xs leading-5 mb-4`, { color: COLORS.textSecondary }]}>
                        Report lost or found items with a photo—CLIP visual &amp; semantic AI finds matches automatically.
                    </Text>

                    <View
                        style={[
                            tw`flex-row rounded-xl p-3`,
                            { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <View style={tw`flex-1`}>
                            <Text style={[tw`text-[10px] font-bold uppercase tracking-wider`, { color: COLORS.textMuted }]}>
                                Lost Reports
                            </Text>
                            <Text style={[tw`text-lg font-extrabold mt-0.5`, { color: COLORS.lost }]}>
                                {lostCount}
                            </Text>
                        </View>
                        <View style={[tw`w-[1px] mx-3`, { backgroundColor: COLORS.border }]} />
                        <View style={tw`flex-1`}>
                            <Text style={[tw`text-[10px] font-bold uppercase tracking-wider`, { color: COLORS.textMuted }]}>
                                Found Reports
                            </Text>
                            <Text style={[tw`text-lg font-extrabold mt-0.5`, { color: COLORS.found }]}>
                                {foundCount}
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Primary Actions */}
                <View style={tw`flex-row gap-3 mb-3`}>
                    <TouchableOpacity
                        onPress={() => router.push('/new-report?type=found' as any)}
                        style={[
                            tw`flex-1 p-4 rounded-2xl flex-row items-center`,
                            { backgroundColor: COLORS.primary },
                        ]}
                    >
                        <View style={tw`w-9 h-9 rounded-xl bg-white/15 items-center justify-center mr-3`}>
                            <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
                        </View>
                        <View style={tw`flex-1`}>
                            <Text style={tw`text-white font-bold text-sm`}>Found Item</Text>
                            <Text style={tw`text-emerald-100/80 text-[11px]`}>Post photo</Text>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                        onPress={() => router.push('/new-report?type=lost' as any)}
                        style={[
                            tw`flex-1 p-4 rounded-2xl flex-row items-center`,
                            {
                                backgroundColor: COLORS.surface,
                                borderWidth: 1,
                                borderColor: COLORS.border,
                            },
                        ]}
                    >
                        <View
                            style={[
                                tw`w-9 h-9 rounded-xl items-center justify-center mr-3`,
                                { backgroundColor: COLORS.lostBg },
                            ]}
                        >
                            <Ionicons name="search" size={18} color={COLORS.lost} />
                        </View>
                        <View style={tw`flex-1`}>
                            <Text style={[tw`font-bold text-sm`, { color: COLORS.text }]}>Report Lost</Text>
                            <Text style={[tw`text-[11px]`, { color: COLORS.textMuted }]}>Start AI scan</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                <TouchableOpacity
                    onPress={() => router.push('/scan-tag' as any)}
                    style={[
                        tw`p-3.5 rounded-2xl flex-row items-center justify-center mb-6`,
                        {
                            backgroundColor: COLORS.surface,
                            borderWidth: 1,
                            borderColor: COLORS.border,
                        },
                    ]}
                >
                    <Ionicons name="qr-code-outline" size={18} color={COLORS.primary} style={tw`mr-2`} />
                    <Text style={[tw`font-bold text-sm`, { color: COLORS.primary }]}>Scan Smart QR Tag</Text>
                </TouchableOpacity>

                {/* Live Feed Header + Search & Filter */}
                <View style={tw`flex-row justify-between items-center mb-3 px-0.5`}>
                    <Text style={[tw`font-extrabold text-base`, { color: COLORS.text }]}>
                        Recent Campus Reports
                    </Text>
                    <TouchableOpacity onPress={onRefresh} style={tw`p-1`}>
                        <Ionicons name="refresh" size={18} color={COLORS.textMuted} />
                    </TouchableOpacity>
                </View>

                <View
                    style={[
                        tw`rounded-2xl px-3.5 py-2.5 flex-row items-center mb-3`,
                        {
                            backgroundColor: COLORS.surface,
                            borderWidth: 1,
                            borderColor: COLORS.border,
                        },
                    ]}
                >
                    <Ionicons name="search" size={17} color={COLORS.textMuted} />
                    <TextInput
                        style={[tw`flex-1 ml-2.5 text-sm font-medium`, { color: COLORS.text }]}
                        placeholder="Search items or locations..."
                        placeholderTextColor={COLORS.textMuted}
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery.length > 0 && (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                        </TouchableOpacity>
                    )}
                </View>

                <View style={tw`flex-row gap-2 mb-4`}>
                    {(['all', 'lost', 'found'] as const).map((pill) => {
                        const active = typeFilter === pill;
                        return (
                            <TouchableOpacity
                                key={pill}
                                onPress={() => setTypeFilter(pill)}
                                style={[
                                    tw`px-3.5 py-1.5 rounded-full`,
                                    {
                                        backgroundColor: active ? COLORS.primary : COLORS.surface,
                                        borderWidth: 1,
                                        borderColor: active ? COLORS.primary : COLORS.border,
                                    },
                                ]}
                            >
                                <Text
                                    style={[
                                        tw`text-xs font-bold capitalize`,
                                        { color: active ? '#FFFFFF' : COLORS.textSecondary },
                                    ]}
                                >
                                    {pill}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={tw`mt-8`} />
                ) : filteredFeed.length === 0 ? (
                    <View
                        style={[
                            tw`items-center justify-center py-10 rounded-2xl`,
                            {
                                backgroundColor: COLORS.surface,
                                borderWidth: 1,
                                borderColor: COLORS.border,
                            },
                        ]}
                    >
                        <Ionicons name="folder-open-outline" size={40} color={COLORS.textMuted} />
                        <Text style={[tw`mt-3 text-sm font-semibold`, { color: COLORS.textMuted }]}>
                            {feed.length === 0 ? 'No active reports yet' : 'No matching reports found'}
                        </Text>
                    </View>
                ) : (
                    filteredFeed.map((item) => {
                        const thumbUrl = resolveAssetUrl(item.images?.[0]?.url);
                        const isFound = item.type === 'found';

                        return (
                            <TouchableOpacity
                                key={item._id}
                                onPress={() => router.push(`/report/${item._id}` as any)}
                                style={[
                                    tw`p-3.5 rounded-2xl mb-3 flex-row items-center`,
                                    {
                                        backgroundColor: COLORS.surface,
                                        borderWidth: 1,
                                        borderColor: COLORS.border,
                                    },
                                ]}
                            >
                                {thumbUrl ? (
                                    <Image
                                        source={{ uri: thumbUrl }}
                                        style={[tw`w-14 h-14 rounded-xl mr-3.5`, { backgroundColor: COLORS.surfaceMuted }]}
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <View
                                        style={[
                                            tw`w-14 h-14 rounded-xl mr-3.5 items-center justify-center`,
                                            {
                                                backgroundColor: isFound ? COLORS.foundBg : COLORS.lostBg,
                                            },
                                        ]}
                                    >
                                        <Ionicons
                                            name={(item.categoryId?.icon as any) || 'cube-outline'}
                                            size={22}
                                            color={isFound ? COLORS.found : COLORS.lost}
                                        />
                                    </View>
                                )}

                                <View style={tw`flex-1 mr-2`}>
                                    <View style={tw`flex-row items-center gap-1.5 mb-0.5`}>
                                        <View
                                            style={[
                                                tw`px-2 py-0.5 rounded-md`,
                                                { backgroundColor: isFound ? COLORS.foundBg : COLORS.lostBg },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    tw`text-[10px] font-extrabold uppercase`,
                                                    { color: isFound ? COLORS.found : COLORS.lost },
                                                ]}
                                            >
                                                {isFound ? 'Found' : 'Lost'}
                                            </Text>
                                        </View>
                                        {item.categoryId?.name && (
                                            <Text style={[tw`text-[11px] font-medium`, { color: COLORS.textMuted }]}>
                                                {item.categoryId.name}
                                            </Text>
                                        )}
                                    </View>
                                    <Text style={[tw`font-bold text-base`, { color: COLORS.text }]} numberOfLines={1}>
                                        {item.itemName}
                                    </Text>
                                    <View style={tw`flex-row items-center mt-0.5`}>
                                        <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
                                        <Text style={[tw`text-xs ml-1`, { color: COLORS.textSecondary }]} numberOfLines={1}>
                                            {item.locationId?.name || 'Campus'}
                                        </Text>
                                    </View>
                                </View>

                                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
                            </TouchableOpacity>
                        );
                    })
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
