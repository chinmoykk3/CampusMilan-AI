import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api, { resolveAssetUrl } from '../../api/axios';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';

export default function MatchResolutionScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();

    const [match, setMatch] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/' as any);
        }
    };

    const fetchMatch = async () => {
        try {
            const res = await api.get('/matching');
            const foundMatch = res.data.data.find((m: any) => m._id === id);
            setMatch(foundMatch);
        } catch (error) {
            console.warn('Failed to fetch match details', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMatch();
    }, [id]);

    const handleAction = async (status: string) => {
        try {
            setActionLoading(true);
            await api.patch(`/matching/${id}`, { status });
            Alert.alert('Success', `Match successfully ${status}`);
            fetchMatch();
        } catch (error) {
            Alert.alert('Error', 'Failed to update match status');
        } finally {
            setActionLoading(false);
        }
    };

    const handleVerifyCollection = async () => {
        if (!match?.pickupCode) return;
        try {
            setActionLoading(true);
            const res = await api.post(`/matching/${id}/verify-collection`, {
                confirmationCode: match.pickupCode,
            });
            Alert.alert('Collection Verified', res.data?.message || 'Shelf released.');
            fetchMatch();
        } catch (err: any) {
            Alert.alert('Error', err.response?.data?.message || 'Failed to verify collection');
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={[tw`flex-1 justify-center items-center`, { backgroundColor: COLORS.bg }]}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </SafeAreaView>
        );
    }

    if (!match) {
        return (
            <SafeAreaView style={[tw`flex-1 justify-center items-center px-6`, { backgroundColor: COLORS.bg }]}>
                <Text style={[tw`font-bold text-center`, { color: COLORS.textMuted }]}>
                    Match not found or no longer active.
                </Text>
                <TouchableOpacity
                    onPress={handleBack}
                    style={[tw`mt-4 px-5 py-2.5 rounded-xl`, { backgroundColor: COLORS.primary }]}
                >
                    <Text style={tw`text-white font-semibold`}>Go Back</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const { lostReportId, foundReportId, scores, reasons, status } = match;
    const lostImg = resolveAssetUrl(lostReportId?.images?.[0]?.url);
    const foundImg = resolveAssetUrl(foundReportId?.images?.[0]?.url);
    const hasImageScore = Boolean(lostImg && foundImg) || (scores?.image ?? 0) > 0;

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
                    <Text style={[tw`font-extrabold text-lg`, { color: COLORS.text }]}>Match Details</Text>
                </View>
                <View style={[tw`px-3 py-1.5 rounded-full`, { backgroundColor: COLORS.primarySoft }]}>
                    <Text style={[tw`font-extrabold text-sm`, { color: COLORS.primary }]}>
                        {((scores?.overall ?? 0) * 100).toFixed(0)}% Match
                    </Text>
                </View>
            </View>

            <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 48 }}>
                {/* Score Breakdown */}
                <Text
                    style={[
                        tw`font-bold uppercase tracking-widest text-[11px] mb-2.5 ml-0.5`,
                        { color: COLORS.textMuted },
                    ]}
                >
                    Multimodal AI Breakdown
                </Text>
                <View style={tw`flex-row flex-wrap gap-2.5 mb-5`}>
                    <View
                        style={[
                            tw`rounded-xl px-3.5 py-3 min-w-[30%] flex-1`,
                            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Text style={[tw`text-[10px] font-bold uppercase`, { color: COLORS.textMuted }]}>Text</Text>
                        <Text style={[tw`text-base font-extrabold mt-0.5`, { color: COLORS.text }]}>
                            {((scores?.text ?? 0) * 100).toFixed(0)}%
                        </Text>
                    </View>
                    <View
                        style={[
                            tw`rounded-xl px-3.5 py-3 min-w-[30%] flex-1`,
                            {
                                backgroundColor: hasImageScore ? COLORS.primarySoft : COLORS.surface,
                                borderWidth: 1,
                                borderColor: hasImageScore ? COLORS.primaryMuted : COLORS.border,
                            },
                        ]}
                    >
                        <Text style={[tw`text-[10px] font-bold uppercase`, { color: COLORS.primary }]}>
                            Image (CLIP)
                        </Text>
                        <Text style={[tw`text-base font-extrabold mt-0.5`, { color: COLORS.primary }]}>
                            {hasImageScore ? `${((scores?.image ?? 0) * 100).toFixed(0)}%` : 'N/A'}
                        </Text>
                    </View>
                    <View
                        style={[
                            tw`rounded-xl px-3.5 py-3 min-w-[30%] flex-1`,
                            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Text style={[tw`text-[10px] font-bold uppercase`, { color: COLORS.textMuted }]}>Category</Text>
                        <Text style={[tw`text-base font-extrabold mt-0.5`, { color: COLORS.text }]}>
                            {((scores?.category ?? 0) * 100).toFixed(0)}%
                        </Text>
                    </View>
                    <View
                        style={[
                            tw`rounded-xl px-3.5 py-3 min-w-[45%] flex-1`,
                            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Text style={[tw`text-[10px] font-bold uppercase`, { color: COLORS.textMuted }]}>Location</Text>
                        <Text style={[tw`text-base font-extrabold mt-0.5`, { color: COLORS.text }]}>
                            {((scores?.location ?? 0) * 100).toFixed(0)}%
                        </Text>
                    </View>
                    <View
                        style={[
                            tw`rounded-xl px-3.5 py-3 min-w-[45%] flex-1`,
                            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Text style={[tw`text-[10px] font-bold uppercase`, { color: COLORS.textMuted }]}>
                            Time Prox
                        </Text>
                        <Text style={[tw`text-base font-extrabold mt-0.5`, { color: COLORS.text }]}>
                            {((scores?.time ?? 0) * 100).toFixed(0)}%
                        </Text>
                    </View>
                </View>

                {Array.isArray(reasons) && reasons.length > 0 && (
                    <View style={tw`mb-5`}>
                        <Text
                            style={[
                                tw`font-bold uppercase tracking-widest text-[11px] mb-2 ml-0.5`,
                                { color: COLORS.textMuted },
                            ]}
                        >
                            Match Signals
                        </Text>
                        <View style={tw`flex-row flex-wrap`}>
                            {reasons.map((reason: string, i: number) => (
                                <View
                                    key={i}
                                    style={[
                                        tw`px-3 py-1.5 rounded-lg mr-2 mb-2`,
                                        { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                                    ]}
                                >
                                    <Text style={[tw`font-medium text-xs`, { color: COLORS.textSecondary }]}>
                                        {reason}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </View>
                )}

                {/* Lost Record */}
                <View
                    style={[
                        tw`p-4 rounded-2xl mb-3.5`,
                        {
                            backgroundColor: COLORS.surface,
                            borderWidth: 1,
                            borderColor: COLORS.border,
                            borderLeftWidth: 4,
                            borderLeftColor: COLORS.lost,
                        },
                    ]}
                >
                    <View style={tw`flex-row items-center mb-2.5`}>
                        <Ionicons name="search" size={14} color={COLORS.lost} />
                        <Text style={[tw`font-bold uppercase text-[10px] tracking-widest ml-1.5`, { color: COLORS.lost }]}>
                            Lost Report
                        </Text>
                    </View>
                    <View style={tw`flex-row items-start`}>
                        {lostImg && (
                            <Image
                                source={{ uri: lostImg }}
                                style={[tw`w-20 h-20 rounded-xl mr-3.5`, { backgroundColor: COLORS.surfaceMuted }]}
                                resizeMode="cover"
                            />
                        )}
                        <View style={tw`flex-1`}>
                            <Text style={[tw`font-extrabold text-base mb-1`, { color: COLORS.text }]}>
                                {lostReportId?.itemName || 'Unknown Item'}
                            </Text>
                            <Text style={[tw`text-xs leading-5`, { color: COLORS.textSecondary }]}>
                                {lostReportId?.description}
                            </Text>
                        </View>
                    </View>
                    {status === 'confirmed' && lostReportId?.userId?.email && (
                        <View
                            style={[
                                tw`mt-3 pt-3 flex-row items-center`,
                                { borderTopWidth: 1, borderTopColor: COLORS.border },
                            ]}
                        >
                            <Ionicons name="mail-outline" size={14} color={COLORS.primary} />
                            <Text style={[tw`text-xs font-bold ml-2`, { color: COLORS.primary }]}>
                                Contact: {lostReportId.userId.email}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Found Record */}
                <View
                    style={[
                        tw`p-4 rounded-2xl mb-6`,
                        {
                            backgroundColor: COLORS.surface,
                            borderWidth: 1,
                            borderColor: COLORS.border,
                            borderLeftWidth: 4,
                            borderLeftColor: COLORS.found,
                        },
                    ]}
                >
                    <View style={tw`flex-row items-center justify-between mb-2.5`}>
                        <View style={tw`flex-row items-center`}>
                            <Ionicons name="checkmark-circle" size={14} color={COLORS.found} />
                            <Text style={[tw`font-bold uppercase text-[10px] tracking-widest ml-1.5`, { color: COLORS.found }]}>
                                Found Report
                            </Text>
                        </View>
                        {foundReportId?.lockerNumber && (
                            <View
                                style={[
                                    tw`px-2.5 py-0.5 rounded-full`,
                                    { backgroundColor: COLORS.foundBg, borderWidth: 1, borderColor: COLORS.foundBorder },
                                ]}
                            >
                                <Text style={[tw`text-[10px] font-extrabold`, { color: COLORS.found }]}>
                                    Shelf / Locker #{foundReportId.lockerNumber}
                                </Text>
                            </View>
                        )}
                    </View>
                    <View style={tw`flex-row items-start`}>
                        {foundImg && (
                            <Image
                                source={{ uri: foundImg }}
                                style={[tw`w-20 h-20 rounded-xl mr-3.5`, { backgroundColor: COLORS.surfaceMuted }]}
                                resizeMode="cover"
                            />
                        )}
                        <View style={tw`flex-1`}>
                            <Text style={[tw`font-extrabold text-base mb-1`, { color: COLORS.text }]}>
                                {foundReportId?.itemName || 'Unknown Item'}
                            </Text>
                            <Text style={[tw`text-xs leading-5`, { color: COLORS.textSecondary }]}>
                                {foundReportId?.description}
                            </Text>
                        </View>
                    </View>
                    {status === 'confirmed' && foundReportId?.userId?.email && (
                        <View
                            style={[
                                tw`mt-3 pt-3 flex-row items-center`,
                                { borderTopWidth: 1, borderTopColor: COLORS.border },
                            ]}
                        >
                            <Ionicons name="mail-outline" size={14} color={COLORS.primary} />
                            <Text style={[tw`text-xs font-bold ml-2`, { color: COLORS.primary }]}>
                                Contact: {foundReportId.userId.email}
                            </Text>
                        </View>
                    )}
                    {status === 'confirmed' && match.pickupCode && foundReportId?.status === 'active' && (
                        <View
                            style={[
                                tw`mt-3 pt-3`,
                                { borderTopWidth: 1, borderTopColor: COLORS.border },
                            ]}
                        >
                            <View style={tw`flex-row items-center justify-between mb-2.5`}>
                                <Text style={[tw`text-xs font-bold`, { color: COLORS.textSecondary }]}>
                                    Pickup Confirmation Code
                                </Text>
                                <Text style={[tw`font-extrabold text-sm tracking-widest`, { color: COLORS.found }]}>
                                    {match.pickupCode}
                                </Text>
                            </View>
                            <TouchableOpacity
                                disabled={actionLoading}
                                onPress={handleVerifyCollection}
                                style={[
                                    tw`rounded-xl py-3 items-center justify-center flex-row`,
                                    { backgroundColor: COLORS.found },
                                ]}
                            >
                                <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
                                <Text style={tw`text-white font-bold text-xs ml-1.5`}>
                                    Confirm Collected & Free Shelf
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {status === 'potential' || status === 'reviewed' ? (
                    <View style={tw`flex-row gap-3`}>
                        <TouchableOpacity
                            disabled={actionLoading}
                            onPress={() => handleAction('confirmed')}
                            style={[
                                tw`flex-1 rounded-2xl py-4 items-center justify-center flex-row`,
                                { backgroundColor: COLORS.primary },
                            ]}
                        >
                            {actionLoading ? (
                                <ActivityIndicator color="#FFFFFF" />
                            ) : (
                                <>
                                    <Ionicons name="checkmark" size={20} color="#FFFFFF" />
                                    <Text style={tw`text-white font-bold ml-2`}>Claim Match</Text>
                                </>
                            )}
                        </TouchableOpacity>

                        <TouchableOpacity
                            disabled={actionLoading}
                            onPress={() => handleAction('rejected')}
                            style={[
                                tw`rounded-2xl px-6 py-4 items-center justify-center flex-row`,
                                {
                                    backgroundColor: COLORS.dangerBg,
                                    borderWidth: 1,
                                    borderColor: COLORS.dangerBorder,
                                },
                            ]}
                        >
                            <Ionicons name="close" size={20} color={COLORS.danger} />
                            <Text style={[tw`font-bold ml-1.5`, { color: COLORS.danger }]}>Reject</Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <View
                        style={[
                            tw`items-center p-4 rounded-2xl`,
                            {
                                backgroundColor: status === 'confirmed' ? COLORS.foundBg : COLORS.dangerBg,
                                borderWidth: 1,
                                borderColor: status === 'confirmed' ? COLORS.foundBorder : COLORS.dangerBorder,
                            },
                        ]}
                    >
                        <Text
                            style={[
                                tw`text-sm font-extrabold uppercase tracking-widest`,
                                { color: status === 'confirmed' ? COLORS.found : COLORS.danger },
                            ]}
                        >
                            Status: {status}
                        </Text>
                        {status === 'confirmed' && (
                            <Text style={[tw`text-xs text-center mt-2 leading-5`, { color: COLORS.textSecondary }]}>
                                Match confirmed! Both parties also receive an official handoff email with contact details.
                            </Text>
                        )}
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
