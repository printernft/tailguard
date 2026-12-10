import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'

import { useTheme } from '@/features/shell/data-access/use-theme'

export default function TabsLayout() {
  const { backgroundColor, isDark, mutedColor, navigationHeaderOptions, tintColor } = useTheme()

  return (
    <Tabs
      screenOptions={{
        sceneStyle: { backgroundColor },
        tabBarActiveTintColor: tintColor,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: mutedColor,
        tabBarStyle: { backgroundColor, borderTopColor: isDark ? '#1F2937' : '#E5E7EB' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          ...navigationHeaderOptions,
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'scan-circle' : 'scan-circle-outline'} size={size} />
          ),
          headerTitle: 'Tailguard',
          title: 'Check',
        }}
      />
      <Tabs.Screen
        name="guard"
        options={{
          ...navigationHeaderOptions,
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'shield' : 'shield-outline'} size={size} />
          ),
          headerTitle: 'Tailguard',
          title: 'Guard',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          headerShown: false,
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'settings' : 'settings-outline'} size={size} />
          ),
          title: 'Settings',
        }}
      />
    </Tabs>
  )
}
