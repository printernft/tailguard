import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'

import { C, F } from '@/features/brand/theme'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: C.ink },
        tabBarActiveTintColor: C.lime,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: C.faint,
        tabBarLabelStyle: { fontFamily: F.displayMed, fontSize: 11.5, letterSpacing: 0.2 },
        tabBarStyle: { backgroundColor: C.ink, borderTopColor: C.hairline, height: 64, paddingTop: 6 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ color, focused, size }) => <Ionicons color={color as string} name={focused ? 'scan' : 'scan-outline'} size={size - 2} />,
          title: 'Check',
        }}
      />
      <Tabs.Screen
        name="guard"
        options={{
          tabBarIcon: ({ color, focused, size }) => <Ionicons color={color as string} name={focused ? 'shield' : 'shield-outline'} size={size - 2} />,
          title: 'Guard',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ color, focused, size }) => (
            <Ionicons color={color as string} name={focused ? 'settings' : 'settings-outline'} size={size - 2} />
          ),
          title: 'Settings',
        }}
      />
    </Tabs>
  )
}
