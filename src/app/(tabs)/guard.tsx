import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import { useMutation } from '@tanstack/react-query'
import * as Notifications from 'expo-notifications'
import { router, useFocusEffect } from 'expo-router'
import { Button } from 'heroui-native/button'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useCallback, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'

import type { Holding } from '@/features/guard/api'
import { runGuardCheck, setupGuardAlerts } from '@/features/guard/monitor'
import { $guards, $settings, $verified, addGuard, removeGuard, setSettings, type Guard } from '@/features/guard/store'
import { Change, CoingeckoAttribution, LevelPill, SectionTitle, TokenAvatar } from '@/features/guard/ui'
import { useGuardLimit } from '@/features/guard/use-guard-limit'
import { useHoldings } from '@/features/guard/use-holdings'
import { usd } from '@/features/guard/verdict'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'
import { useWalletSignIn } from '@/features/wallet/data-access/use-wallet-sign-in'
import { formatError } from '@/features/wallet/util/format-error'

const STABLES = new Set([
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
  'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB',
  '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo',
])

const openToken = (address: string) => router.push({ params: { address }, pathname: '/token/[address]' })

export default function GuardScreen() {
  const wallet = useMobileWallet()
  const guards = useStore($guards)
  const settings = useStore($settings)
  const holdings = useHoldings()
  const { isSeeker, limit } = useGuardLimit()
  const [alertsOn, setAlertsOn] = useState<boolean | null>(null)
  const guardList = Object.values(guards).sort((a, b) => b.addedAt - a.addedAt)
  const verified = useStore($verified)
  const isVerified = Boolean(wallet.account && verified?.address === String(wallet.account.address))

  useFocusEffect(
    useCallback(() => {
      void Notifications.getPermissionsAsync().then((p) => setAlertsOn(p.granted))
    }, []),
  )

  const check = useMutation({
    mutationFn: runGuardCheck,
    onError: (e) => Alert.alert('Check failed', (e as Error).message),
    onSuccess: (alerts) =>
      Alert.alert(
        alerts.length ? `${alerts.length} alert${alerts.length > 1 ? 's' : ''}` : 'All quiet',
        alerts.length ? alerts.map((a) => a.title).join('\n') : `${guardList.length} guarded token${guardList.length === 1 ? '' : 's'} checked. Nothing crossed your limits.`,
      ),
  })

  const guardable = (holdings.data?.holdings ?? []).filter(
    (h) => !h.native && !STABLES.has(h.address) && (h.valueUsd ?? 0) >= 1 && !guards[h.address],
  )

  const guardHolding = (h: Holding) =>
    addGuard({
      address: h.address,
      baselineLiquidityUsd: h.liquidityUsd,
      baselinePriceUsd: h.priceUsd,
      imageUrl: null,
      level: null,
      name: h.name,
      symbol: h.symbol,
    })

  const guardAll = () => {
    const room = limit - guardList.length
    const picks = guardable.slice(0, Math.max(0, room))
    picks.forEach(guardHolding)
    if (guardable.length > picks.length) {
      Alert.alert('Guard list full', `Guarded ${picks.length}. Free wallets can guard up to ${limit} tokens; Seeker Genesis holders have no limit.`)
    }
  }

  return (
    <ShellUiPage>
      <View className="gap-1 pt-2">
        <Text className="text-3xl font-bold text-neutral-900 dark:text-white">Guard what you hold</Text>
        <Text className="text-base text-neutral-600 dark:text-neutral-400">
          Tailguard watches your tokens and buzzes your phone when liquidity gets pulled or the price caves.
        </Text>
      </View>

      {wallet.account ? (
        <WalletFeatureAccount account={wallet.account} disconnect={wallet.disconnect} />
      ) : (
        <WalletUiConnectButton connect={wallet.connect} size="lg">
          Connect wallet
        </WalletUiConnectButton>
      )}

      {wallet.account ? <VerifyWallet isVerified={isVerified} verifiedAt={verified?.at ?? null} /> : null}

      {isSeeker ? (
        <View className="flex-row items-center gap-2 rounded-2xl bg-emerald-500/10 p-3">
          <Ionicons color="#10B981" name="phone-portrait-outline" size={18} />
          <Text className="flex-1 text-sm text-emerald-600 dark:text-emerald-400">
            Seeker Genesis holder: unlimited guarded tokens.
          </Text>
        </View>
      ) : null}

      {alertsOn === false ? (
        <Pressable
          className="flex-row items-center gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4"
          onPress={() => void setupGuardAlerts().then(setAlertsOn)}
        >
          <Ionicons color="#F59E0B" name="notifications-off-outline" size={22} />
          <Text className="flex-1 text-neutral-800 dark:text-neutral-200">Alerts are off. Tap to allow notifications.</Text>
        </Pressable>
      ) : null}

      <View className="gap-2">
        <View className="flex-row items-center justify-between">
          <SectionTitle>{`Guarding (${guardList.length}${Number.isFinite(limit) ? `/${limit}` : ''})`}</SectionTitle>
          {guardList.length ? (
            <Pressable disabled={check.isPending} onPress={() => check.mutate()}>
              <Text className="font-semibold text-[#208AEF]">{check.isPending ? 'Checking...' : 'Check now'}</Text>
            </Pressable>
          ) : null}
        </View>
        {guardList.length === 0 ? (
          <Text className="text-neutral-500">Nothing guarded yet. Guard a token from its check page or from your wallet below.</Text>
        ) : (
          guardList.map((g) => <GuardRow g={g} key={g.address} />)
        )}
      </View>

      {wallet.account ? (
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <SectionTitle>In your wallet</SectionTitle>
            {guardable.length && isVerified ? (
              <Pressable onPress={guardAll}>
                <Text className="font-semibold text-[#208AEF]">Guard all</Text>
              </Pressable>
            ) : null}
          </View>
          {holdings.isLoading ? <Text className="text-neutral-500">Reading your wallet...</Text> : null}
          {holdings.error ? <Text className="text-red-500">{(holdings.error as Error).message}</Text> : null}
          {holdings.data && holdings.data.holdings.length === 0 ? (
            <Text className="text-neutral-500">No tokens found in this wallet.</Text>
          ) : null}
          {(holdings.data?.holdings ?? []).slice(0, 15).map((h) => (
            <Pressable
              className="flex-row items-center gap-3 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-900"
              key={h.address}
              onPress={() => (h.native ? undefined : openToken(h.address))}
            >
              <TokenAvatar size={36} symbol={h.symbol} uri={null} />
              <View className="flex-1">
                <Text className="font-semibold text-neutral-900 dark:text-white">{h.symbol}</Text>
                <Text className="text-xs text-neutral-500">
                  {usd(h.valueUsd, 2)} · pools {usd(h.liquidityUsd)}
                </Text>
              </View>
              <Change value={h.change24h} />
              {guards[h.address] ? <Ionicons color="#22C55E" name="shield-checkmark" size={18} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      <View className="gap-3 rounded-3xl bg-neutral-100 p-4 dark:bg-neutral-900">
        <SectionTitle>Alert me when</SectionTitle>
        <ChoiceRow
          label="Pool liquidity drops by"
          onPick={(v) => setSettings({ liquidityDropPct: v })}
          options={[20, 30, 50]}
          value={settings.liquidityDropPct}
        />
        <ChoiceRow
          label="Price drops by"
          onPick={(v) => setSettings({ priceDropPct: v })}
          options={[15, 25, 40]}
          value={settings.priceDropPct}
        />
        <Text className="text-xs text-neutral-500">
          Checked every minute while Tailguard is open and about every 15 minutes in the background.
        </Text>
      </View>

      <CoingeckoAttribution />
    </ShellUiPage>
  )
}

function GuardRow({ g }: { g: Guard }) {
  const liqChange =
    g.baselineLiquidityUsd && g.lastLiquidityUsd !== null
      ? ((g.lastLiquidityUsd - g.baselineLiquidityUsd) / g.baselineLiquidityUsd) * 100
      : null
  return (
    <Pressable
      className="gap-2 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-900"
      onLongPress={() =>
        Alert.alert(`Stop guarding ${g.symbol}?`, undefined, [
          { style: 'cancel', text: 'Keep' },
          { onPress: () => removeGuard(g.address), style: 'destructive', text: 'Stop' },
        ])
      }
      onPress={() => openToken(g.address)}
    >
      <View className="flex-row items-center gap-3">
        <TokenAvatar size={36} symbol={g.symbol} uri={g.imageUrl} />
        <View className="flex-1">
          <Text className="font-semibold text-neutral-900 dark:text-white">{g.symbol}</Text>
          <Text className="text-xs text-neutral-500">Pools {usd(g.lastLiquidityUsd)}</Text>
        </View>
        {g.level ? <LevelPill level={g.level} /> : null}
        <View className="items-end">
          <Change value={liqChange} />
          <Text className="text-xs text-neutral-500">liquidity</Text>
        </View>
      </View>
      {g.lastAlert ? (
        <Text className="text-xs text-red-500">
          Last alert: {g.lastAlert}
          {g.lastAlertAt ? ` (${new Date(g.lastAlertAt).toLocaleTimeString()})` : ''}
        </Text>
      ) : null}
    </Pressable>
  )
}

function ChoiceRow({
  label,
  options,
  value,
  onPick,
}: {
  label: string
  options: number[]
  value: number
  onPick: (v: number) => void
}) {
  return (
    <View className="gap-2">
      <Text className="text-neutral-800 dark:text-neutral-200">{label}</Text>
      <View className="flex-row gap-2">
        {options.map((o) => (
          <Pressable
            className="flex-1 items-center rounded-xl py-2"
            key={o}
            onPress={() => onPick(o)}
            style={{ backgroundColor: value === o ? '#208AEF' : 'transparent', borderColor: '#208AEF', borderWidth: 1 }}
          >
            <Text className="font-semibold" style={{ color: value === o ? 'white' : '#208AEF' }}>
              {o}%
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}

// Sign In With Solana: one signature proves the wallet is yours before Tailguard guards what it holds.
function VerifyWallet({ isVerified, verifiedAt }: { isVerified: boolean; verifiedAt: number | null }) {
  const wallet = useMobileWallet()
  const account = wallet.account
  const signIn = useWalletSignIn({
    account: account as NonNullable<typeof account>,
    cluster: wallet.chain as Parameters<typeof useWalletSignIn>[0]['cluster'],
    signIn: wallet.signIn,
  })

  if (!account) return null
  if (isVerified) {
    return (
      <View className="flex-row items-center gap-2 rounded-2xl bg-emerald-500/10 p-3">
        <Ionicons color="#10B981" name="checkmark-circle" size={18} />
        <Text className="flex-1 text-sm text-emerald-600 dark:text-emerald-400">
          Wallet verified with Sign In With Solana{verifiedAt ? ` on ${new Date(verifiedAt).toLocaleString()}` : ''}. Guard all is on.
        </Text>
      </View>
    )
  }
  return (
    <View className="gap-3 rounded-3xl border border-[#208AEF]/40 bg-[#208AEF]/10 p-4">
      <Text className="text-lg font-bold text-neutral-900 dark:text-white">Prove it's your wallet</Text>
      <Text className="text-neutral-700 dark:text-neutral-300">
        Sign once with Sign In With Solana. No transaction, no fee. Then Tailguard can guard everything this wallet holds.
      </Text>
      <Button
        isDisabled={signIn.isPending}
        onPress={() =>
          signIn.mutate('Verify this wallet to turn on Tailguard alerts for the tokens it holds.', {
            onError: (e) => Alert.alert('Sign-in not completed', formatError(e)),
            onSuccess: () => $verified.set({ address: String(account.address), at: Date.now() }),
          })
        }
      >
        {signIn.isPending ? 'Waiting for your wallet...' : 'Sign in with Solana'}
      </Button>
    </View>
  )
}
