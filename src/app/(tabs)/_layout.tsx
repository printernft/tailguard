import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'

import { TabBar } from '@/features/brand/tab-bar'
import { C } from '@/features/brand/theme'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: C.ink } }}
      tabBar={(props) => <TabBar {...props} />}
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
