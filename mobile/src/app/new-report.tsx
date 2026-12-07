import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Platform,
    KeyboardAvoidingView,
    ActivityIndicator,
    Image,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import api from '../api/axios';
import { COLORS } from '../theme/tokens';
import tw from 'twrnc';
import * as ImagePicker from 'expo-image-picker';

export default function NewReportScreen() {
    const { type } = useLocalSearchParams();
    const isFound = type === 'found';
    const router = useRouter();

    const handleBack = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/' as any);
        }
    };

    const [itemName, setItemName] = useState('');
    const [description, setDescription] = useState('');
    const [characteristics, setCharacteristics] = useState('');

    const [categories, setCategories] = useState<any[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedLocation, setSelectedLocation] = useState('');

    const [loadingData, setLoadingData] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [imageUri, setImageUri] = useState<string | null>(null);

    React.useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const [resCat, resLoc] = await Promise.all([
                    api.get('/categories'),
                    api.get('/locations'),
                ]);
                setCategories(resCat.data.data || []);
                setLocations(resLoc.data.data || []);
            } catch (err) {
                console.warn('Failed to prefetch metadata', err);
            } finally {
                setLoadingData(false);
            }
        };
        fetchMetadata();
    }, []);

    const pickFromGallery = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
        });

        if (!result.canceled) setImageUri(result.assets[0].uri);
    };

    const takePhoto = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Permission Needed', 'Camera permission is required to capture a photo.');
            return;
        }
        const result = await ImagePicker.launchCameraAsync({
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
        });

        if (!result.canceled) setImageUri(result.assets[0].uri);
    };

    const handleSubmit = async () => {
        setError(null);
        if (!itemName.trim()) {
            setError('Please enter the item name.');
            return;
        }
        if (description.trim().length < 10) {
            setError('Please enter a description of at least 10 characters.');
            return;
        }
        if (!selectedCategory || !selectedLocation) {
            setError('Please select both a Category and Location.');
            return;
        }

        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('type', isFound ? 'found' : 'lost');
            formData.append('itemName', itemName.trim());
            formData.append('description', description.trim());
            formData.append('categoryId', selectedCategory);
            formData.append('locationId', selectedLocation);
            formData.append('date', new Date().toISOString().split('T')[0]);
            formData.append('time', new Date().toTimeString().split(' ')[0].substring(0, 5));

            const tagInput = characteristics.trim() || itemName.trim();
            if (tagInput) {
                formData.append('identifyingCharacteristics', tagInput);
            }

            if (imageUri) {
                const filename = imageUri.split('/').pop() || 'photo.jpg';
                const match = /\.(\w+)$/.exec(filename);
                const mime = match ? `image/${match[1].toLowerCase()}` : 'image/jpeg';
                formData.append('image', { uri: imageUri, name: filename, type: mime } as any);
            }

            const res = await api.post('/reports', formData);
            const created = res.data?.data?.report;
            const foundCode =
                created?.foundCode ||
                (created?._id ? `FND-${String(created._id).slice(-6).toUpperCase()}` : null);

            Alert.alert(
                'Report Submitted',
                isFound && foundCode
                    ? `Found Item ID: ${foundCode}\n\nEnter this ID on the Lost & Found Room computer to print your QR tag and place the item in an open locker (1–100).`
                    : 'Your report is live and our AI image & text engine is scanning for matches.',
                [{ text: 'OK', onPress: handleBack }]
            );
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || 'Failed to submit report.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={[tw`flex-1`, { backgroundColor: COLORS.bg }]}>
            <View
                style={[
                    tw`flex-row items-center px-4 py-3.5`,
                    {
                        backgroundColor: COLORS.surface,
                        borderBottomWidth: 1,
                        borderBottomColor: COLORS.border,
                    },
                ]}
            >
                <TouchableOpacity
                    onPress={handleBack}
                    style={[
                        tw`p-2 rounded-xl`,
                        { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                    ]}
                >
                    <Ionicons name="close" size={20} color={COLORS.text} />
                </TouchableOpacity>
                <Text style={[tw`font-extrabold text-lg ml-3.5`, { color: COLORS.text }]}>
                    {isFound ? 'Report Found Item' : 'Report Lost Item'}
                </Text>
            </View>

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={tw`flex-1`}
            >
                <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 40 }}>
                    <View
                        style={[
                            tw`mb-5 flex-row items-center p-4 rounded-2xl`,
                            {
                                backgroundColor: isFound ? COLORS.foundBg : COLORS.lostBg,
                                borderWidth: 1,
                                borderColor: isFound ? COLORS.foundBorder : COLORS.lostBorder,
                            },
                        ]}
                    >
                        <Ionicons
                            name={isFound ? 'add-circle' : 'search'}
                            size={22}
                            color={isFound ? COLORS.found : COLORS.lost}
                        />
                        <View style={tw`ml-3 flex-1`}>
                            <Text style={[tw`font-extrabold text-sm`, { color: COLORS.text }]}>
                                {isFound ? 'Found Item Report' : 'Lost Item Report'}
                            </Text>
                            <Text style={[tw`text-xs mt-0.5`, { color: COLORS.textSecondary }]}>
                                {isFound
                                    ? 'Add a photo so the owner can verify and claim it.'
                                    : 'Include clear details & a photo if available.'}
                            </Text>
                        </View>
                    </View>

                    {error && (
                        <View
                            style={[
                                tw`p-3.5 rounded-2xl mb-5 flex-row items-center`,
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

                    <View style={tw`mb-4`}>
                        <Text
                            style={[
                                tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                { color: COLORS.textSecondary },
                            ]}
                        >
                            Item Name *
                        </Text>
                        <View
                            style={[
                                tw`rounded-2xl px-4 py-3`,
                                { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                            ]}
                        >
                            <TextInput
                                style={[tw`text-sm font-semibold`, { color: COLORS.text }]}
                                placeholder="E.g. Transparent Tape Cutter"
                                placeholderTextColor={COLORS.textMuted}
                                value={itemName}
                                onChangeText={setItemName}
                            />
                        </View>
                    </View>

                    <View style={tw`mb-4`}>
                        <View style={tw`flex-row justify-between items-center mb-1.5 px-1`}>
                            <Text style={[tw`text-[11px] font-bold uppercase tracking-wider`, { color: COLORS.textSecondary }]}>
                                Description *
                            </Text>
                            <Text
                                style={[
                                    tw`text-[11px] font-semibold`,
                                    { color: description.trim().length >= 10 ? COLORS.found : COLORS.textMuted },
                                ]}
                            >
                                {description.trim().length}/10+ chars
                            </Text>
                        </View>
                        <View
                            style={[
                                tw`rounded-2xl px-4 py-3 min-h-[105px]`,
                                { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                            ]}
                        >
                            <TextInput
                                style={[tw`text-sm font-medium text-left`, { color: COLORS.text }]}
                                placeholder="Brand, color, condition, or distinguishing marks..."
                                placeholderTextColor={COLORS.textMuted}
                                multiline
                                textAlignVertical="top"
                                value={description}
                                onChangeText={setDescription}
                            />
                        </View>
                    </View>

                    <View style={tw`mb-5`}>
                        <Text
                            style={[
                                tw`text-[11px] font-bold uppercase tracking-wider mb-1.5 ml-1`,
                                { color: COLORS.textSecondary },
                            ]}
                        >
                            Key Tags (Comma-separated)
                        </Text>
                        <View
                            style={[
                                tw`rounded-2xl px-4 py-3`,
                                { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                            ]}
                        >
                            <TextInput
                                style={[tw`text-sm font-semibold`, { color: COLORS.text }]}
                                placeholder="E.g. Transparent, Black Cap, Scratched"
                                placeholderTextColor={COLORS.textMuted}
                                value={characteristics}
                                onChangeText={setCharacteristics}
                            />
                        </View>
                    </View>

                    {!loadingData && (
                        <>
                            <View style={tw`mb-5`}>
                                <Text
                                    style={[
                                        tw`text-[11px] font-bold uppercase tracking-wider mb-2 ml-1`,
                                        { color: COLORS.textSecondary },
                                    ]}
                                >
                                    Category *
                                </Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`py-0.5`}>
                                    {categories.map((cat) => {
                                        const active = selectedCategory === cat._id;
                                        return (
                                            <TouchableOpacity
                                                key={cat._id}
                                                onPress={() => setSelectedCategory(cat._id)}
                                                style={[
                                                    tw`mr-2 px-4 py-2.5 rounded-xl`,
                                                    {
                                                        backgroundColor: active ? COLORS.primary : COLORS.surface,
                                                        borderWidth: 1,
                                                        borderColor: active ? COLORS.primary : COLORS.border,
                                                    },
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        tw`font-bold text-xs`,
                                                        { color: active ? '#FFFFFF' : COLORS.textSecondary },
                                                    ]}
                                                >
                                                    {cat.name}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            </View>

                            <View style={tw`mb-5`}>
                                <Text
                                    style={[
                                        tw`text-[11px] font-bold uppercase tracking-wider mb-2 ml-1`,
                                        { color: COLORS.textSecondary },
                                    ]}
                                >
                                    Campus Location *
                                </Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={tw`py-0.5`}>
                                    {locations.map((loc) => {
                                        const active = selectedLocation === loc._id;
                                        return (
                                            <TouchableOpacity
                                                key={loc._id}
                                                onPress={() => setSelectedLocation(loc._id)}
                                                style={[
                                                    tw`mr-2 px-4 py-2.5 rounded-xl`,
                                                    {
                                                        backgroundColor: active ? COLORS.primary : COLORS.surface,
                                                        borderWidth: 1,
                                                        borderColor: active ? COLORS.primary : COLORS.border,
                                                    },
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        tw`font-bold text-xs`,
                                                        { color: active ? '#FFFFFF' : COLORS.textSecondary },
                                                    ]}
                                                >
                                                    {loc.name}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>
                            </View>
                        </>
                    )}

                    <View style={tw`mb-6`}>
                        <Text
                            style={[
                                tw`text-[11px] font-bold uppercase tracking-wider mb-2 ml-1`,
                                { color: COLORS.textSecondary },
                            ]}
                        >
                            Item Photo (Used for CLIP Image Matching)
                        </Text>

                        {imageUri ? (
                            <View
                                style={[
                                    tw`rounded-2xl p-3`,
                                    { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
                                ]}
                            >
                                <Image
                                    source={{ uri: imageUri }}
                                    style={tw`w-full h-44 rounded-xl mb-3`}
                                    resizeMode="cover"
                                />
                                <View style={tw`flex-row gap-2`}>
                                    <TouchableOpacity
                                        onPress={takePhoto}
                                        style={[
                                            tw`flex-1 py-2.5 rounded-xl items-center flex-row justify-center`,
                                            { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                                        ]}
                                    >
                                        <Ionicons name="camera-outline" size={16} color={COLORS.text} />
                                        <Text style={[tw`font-semibold text-xs ml-1.5`, { color: COLORS.text }]}>
                                            Retake
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={pickFromGallery}
                                        style={[
                                            tw`flex-1 py-2.5 rounded-xl items-center flex-row justify-center`,
                                            { backgroundColor: COLORS.surfaceMuted, borderWidth: 1, borderColor: COLORS.border },
                                        ]}
                                    >
                                        <Ionicons name="images-outline" size={16} color={COLORS.text} />
                                        <Text style={[tw`font-semibold text-xs ml-1.5`, { color: COLORS.text }]}>
                                            Gallery
                                        </Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        onPress={() => setImageUri(null)}
                                        style={[
                                            tw`px-3.5 py-2.5 rounded-xl items-center justify-center`,
                                            { backgroundColor: COLORS.dangerBg, borderWidth: 1, borderColor: COLORS.dangerBorder },
                                        ]}
                                    >
                                        <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                                    </TouchableOpacity>
                                </View>
                            </View>
                        ) : (
                            <View style={tw`flex-row gap-3`}>
                                <TouchableOpacity
                                    onPress={takePhoto}
                                    style={[
                                        tw`flex-1 rounded-2xl items-center justify-center p-5 border-dashed`,
                                        { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderStrong },
                                    ]}
                                >
                                    <Ionicons name="camera-outline" size={26} color={COLORS.primary} style={tw`mb-1.5`} />
                                    <Text style={[tw`font-bold text-xs`, { color: COLORS.text }]}>Take Photo</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    onPress={pickFromGallery}
                                    style={[
                                        tw`flex-1 rounded-2xl items-center justify-center p-5 border-dashed`,
                                        { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.borderStrong },
                                    ]}
                                >
                                    <Ionicons name="images-outline" size={26} color={COLORS.primary} style={tw`mb-1.5`} />
                                    <Text style={[tw`font-bold text-xs`, { color: COLORS.text }]}>From Gallery</Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>

                    <TouchableOpacity
                        onPress={handleSubmit}
                        disabled={loading}
                        style={[
                            tw`w-full py-4 rounded-2xl flex-row justify-center items-center`,
                            { backgroundColor: COLORS.primary, opacity: loading ? 0.6 : 1 },
                        ]}
                    >
                        {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                        ) : (
                            <>
                                <Text style={tw`text-white font-bold text-base mr-2`}>Submit Report</Text>
                                <Ionicons name="checkmark-circle-outline" size={20} color="#FFFFFF" />
                            </>
                        )}
                    </TouchableOpacity>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
