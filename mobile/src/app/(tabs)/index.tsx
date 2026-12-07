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
    const [matchedReportIds, setMatchedReportIds] = useState<Record<string, string>>({});
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');

    const fetchFeed = async () => {
        try {
            const [feedRes, notifRes, matchRes] = await Promise.allSettled([
                api.get('/reports/public'),
                api.get('/notifications'),
                api.get('/matching'),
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
            if (matchRes.status === 'fulfilled') {
                const matches =
                    matchRes.value.data.data?.matches ||
                    (Array.isArray(matchRes.value.data.data) ? matchRes.value.data.data : []);
                const map: Record<string, string> = {};
                for (const m of matches) {
                    const label = m.status === 'confirmed' ? 'AI match ready' : 'Potential match';
                    if (m.lostReportId?._id) map[m.lostReportId._id] = label;
                    if (m.foundReportId?._id) map[m.foundReportId._id] = label;
                }
                setMatchedReportIds(map);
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
            const hay = `${item.itemName || ''} ${item.description || ''} ${item.locationId?.name || ''} ${item.categoryId?.name || ''}`.toLowerCase();
            return hay.includes(q);
        });
    }, [feed, searchQuery, typeFilter]);

    const groupedLocations = useMemo(() => {
        const groups = new Map<string, any[]>();
        for (const item of filteredFeed) {
            const locName = item.locationId?.name || 'Campus';
            const existing = groups.get(locName);
            if (existing) {
                existing.push(item);
            } else {
                groups.set(locName, [item]);
            }
        }
        return Array.from(groups.entries()).map(([locationName, items]) => ({
            locationName,
            items,
        }));
    }, [filteredFeed]);

    return (
        <SafeAreaView edges={['top']} style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            {/* Minimal Top App Bar */}
            <View
                style={[
                    tw`flex-row items-center justify-between px-4 py-3`,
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
                            tw`w-8 h-8 rounded-full items-center justify-center mr-2.5`,
                            { backgroundColor: COLORS.primary },
                        ]}
                    >
                        <Ionicons name="compass" size={18} color="#FFFFFF" />
                    </View>
                    <Text style={[tw`text-[17px] font-bold tracking-tight`, { color: COLORS.text }]}>
                        Campus Search AI
                    </Text>
                </View>

                <View style={tw`flex-row items-center gap-2`}>
                    <View
                        style={[
                            tw`px-2.5 py-1 rounded-lg`,
                            { backgroundColor: COLORS.primarySoft },
                        ]}
                    >
                        <Text style={[tw`text-[11px] font-extrabold tracking-wide`, { color: COLORS.primary }]}>
                            AI ON
                        </Text>
                    </View>

                    <TouchableOpacity
                        onPress={() => router.push('/notifications' as any)}
                        style={[
                            tw`w-9 h-9 rounded-full items-center justify-center relative`,
                            {
                                backgroundColor: COLORS.surface,
                                borderWidth: 1,
                                borderColor: COLORS.border,
                            },
                        ]}
                    >
                        <Ionicons name="notifications-outline" size={18} color={COLORS.textSecondary} />
                        {unreadCount > 0 && (
                            <View
                                style={[
                                    tw`absolute top-1.5 right-1.5 w-2 h-2 rounded-full`,
                                    { backgroundColor: COLORS.danger },
                                ]}
                            />
                        )}
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView
                contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 18, paddingBottom: 32 }}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
                }
            >
                <View style={tw`w-full max-w-[540px] self-center`}>
                    {/* Greeting & Live Counts Row */}
                    <View style={tw`mb-4`}>
                        <Text
                            style={[
                                tw`text-[11px] font-extrabold uppercase tracking-widest mb-1`,
                                { color: COLORS.primary },
                            ]}
                        >
                            Live Campus Wall
                        </Text>
                        <View style={tw`flex-row items-center justify-between gap-2`}>
                            <Text style={[tw`text-[26px] font-extrabold tracking-tight`, { color: COLORS.text }]}>
                                Hi, {user?.name?.split(' ')[0] || 'Student'}
                            </Text>
                            <View style={tw`flex-row items-center gap-2`}>
                                <View
                                    style={[
                                        tw`px-2.5 py-1 rounded-full`,
                                        { backgroundColor: COLORS.lostBg },
                                    ]}
                                >
                                    <Text style={[tw`text-[11px] font-extrabold uppercase`, { color: COLORS.lost }]}>
                                        {lostCount} Lost
                                    </Text>
                                </View>
                                <View
                                    style={[
                                        tw`px-2.5 py-1 rounded-full`,
                                        { backgroundColor: COLORS.foundBg },
                                    ]}
                                >
                                    <Text style={[tw`text-[11px] font-extrabold uppercase`, { color: COLORS.found }]}>
                                        {foundCount} Found
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Compact 3-Action Bar */}
                    <View
                        style={[
                            tw`flex-row items-center gap-2 p-2 rounded-2xl mb-4`,
                            {
                                backgroundColor: COLORS.surface,
                                borderWidth: 1,
                                borderColor: COLORS.border,
                            },
                        ]}
                    >
                        <TouchableOpacity
                            onPress={() => router.push('/new-report?type=found' as any)}
                            style={[
                                tw`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5`,
                                { backgroundColor: COLORS.primary },
                            ]}
                        >
                            <Ionicons name="add-circle-outline" size={16} color="#FFFFFF" />
                            <Text style={tw`text-white font-bold text-xs`}>Found</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => router.push('/new-report?type=lost' as any)}
                            style={[
                                tw`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5`,
                                { backgroundColor: COLORS.lostBg },
                            ]}
                        >
                            <Ionicons name="search" size={15} color={COLORS.lost} />
                            <Text style={[tw`font-bold text-xs`, { color: COLORS.lost }]}>Lost</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            onPress={() => router.push('/scan-tag' as any)}
                            style={[
                                tw`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5`,
                                {
                                    backgroundColor: COLORS.surfaceMuted,
                                    borderWidth: 1,
                                    borderColor: COLORS.border,
                                },
                            ]}
                        >
                            <Ionicons name="qr-code-outline" size={15} color={COLORS.primary} />
                            <Text style={[tw`font-bold text-xs`, { color: COLORS.text }]}>Scan QR</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Search Bar */}
                    <View
                        style={[
                            tw`rounded-full px-4 py-2.5 flex-row items-center mb-3.5`,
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
                            placeholder="Search items or campus zones..."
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

                    {/* Filter Pills with Counts */}
                    <View style={tw`flex-row gap-2 mb-5`}>
                        {([
                            { key: 'all', label: `All (${feed.length})` },
                            { key: 'lost', label: `Lost (${lostCount})` },
                            { key: 'found', label: `Found (${foundCount})` },
                        ] as const).map((pill) => {
                            const active = typeFilter === pill.key;
                            return (
                                <TouchableOpacity
                                    key={pill.key}
                                    onPress={() => setTypeFilter(pill.key)}
                                    style={[
                                        tw`px-4 py-2 rounded-full`,
                                        {
                                            backgroundColor: active ? COLORS.ink : COLORS.surface,
                                            borderWidth: 1,
                                            borderColor: active ? COLORS.ink : COLORS.border,
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            tw`text-xs font-bold`,
                                            { color: active ? '#FFFFFF' : COLORS.textSecondary },
                                        ]}
                                    >
                                        {pill.label}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {/* Grouped Location Sections */}
                    {loading ? (
                        <ActivityIndicator size="large" color={COLORS.primary} style={tw`mt-8`} />
                    ) : groupedLocations.length === 0 ? (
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
                            <Ionicons name="folder-open-outline" size={38} color={COLORS.textMuted} />
                            <Text style={[tw`mt-3 text-sm font-semibold`, { color: COLORS.textMuted }]}>
                                {feed.length === 0 ? 'No active reports yet' : 'No matching reports found'}
                            </Text>
                        </View>
                    ) : (
                        groupedLocations.map((group) => (
                            <View key={group.locationName} style={tw`mb-5`}>
                                <View style={tw`flex-row items-center justify-between px-1 mb-2`}>
                                    <Text
                                        style={[
                                            tw`text-[11px] font-bold uppercase tracking-widest`,
                                            { color: COLORS.textSecondary },
                                        ]}
                                    >
                                        {group.locationName}
                                    </Text>
                                    <Text
                                        style={[
                                            tw`text-[10px] font-bold uppercase tracking-wider font-mono`,
                                            { color: COLORS.textMuted },
                                        ]}
                                    >
                                        {group.items.length} {group.items.length === 1 ? 'report' : 'reports'}
                                    </Text>
                                </View>

                                <View
                                    style={[
                                        tw`rounded-2xl overflow-hidden`,
                                        {
                                            backgroundColor: COLORS.surface,
                                            borderWidth: 1,
                                            borderColor: COLORS.border,
                                        },
                                    ]}
                                >
                                    {group.items.map((item, idx) => {
                                        const thumbUrl = resolveAssetUrl(item.images?.[0]?.url);
                                        const isFound = item.type === 'found';
                                        const matchBadge = matchedReportIds[item._id];
                                        const categoryLabel = item.categoryId?.name || 'Item';
                                        const subtitle = matchBadge
                                            ? `${categoryLabel} · ${matchBadge}`
                                            : categoryLabel;

                                        return (
                                            <TouchableOpacity
                                                key={item._id}
                                                onPress={() => router.push(`/report/${item._id}` as any)}
                                                style={[
                                                    tw`px-4 py-3.5 flex-row items-center`,
                                                    idx > 0
                                                        ? { borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted }
                                                        : null,
                                                ]}
                                            >
                                                {thumbUrl ? (
                                                    <Image
                                                        source={{ uri: thumbUrl }}
                                                        style={[
                                                            tw`w-12 h-12 rounded-xl mr-3.5`,
                                                            { backgroundColor: COLORS.surfaceMuted },
                                                        ]}
                                                        resizeMode="cover"
                                                    />
                                                ) : (
                                                    <View
                                                        style={[
                                                            tw`w-12 h-12 rounded-xl mr-3.5 items-center justify-center`,
                                                            {
                                                                backgroundColor: isFound
                                                                    ? COLORS.foundBg
                                                                    : COLORS.lostBg,
                                                            },
                                                        ]}
                                                    >
                                                        <Ionicons
                                                            name={(item.categoryId?.icon as any) || 'cube-outline'}
                                                            size={20}
                                                            color={isFound ? COLORS.found : COLORS.lost}
                                                        />
                                                    </View>
                                                )}

                                                <View style={tw`flex-1 mr-3`}>
                                                    <Text
                                                        style={[tw`font-bold text-[15px]`, { color: COLORS.text }]}
                                                        numberOfLines={1}
                                                    >
                                                        {item.itemName}
                                                    </Text>
                                                    <Text
                                                        style={[tw`text-xs mt-0.5 font-medium`, { color: COLORS.textMuted }]}
                                                        numberOfLines={1}
                                                    >
                                                        {subtitle}
                                                    </Text>
                                                </View>

                                                <View
                                                    style={[
                                                        tw`px-2.5 py-1 rounded-full`,
                                                        {
                                                            backgroundColor: isFound
                                                                ? COLORS.foundBg
                                                                : COLORS.lostBg,
                                                        },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            tw`text-[10px] font-extrabold uppercase tracking-wide`,
                                                            {
                                                                color: isFound ? COLORS.found : COLORS.lost,
                                                            },
                                                        ]}
                                                    >
                                                        {isFound ? 'Found' : 'Lost'}
                                                    </Text>
                                                </View>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
