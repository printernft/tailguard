import Constants from 'expo-constants'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Link } from 'expo-router'
import { Pressable, Text, View } from 'react-native'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { C, F } from '@/features/brand/theme'
import { Body, Label, Surface } from '@/features/brand/ui'
import { CoingeckoAttribution } from '@/features/guard/ui'
import { Screen } from '@/features/guard/screen'
import packageJson from '../../../package.json'

export function SettingsFeatureEntry() {
  const { cluster } = useAppCluster()
  const appName = Constants.expoConfig?.name ?? 'Tailguard'

  return (
    <Screen top={false}>
      <Link asChild href="/settings/cluster">
        <Pressable accessibilityRole="button">
          <Surface>
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
              <Ionicons color={C.lime} name="git-network-outline" size={20} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: C.text, fontFamily: F.display, fontSize: 16 }}>Network</Text>
                <Body style={{ fontSize: 13 }}>{cluster.label}. Wallet and RPC target.</Body>
              </View>
              <Ionicons color={C.faint} name="chevron-forward" size={16} />
            </View>
          </Surface>
        </Pressable>
      </Link>

      <Surface>
        <Label>How Tailguard reads a token</Label>
        <Body>
          Contract controls, pools, holders and prices come from Coingecko API onchain data. Exit quotes come from Jupiter. Your wallet
          connects over Mobile Wallet Adapter, and your guard list stays on this phone.
        </Body>
        <Body style={{ fontSize: 13 }}>Danger, Caution and Clear are Tailguard&apos;s own reading of that data. Not financial advice.</Body>
      </Surface>

      <View style={{ alignItems: 'center', gap: 4, paddingTop: 8 }}>
        <Text style={{ color: C.faint, fontFamily: F.displayMed, fontSize: 12 }}>{`${appName} ${packageJson.version}`}</Text>
        <CoingeckoAttribution />
      </View>
    </Screen>
  )
}
