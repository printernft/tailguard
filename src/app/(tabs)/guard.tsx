import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import type { Address } from '@solana/kit'
import { useMutation } from '@tanstack/react-query'
import * as Notifications from 'expo-notifications'
import { router, useFocusEffect } from 'expo-router'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useCallback, useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'

import { C, F } from '@/features/brand/theme'
import { Body, Btn, Display, Label, Segments, Surface } from '@/features/brand/ui'
import type { Holding } from '@/features/guard/api'
import { runGuardCheck, setupGuardAlerts } from '@/features/guard/monitor'
import { TokenRow } from '@/features/guard/rows'
import { BrandHeader, Screen } from '@/features/guard/screen'
import { $guards, $settings, $verified, addGuard, removeGuard, setSettings, type Guard } from '@/features/guard/store'
import { Change, CoingeckoAttribution, LevelPill, shortAddress } from '@/features/guard/ui'
import { useGuardLimit } from '@/features/guard/use-guard-limit'
import { useHoldings } from '@/features/guard/use-holdings'
import { usd } from '@/features/guard/verdict'
import { useGetPrimarySkrDomain } from '@/features/wallet/data-access/use-get-primary-skr-domain'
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
  const verified = useStore($verified)
  const holdings = useHoldings()
  const { isSeeker, limit } = useGuardLimit()
  const [alertsOn, setAlertsOn] = useState<boolean | null>(null)
  const [connecting, setConnecting] = useState(false)
  const guardList = Object.values(guards).sort((a, b) => b.addedAt - a.addedAt)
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
        alerts.length
          ? alerts.map((a) => a.title).join('\n')
          : `${guardList.length} guarded token${guardList.length === 1 ? '' : 's'} checked. Nothing crossed your limits.`,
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
      Alert.alert('Guard list full', `Guarded ${picks.length}. Free wallets guard up to ${limit} tokens; Seeker Genesis holders have no limit.`)
    }
  }

  const connect = async () => {
    setConnecting(true)
    try {
      await wallet.connect()
    } catch (e) {
      Alert.alert('Wallet not connected', formatError(e))
    } finally {
      setConnecting(false)
    }
  }

  return (
    <Screen>
      <BrandHeader />

      <View style={{ gap: 10, paddingTop: 6 }}>
        <Display style={{ fontSize: 40, lineHeight: 44 }}>Guard what{'\n'}you hold.</Display>
        <Body>Tailguard watches your tokens and buzzes your phone the moment liquidity is pulled or the price caves.</Body>
      </View>

      {wallet.account ? (
        <AccountCard address={wallet.account.address} isSeeker={isSeeker} label={wallet.account.label} onDisconnect={() => void wallet.disconnect()} />
      ) : (
        <Btn icon={<Ionicons color={C.limeInk} name="wallet" size={18} />} loading={connecting} onPress={() => void connect()}>
          Connect wallet
        </Btn>
      )}

      {wallet.account ? <VerifyWallet isVerified={isVerified} verifiedAt={verified?.at ?? null} /> : null}

      {alertsOn === false ? (
        <Pressable onPress={() => void setupGuardAlerts().then(setAlertsOn)}>
          <Surface tint={C.caution}>
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
              <Ionicons color={C.caution} name="notifications-off" size={20} />
              <Body style={{ color: C.text, flex: 1 }}>Alerts are off. Tap to allow notifications.</Body>
            </View>
          </Surface>
        </Pressable>
      ) : null}

      <View style={{ gap: 10 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label>{`Guarding  ${guardList.length}${Number.isFinite(limit) ? ` / ${limit}` : ''}`}</Label>
          {guardList.length ? (
            <Pressable disabled={check.isPending} hitSlop={10} onPress={() => check.mutate()}>
              <Text style={{ color: C.lime, fontFamily: F.display, fontSize: 13.5 }}>{check.isPending ? 'Checking' : 'Check now'}</Text>
            </Pressable>
          ) : null}
        </View>
        {guardList.length === 0 ? (
          <Body>Nothing guarded yet. Guard a token from its check, or guard everything in your wallet below.</Body>
        ) : (
          guardList.map((g) => <GuardRow g={g} key={g.address} />)
        )}
      </View>

      {wallet.account ? (
        <View style={{ gap: 10 }}>
          <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
            <Label>In your wallet</Label>
            {guardable.length && isVerified ? (
              <Pressable hitSlop={10} onPress={guardAll}>
                <Text style={{ color: C.lime, fontFamily: F.display, fontSize: 13.5 }}>Guard all</Text>
              </Pressable>
            ) : null}
          </View>
          {holdings.isLoading ? <Body>Reading your wallet</Body> : null}
          {holdings.error ? <Body style={{ color: C.danger }}>{(holdings.error as Error).message}</Body> : null}
          {holdings.data && holdings.data.holdings.length === 0 ? <Body>No tokens in this wallet yet.</Body> : null}
          {(holdings.data?.holdings ?? []).slice(0, 15).map((h) => (
            <TokenRow
              imageUrl={null}
              key={h.address}
              name={`${usd(h.valueUsd, 2)}  |  pools ${usd(h.liquidityUsd)}`}
              onPress={h.native ? undefined : () => openToken(h.address)}
              right={
                <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
                  <Change value={h.change24h} />
                  {guards[h.address] ? <Ionicons color={C.lime} name="shield-checkmark" size={16} /> : null}
                </View>
              }
              symbol={h.symbol}
            />
          ))}
        </View>
      ) : null}

      <Surface>
        <Label>Alert me when</Label>
        <Body style={{ color: C.text }}>Pool liquidity drops by</Body>
        <Segments format={(v) => `${v}%`} onPick={(v) => setSettings({ liquidityDropPct: v })} options={[20, 30, 50]} value={settings.liquidityDropPct} />
        <Body style={{ color: C.text }}>Price drops by</Body>
        <Segments format={(v) => `${v}%`} onPick={(v) => setSettings({ priceDropPct: v })} options={[15, 25, 40]} value={settings.priceDropPct} />
        <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12, lineHeight: 17 }}>
          Checked every minute while Tailguard is open, and about every 15 minutes in the background.
        </Text>
      </Surface>

      <CoingeckoAttribution />
    </Screen>
  )
}

function AccountCard({
  address,
  label,
  isSeeker,
  onDisconnect,
}: {
  address: Address
  label?: string
  isSeeker: boolean
  onDisconnect: () => void
}) {
  const { data: skr } = useGetPrimarySkrDomain(address)
  return (
    <Surface>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
        <View style={{ alignItems: 'center', backgroundColor: C.limeSoft, borderRadius: 14, height: 44, justifyContent: 'center', width: 44 }}>
          <Ionicons color={C.lime} name="wallet" size={20} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: C.text, fontFamily: F.display, fontSize: 17 }}>
            {skr ?? label ?? 'Mobile wallet'}
          </Text>
          <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 13 }}>{shortAddress(String(address))}</Text>
        </View>
        <Pressable accessibilityLabel="Disconnect wallet" hitSlop={10} onPress={onDisconnect}>
          <Ionicons color={C.muted} name="power" size={19} />
        </Pressable>
      </View>
      {isSeeker ? (
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8 }}>
          <Ionicons color={C.lime} name="phone-portrait" size={15} />
          <Text style={{ color: C.lime, fontFamily: F.displayMed, fontSize: 13 }}>Seeker verified: unlimited guards</Text>
        </View>
      ) : null}
    </Surface>
  )
}

function GuardRow({ g }: { g: Guard }) {
  const liqChange =
    g.baselineLiquidityUsd && g.lastLiquidityUsd !== null
      ? ((g.lastLiquidityUsd - g.baselineLiquidityUsd) / g.baselineLiquidityUsd) * 100
      : null
  return (
    <TokenRow
      footer={
        g.lastAlert ? (
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
            <Ionicons color={C.danger} name="notifications" size={13} />
            <Text style={{ color: C.danger, fontFamily: F.displayMed, fontSize: 12.5 }}>
              {g.lastAlert}
              {g.lastAlertAt ? `  ${new Date(g.lastAlertAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}
            </Text>
          </View>
        ) : null
      }
      imageUrl={g.imageUrl}
      name={`Pools ${usd(g.lastLiquidityUsd)}`}
      onLongPress={() =>
        Alert.alert(`Stop guarding ${g.symbol}?`, undefined, [
          { style: 'cancel', text: 'Keep' },
          { onPress: () => removeGuard(g.address), style: 'destructive', text: 'Stop' },
        ])
      }
      onPress={() => openToken(g.address)}
      right={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {g.level ? <LevelPill level={g.level} /> : null}
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}>
            <Change size={12} value={liqChange} />
            <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11 }}>liq</Text>
          </View>
        </View>
      }
      symbol={g.symbol}
    />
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
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10, paddingHorizontal: 4 }}>
        <Ionicons color={C.lime} name="checkmark-circle" size={18} />
        <Text style={{ color: C.text, flex: 1, fontFamily: F.displayMed, fontSize: 13.5 }}>
          Verified with Sign In With Solana{verifiedAt ? `, ${new Date(verifiedAt).toLocaleDateString()}` : ''}. Guard all is on.
        </Text>
      </View>
    )
  }
  return (
    <Surface tint={C.lime}>
      <Label style={{ color: C.lime }}>Prove it&apos;s yours</Label>
      <Body style={{ color: C.text }}>One signature with Sign In With Solana. No transaction, no fee. Then Tailguard can guard everything this wallet holds.</Body>
      <Btn
        icon={<Ionicons color={C.limeInk} name="finger-print" size={18} />}
        loading={signIn.isPending}
        onPress={() =>
          signIn.mutate('Verify this wallet to turn on Tailguard alerts for the tokens it holds.', {
            onError: (e) => Alert.alert('Sign-in not completed', formatError(e)),
            onSuccess: () => $verified.set({ address: String(account.address), at: Date.now() }),
          })
        }
      >
        Sign in with Solana
      </Btn>
    </Surface>
  )
}
