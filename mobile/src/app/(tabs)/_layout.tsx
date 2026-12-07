import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View, Text } from 'react-native';
import { COLORS } from '../../theme/tokens';

function TabItemIcon({
    focused,
    activeName,
    inactiveName,
    label,
    color,
}: {
    focused: boolean;
    activeName: keyof typeof Ionicons.glyphMap;
    inactiveName: keyof typeof Ionicons.glyphMap;
    label: string;
    color: string;
}) {
    return (
        <View
            style={{
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: 18,
                paddingVertical: 6,
                borderRadius: 14,
                backgroundColor: focused ? COLORS.primarySoft : 'transparent',
                minWidth: 88,
            }}
        >
            <Ionicons
                name={focused ? activeName : inactiveName}
                size={20}
                color={color}
            />
            <Text
                style={{
                    fontSize: 11,
                    fontWeight: focused ? '700' : '600',
                    color,
                    marginTop: 2,
                }}
                numberOfLines={1}
            >
                {label}
            </Text>
        </View>
    );
}

export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarShowLabel: false,
                tabBarStyle: {
                    backgroundColor: COLORS.surface,
                    borderTopWidth: 1,
                    borderTopColor: COLORS.border,
                    elevation: 0,
                    height: Platform.OS === 'ios' ? 84 : 68,
                    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
                    paddingTop: 8,
                },
                tabBarActiveTintColor: COLORS.primary,
                tabBarInactiveTintColor: COLORS.textMuted,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color, focused }) => (
                        <TabItemIcon
                            focused={focused}
                            activeName="home"
                            inactiveName="home-outline"
                            label="Home"
                            color={typeof color === 'string' ? color : COLORS.textMuted}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="reports"
                options={{
                    title: 'Reports & AI',
                    tabBarIcon: ({ color, focused }) => (
                        <TabItemIcon
                            focused={focused}
                            activeName="sparkles"
                            inactiveName="sparkles-outline"
                            label="Reports & AI"
                            color={typeof color === 'string' ? color : COLORS.textMuted}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="profile"
                options={{
                    title: 'Profile',
                    tabBarIcon: ({ color, focused }) => (
                        <TabItemIcon
                            focused={focused}
                            activeName="person"
                            inactiveName="person-outline"
                            label="Profile"
                            color={typeof color === 'string' ? color : COLORS.textMuted}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}
