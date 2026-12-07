import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useState, useCallback, useEffect } from 'react';
import api, { resolveAssetUrl } from '../../api/axios';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';
import { useRouter } from 'expo-router';

export default function ReportsScreen() {
    const router = useRouter();
    const [refreshing, setRefreshing] = useState(false);
    const [reports, setReports] = useState<any[]>([]);
    const [matches, setMatches] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<'reports' | 'matches'>('reports');

    const fetchData = async () => {
        try {
            const [paramsRep, paramsMatch] = await Promise.all([
                api.get('/reports'),
                api.get('/matching'),
            ]);
            setReports(
                paramsRep.data.data?.reports ||
                    (Array.isArray(paramsRep.data.data) ? paramsRep.data.data : [])
            );
            setMatches(
                paramsMatch.data.data?.matches ||
                    (Array.isArray(paramsMatch.data.data) ? paramsMatch.data.data : [])
            );
        } catch (error) {
            console.warn('Failed to fetch reports/matches', error);
        }
    };

    useEffect(() => {
        fetchData().finally(() => setLoading(false));
    }, []);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        fetchData().finally(() => setRefreshing(false));
    }, []);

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
                        Reports &amp; Matches
                    </Text>
                </View>
                <TouchableOpacity
                    onPress={() => router.push('/new-report?type=lost' as any)}
                    style={[
                        tw`px-3.5 py-2 rounded-xl flex-row items-center gap-1.5`,
                        { backgroundColor: COLORS.primary },
                    ]}
                >
                    <Ionicons name="add" size={16} color="#FFFFFF" />
                    <Text style={tw`text-white text-xs font-bold`}>New Report</Text>
                </TouchableOpacity>
            </View>

            {/* Segmented Tab Switcher */}
            <View style={tw`px-5 pt-4 pb-1`}>
                <View
                    style={[
                        tw`flex-row p-1 rounded-2xl`,
                        { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                    ]}
                >
                    <TouchableOpacity
                        onPress={() => setTab('reports')}
                        style={[
                            tw`flex-1 py-2.5 rounded-xl`,
                            tab === 'reports' ? { backgroundColor: COLORS.surface } : null,
                        ]}
                    >
                        <Text
                            style={[
                                tw`text-center font-bold text-xs`,
                                { color: tab === 'reports' ? COLORS.primary : COLORS.textMuted },
                            ]}
                        >
                            My Reports ({reports.length})
                        </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        onPress={() => setTab('matches')}
                        style={[
                            tw`flex-1 py-2.5 rounded-xl`,
                            tab === 'matches' ? { backgroundColor: COLORS.surface } : null,
                        ]}
                    >
                        <Text
                            style={[
                                tw`text-center font-bold text-xs`,
                                { color: tab === 'matches' ? COLORS.primary : COLORS.textMuted },
                            ]}
                        >
                            AI Matches ({matches.length})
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
                <View style={tw`w-full max-w-[540px] self-center`}>
                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={tw`mt-8`} />
                ) : tab === 'reports' ? (
                    !Array.isArray(reports) || reports.length === 0 ? (
                        <View
                            style={[
                                tw`items-center justify-center py-12 rounded-2xl`,
                                { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                            ]}
                        >
                            <Ionicons name="document-text-outline" size={42} color={COLORS.textMuted} />
                            <Text style={[tw`mt-3 text-center px-8 text-sm font-medium`, { color: COLORS.textMuted }]}>
                                You have not submitted any lost or found reports yet.
                            </Text>
                        </View>
                    ) : (
                        reports.map((item) => {
                            const thumbUrl = resolveAssetUrl(item.images?.[0]?.url);
                            const isFound = item.type === 'found';
                            const formattedDate = item.date
                                ? new Date(item.date).toLocaleDateString()
                                : 'Unknown date';

                            return (
                                <TouchableOpacity
                                    key={item._id}
                                    onPress={() => router.push(`/report/${item._id}` as any)}
                                    style={[
                                        tw`p-4 rounded-2xl mb-3.5`,
                                        {
                                            backgroundColor: COLORS.surface,
                                            borderWidth: 1,
                                            borderColor: COLORS.border,
                                        },
                                    ]}
                                >
                                    <View style={tw`flex-row justify-between items-center mb-3`}>
                                        <View style={tw`flex-row items-center`}>
                                            <Ionicons
                                                name={isFound ? 'add-circle' : 'search'}
                                                size={16}
                                                color={isFound ? COLORS.found : COLORS.lost}
                                            />
                                            <Text
                                                style={[
                                                    tw`ml-1.5 font-bold text-[11px] uppercase tracking-wider`,
                                                    { color: isFound ? COLORS.found : COLORS.lost },
                                                ]}
                                            >
                                                {item.type} Item
                                            </Text>
                                        </View>
                                        <View
                                            style={[
                                                tw`px-2.5 py-0.5 rounded-full`,
                                                {
                                                    backgroundColor:
                                                        item.status === 'resolved'
                                                            ? COLORS.foundBg
                                                            : item.status === 'active'
                                                              ? COLORS.primarySoft
                                                              : COLORS.surfaceMuted,
                                                },
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    tw`text-[10px] font-bold uppercase`,
                                                    {
                                                        color:
                                                            item.status === 'resolved'
                                                                ? COLORS.found
                                                                : item.status === 'active'
                                                                  ? COLORS.primary
                                                                  : COLORS.textMuted,
                                                    },
                                                ]}
                                            >
                                                {item.status}
                                            </Text>
                                        </View>
                                    </View>

                                    <View style={tw`flex-row items-start`}>
                                        {thumbUrl && (
                                            <Image
                                                source={{ uri: thumbUrl }}
                                                style={[tw`w-16 h-16 rounded-xl mr-3.5`, { backgroundColor: COLORS.surfaceMuted }]}
                                                resizeMode="cover"
                                            />
                                        )}
                                        <View style={tw`flex-1`}>
                                            <Text style={[tw`font-bold text-base mb-1`, { color: COLORS.text }]}>
                                                {item.itemName}
                                            </Text>
                                            <Text style={[tw`text-xs leading-5`, { color: COLORS.textSecondary }]} numberOfLines={2}>
                                                {item.description}
                                            </Text>
                                        </View>
                                    </View>

                                    <View
                                        style={[
                                            tw`flex-row items-center mt-3 pt-2.5`,
                                            { borderTopWidth: 1, borderTopColor: COLORS.border },
                                        ]}
                                    >
                                        <Ionicons name="location-outline" size={14} color={COLORS.textMuted} />
                                        <Text style={[tw`text-xs ml-1 mr-4`, { color: COLORS.textMuted }]}>
                                            {item.locationId?.name || 'Unknown'}
                                        </Text>
                                        <Ionicons name="calendar-outline" size={14} color={COLORS.textMuted} />
                                        <Text style={[tw`text-xs ml-1`, { color: COLORS.textMuted }]}>{formattedDate}</Text>
                                    </View>
                                </TouchableOpacity>
                            );
                        })
                    )
                ) : !Array.isArray(matches) || matches.length === 0 ? (
                    <View
                        style={[
                            tw`items-center justify-center py-12 rounded-2xl`,
                            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Ionicons name="sparkles-outline" size={42} color={COLORS.textMuted} />
                        <Text style={[tw`mt-3 text-center px-8 text-sm font-medium`, { color: COLORS.textMuted }]}>
                            No AI matches found for your reports yet.
                        </Text>
                    </View>
                ) : (
                    matches.map((match) => {
                        const imageScore = match.scores?.image ?? 0;
                        const overallPct = ((match.scores?.overall ?? 0) * 100).toFixed(0);
                        const lostImg = resolveAssetUrl(match.lostReportId?.images?.[0]?.url);
                        const foundImg = resolveAssetUrl(match.foundReportId?.images?.[0]?.url);

                        return (
                            <View
                                key={match._id}
                                style={[
                                    tw`p-4 rounded-2xl mb-3.5`,
                                    {
                                        backgroundColor: COLORS.surface,
                                        borderWidth: 1,
                                        borderColor: COLORS.border,
                                    },
                                ]}
                            >
                                <View style={tw`flex-row justify-between items-center mb-3`}>
                                    <View style={tw`flex-row items-center gap-1.5`}>
                                        <Ionicons name="sparkles" size={15} color={COLORS.primary} />
                                        <Text style={[tw`font-bold text-xs uppercase tracking-wider`, { color: COLORS.primary }]}>
                                            {match.status === 'confirmed' ? 'Match Confirmed' : 'AI Match Found'}
                                        </Text>
                                    </View>
                                    <View style={[tw`px-2.5 py-1 rounded-full`, { backgroundColor: COLORS.primarySoft }]}>
                                        <Text style={[tw`font-extrabold text-xs`, { color: COLORS.primary }]}>
                                            {overallPct}% Match
                                        </Text>
                                    </View>
                                </View>

                                <View
                                    style={[
                                        tw`flex-row items-center justify-between mb-3 p-3 rounded-xl`,
                                        {
                                            backgroundColor: COLORS.surfaceMuted,
                                            borderWidth: 1,
                                            borderColor: COLORS.border,
                                        },
                                    ]}
                                >
                                    <View style={tw`flex-row items-center flex-1 mr-2`}>
                                        {lostImg && (
                                            <Image
                                                source={{ uri: lostImg }}
                                                style={tw`w-10 h-10 rounded-lg mr-2.5`}
                                            />
                                        )}
                                        <View style={tw`flex-1`}>
                                            <Text style={[tw`text-[10px] font-bold uppercase`, { color: COLORS.lost }]}>
                                                Lost
                                            </Text>
                                            <Text style={[tw`font-bold text-xs`, { color: COLORS.text }]} numberOfLines={1}>
                                                {match.lostReportId?.itemName || 'Lost Item'}
                                            </Text>
                                        </View>
                                    </View>
                                    <Ionicons name="swap-horizontal" size={16} color={COLORS.textMuted} />
                                    <View style={tw`flex-row items-center flex-1 ml-2 justify-end`}>
                                        <View style={tw`flex-1 items-end`}>
                                            <Text style={[tw`text-[10px] font-bold uppercase`, { color: COLORS.found }]}>
                                                Found
                                            </Text>
                                            <Text style={[tw`font-bold text-xs`, { color: COLORS.text }]} numberOfLines={1}>
                                                {match.foundReportId?.itemName || 'Found Item'}
                                            </Text>
                                        </View>
                                        {foundImg && (
                                            <Image
                                                source={{ uri: foundImg }}
                                                style={tw`w-10 h-10 rounded-lg ml-2.5`}
                                            />
                                        )}
                                    </View>
                                </View>

                                {imageScore > 0 && (
                                    <View style={tw`flex-row items-center mb-3`}>
                                        <Ionicons name="image-outline" size={14} color={COLORS.primary} />
                                        <Text style={[tw`text-xs font-semibold ml-1.5`, { color: COLORS.primary }]}>
                                            Visual Image Similarity (CLIP): {(imageScore * 100).toFixed(0)}%
                                        </Text>
                                    </View>
                                )}

                                <TouchableOpacity
                                    onPress={() => router.push(`/match/${match._id}` as any)}
                                    style={[tw`py-3 rounded-xl items-center`, { backgroundColor: COLORS.primary }]}
                                >
                                    <Text style={tw`text-white font-bold text-sm`}>View Match Details</Text>
                                </TouchableOpacity>
                            </View>
                        );
                    })
                )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
