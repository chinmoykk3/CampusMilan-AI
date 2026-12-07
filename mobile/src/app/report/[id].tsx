import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api, { resolveAssetUrl } from '../../api/axios';
import { COLORS } from '../../theme/tokens';
import tw from 'twrnc';

export default function ReportDetailsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [report, setReport] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/' as any);
        }
    };

    useEffect(() => {
        if (!id) return;
        const fetchReport = async () => {
            try {
                const res = await api.get(`/reports/${id}`);
                setReport(res.data.data.report);
            } catch (error: any) {
                console.warn(`Failed on ID: ${id}`, error.response?.data || error.message);
            } finally {
                setLoading(false);
            }
        };
        fetchReport();
    }, [id]);

    if (loading) {
        return (
            <SafeAreaView style={[tw`flex-1 justify-center items-center`, { backgroundColor: COLORS.bg }]}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </SafeAreaView>
        );
    }

    if (!report) {
        return (
            <SafeAreaView style={[tw`flex-1 justify-center items-center px-6`, { backgroundColor: COLORS.bg }]}>
                <Text style={[tw`font-bold text-base`, { color: COLORS.textMuted }]}>Report not found</Text>
                <TouchableOpacity
                    onPress={handleBack}
                    style={[tw`mt-4 px-5 py-2.5 rounded-xl`, { backgroundColor: COLORS.primary }]}
                >
                    <Text style={tw`text-white font-semibold`}>Go Back</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    const { type, itemName, description, status, images, locationId, categoryId, identifyingCharacteristics, date, time, foundCode, lockerNumber } = report;
    const isFound = type === 'found';
    const effectiveFoundCode = foundCode || (report._id ? `FND-${String(report._id).slice(-6).toUpperCase()}` : null);
    const imageUrl = resolveAssetUrl(images?.[0]?.url);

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
                <Text style={[tw`font-extrabold text-lg capitalize`, { color: COLORS.text }]}>
                    {type} Report
                </Text>
            </View>

            <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 48 }}>
                {imageUrl ? (
                    <Image
                        source={{ uri: imageUrl }}
                        style={[tw`w-full h-64 rounded-2xl mb-4`, { backgroundColor: COLORS.surfaceMuted }]}
                        resizeMode="cover"
                    />
                ) : (
                    <View
                        style={[
                            tw`w-full h-52 rounded-2xl mb-4 justify-center items-center`,
                            { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <Ionicons name="image-outline" size={52} color={COLORS.textMuted} />
                        <Text style={[tw`mt-2 text-xs font-semibold`, { color: COLORS.textMuted }]}>
                            No Photo Attached
                        </Text>
                    </View>
                )}

                <View
                    style={[
                        tw`p-5 rounded-2xl`,
                        { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                    ]}
                >
                    <View style={tw`flex-row justify-between items-center mb-3`}>
                        <View style={tw`flex-row items-center`}>
                            <Ionicons
                                name={isFound ? 'add-circle' : 'search'}
                                size={17}
                                color={isFound ? COLORS.found : COLORS.lost}
                            />
                            <Text
                                style={[
                                    tw`ml-1.5 font-bold text-xs uppercase tracking-wider`,
                                    { color: isFound ? COLORS.found : COLORS.lost },
                                ]}
                            >
                                {type} Item{categoryId?.name ? ` • ${categoryId.name}` : ''}
                            </Text>
                        </View>
                        <View
                            style={[
                                tw`px-3 py-1 rounded-full`,
                                { backgroundColor: status === 'resolved' ? COLORS.foundBg : COLORS.primarySoft },
                            ]}
                        >
                            <Text
                                style={[
                                    tw`text-[11px] font-bold uppercase`,
                                    { color: status === 'resolved' ? COLORS.found : COLORS.primary },
                                ]}
                            >
                                {status}
                            </Text>
                        </View>
                    </View>

                    <Text style={[tw`font-extrabold text-2xl mb-4`, { color: COLORS.text }]}>{itemName}</Text>

                    {isFound && (
                        <View
                            style={[
                                tw`rounded-xl p-3.5 mb-4 flex-row items-center justify-between`,
                                {
                                    backgroundColor: COLORS.foundBg,
                                    borderWidth: 1,
                                    borderColor: COLORS.foundBorder,
                                },
                            ]}
                        >
                            <View>
                                <Text style={[tw`text-[10px] font-bold uppercase tracking-wider`, { color: COLORS.found }]}>
                                    Found Item ID
                                </Text>
                                <Text style={[tw`font-extrabold text-base mt-0.5`, { color: COLORS.text }]}>
                                    {effectiveFoundCode}
                                </Text>
                            </View>
                            <View style={tw`items-end`}>
                                <Text style={[tw`text-[10px] font-bold uppercase tracking-wider`, { color: COLORS.found }]}>
                                    Room Shelf
                                </Text>
                                <Text style={[tw`font-extrabold text-sm mt-0.5`, { color: COLORS.text }]}>
                                    {lockerNumber ? `Locker #${lockerNumber}` : 'At Kiosk Drop-off'}
                                </Text>
                            </View>
                        </View>
                    )}

                    <View
                        style={[
                            tw`flex-row rounded-xl p-3.5 mb-5`,
                            { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                        ]}
                    >
                        <View style={tw`flex-1 pr-2`}>
                            <Text style={[tw`text-[10px] font-bold uppercase tracking-wider`, { color: COLORS.textMuted }]}>
                                Location
                            </Text>
                            <Text style={[tw`text-xs font-bold mt-1`, { color: COLORS.text }]} numberOfLines={2}>
                                {locationId?.name || 'Unknown'}
                            </Text>
                        </View>
                        <View style={[tw`w-[1px] mx-3`, { backgroundColor: COLORS.border }]} />
                        <View style={tw`flex-1`}>
                            <Text style={[tw`text-[10px] font-bold uppercase tracking-wider`, { color: COLORS.textMuted }]}>
                                Date{time ? ' & Time' : ''}
                            </Text>
                            <Text style={[tw`text-xs font-bold mt-1`, { color: COLORS.text }]}>
                                {date ? new Date(date).toLocaleDateString() : 'Unknown'}
                                {time ? ` • ${time}` : ''}
                            </Text>
                        </View>
                    </View>

                    <Text
                        style={[
                            tw`text-[11px] font-bold uppercase tracking-wider mb-1.5`,
                            { color: COLORS.textMuted },
                        ]}
                    >
                        Description
                    </Text>
                    <Text style={[tw`leading-6 text-sm mb-5`, { color: COLORS.textSecondary }]}>{description}</Text>

                    {Array.isArray(identifyingCharacteristics) && identifyingCharacteristics.length > 0 && (
                        <>
                            <Text
                                style={[
                                    tw`text-[11px] font-bold uppercase tracking-wider mb-2`,
                                    { color: COLORS.textMuted },
                                ]}
                            >
                                Identifying Tags
                            </Text>
                            <View style={tw`flex-row flex-wrap`}>
                                {identifyingCharacteristics.map((tag: string, i: number) => (
                                    <View
                                        key={i}
                                        style={[
                                            tw`px-3 py-1.5 rounded-lg mr-2 mb-2`,
                                            { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                                        ]}
                                    >
                                        <Text style={[tw`text-xs font-semibold`, { color: COLORS.text }]}>{tag}</Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
}
