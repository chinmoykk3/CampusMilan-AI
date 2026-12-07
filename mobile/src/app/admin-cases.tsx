import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import api from '../api/axios';
import { COLORS } from '../theme/tokens';
import tw from 'twrnc';

export default function AdminCasesScreen() {
    const router = useRouter();
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/' as any);
        }
    };

    const fetchReports = async () => {
        try {
            setLoading(true);
            const res = await api.get('/reports?limit=50');
            setReports(res.data.data.reports || []);
        } catch {
            Alert.alert('Error', 'Failed to fetch active cases from server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const updateStatus = async (id: string, status: string) => {
        try {
            setActionLoading(id);
            await api.patch(`/reports/${id}`, { status });
            Alert.alert('Case Updated', `Case status updated to ${status}.`);
            setReports((prev) => prev.map((r) => (r._id === id ? { ...r, status } : r)));
        } catch {
            Alert.alert('Error', 'Could not update case status.');
        } finally {
            setActionLoading(null);
        }
    };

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
                    <Text style={[tw`font-extrabold text-lg`, { color: COLORS.text }]}>Case Management</Text>
                    <Text style={[tw`text-[10px] font-bold uppercase tracking-widest`, { color: COLORS.primary }]}>
                        Admin Controls
                    </Text>
                </View>
                <TouchableOpacity onPress={fetchReports} style={tw`ml-auto p-2`}>
                    <Ionicons name="refresh" size={20} color={COLORS.textMuted} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={tw`flex-1 justify-center items-center`}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 48 }}>
                    {reports.length === 0 && (
                        <View
                            style={[
                                tw`items-center justify-center py-12 rounded-2xl`,
                                { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                            ]}
                        >
                            <Ionicons name="briefcase-outline" size={42} color={COLORS.textMuted} />
                            <Text style={[tw`font-bold mt-3 text-xs uppercase tracking-widest`, { color: COLORS.textMuted }]}>
                                No active cases
                            </Text>
                        </View>
                    )}

                    {reports.map((report) => (
                        <View
                            key={report._id}
                            style={[
                                tw`rounded-2xl p-4 mb-3.5`,
                                { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                            ]}
                        >
                            <View
                                style={[
                                    tw`flex-row justify-between items-start mb-2.5 pb-2.5`,
                                    { borderBottomWidth: 1, borderBottomColor: COLORS.border },
                                ]}
                            >
                                <View style={tw`flex-1 mr-3`}>
                                    <Text style={[tw`font-bold text-base`, { color: COLORS.text }]}>
                                        {report.itemName}
                                    </Text>
                                    <Text style={[tw`font-medium text-xs mt-0.5`, { color: COLORS.textMuted }]} numberOfLines={1}>
                                        {report.userId?.email || 'Unknown user'}
                                    </Text>
                                </View>
                                <View
                                    style={[
                                        tw`px-2.5 py-1 rounded-lg`,
                                        { backgroundColor: report.type === 'lost' ? COLORS.lostBg : COLORS.foundBg },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            tw`text-[10px] font-extrabold uppercase tracking-wider`,
                                            { color: report.type === 'lost' ? COLORS.lost : COLORS.found },
                                        ]}
                                    >
                                        {report.type}
                                    </Text>
                                </View>
                            </View>

                            <Text style={[tw`text-xs mb-3 leading-5`, { color: COLORS.textSecondary }]} numberOfLines={2}>
                                {report.description}
                            </Text>

                            <Text style={[tw`text-[10px] font-bold uppercase tracking-widest mb-2`, { color: COLORS.textMuted }]}>
                                Status: {report.status}
                            </Text>
                            <View style={tw`flex-row gap-2`}>
                                {report.status !== 'resolved' && (
                                    <TouchableOpacity
                                        disabled={actionLoading === report._id}
                                        onPress={() => updateStatus(report._id, 'resolved')}
                                        style={[
                                            tw`flex-1 rounded-xl py-2.5 items-center justify-center flex-row`,
                                            { backgroundColor: COLORS.primary },
                                        ]}
                                    >
                                        {actionLoading === report._id ? (
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        ) : (
                                            <>
                                                <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                                                <Text style={tw`text-white font-bold text-xs ml-1.5`}>Resolve</Text>
                                            </>
                                        )}
                                    </TouchableOpacity>
                                )}
                                {report.status !== 'removed' && (
                                    <TouchableOpacity
                                        disabled={actionLoading === report._id}
                                        onPress={() => updateStatus(report._id, 'removed')}
                                        style={[
                                            tw`flex-1 rounded-xl py-2.5 items-center justify-center flex-row`,
                                            {
                                                backgroundColor: COLORS.dangerBg,
                                                borderWidth: 1,
                                                borderColor: COLORS.dangerBorder,
                                            },
                                        ]}
                                    >
                                        <Ionicons name="close-circle" size={16} color={COLORS.danger} />
                                        <Text style={[tw`font-bold text-xs ml-1.5`, { color: COLORS.danger }]}>
                                            Remove
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>
                    ))}
                </ScrollView>
            )}
        </SafeAreaView>
    );
}
