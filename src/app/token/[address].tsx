import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useEffect, useState } from 'react'
import { Alert, Animated, Easing, Linking, Pressable, Text, View } from 'react-native'

import { TailguardMark } from '@/features/brand/mark'
import { C, F } from '@/features/brand/theme'
import { Body, Btn, Label, Segments, Surface } from '@/features/brand/ui'
import { getTokenReport, type TokenReport } from '@/features/guard/api'
import { quoteExit, rawAmountForUsd, type ExitQuote } from '@/features/guard/jupiter'
import { Screen } from '@/features/guard/screen'
import { $guards, addGuard, addRecent, removeGuard } from '@/features/guard/store'
import { Change, CoingeckoAttribution, LEVEL_COLOR, LevelPill, Stat, TokenAvatar } from '@/features/guard/ui'
import { useExitToUsdc } from '@/features/guard/use-exit'
import { useGuardLimit } from '@/features/guard/use-guard-limit'
import { useHoldings } from '@/features/guard/use-holdings'
import { priceUsd, usd } from '@/features/guard/verdict'

export default function TokenScreen() {
  const { address, exit } = useLocalSearchParams<{ address: string; exit?: string }>()
  const report = useQuery({
    queryFn: () => getTokenReport(address),
    queryKey: ['report', address],
    refetchInterval: 60_000,
    staleTime: 20_000,
  })

  useEffect(() => {
    const r = report.data
    if (!r) return
    addRecent({ address: r.address, imageUrl: r.imageUrl, level: r.verdict.level, name: r.name, symbol: r.symbol })
    void Haptics.notificationAsync(
      r.verdict.level === 'danger'
        ? Haptics.NotificationFeedbackType.Error
        : r.verdict.level === 'caution'
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined)
  }, [report.data])

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
        <Pressable accessibilityLabel="Back" hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Ionicons color={C.text} name="chevron-back" size={26} />
        </Pressable>
        <Text style={{ color: C.muted, flex: 1, fontFamily: F.displayMed, fontSize: 15 }}>Token check</Text>
        <TailguardMark size={22} />
      </View>
      {report.isLoading ? <Loading /> : null}
      {report.error ? (
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 40 }}>
          <Ionicons color={C.danger} name="alert-circle-outline" size={40} />
          <Body style={{ textAlign: 'center' }}>{(report.error as Error).message}</Body>
          <Btn kind="ghost" onPress={() => void report.refetch()}>
            Try again
          </Btn>
        </View>
      ) : null}
      {report.data ? <Report fromAlert={exit === '1'} r={report.data} /> : null}
    </Screen>
  )
}

function Loading() {
  const [pulse] = useState(() => new Animated.Value(0))
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { duration: 700, easing: Easing.inOut(Easing.quad), toValue: 1, useNativeDriver: true }),
        Animated.timing(pulse, { duration: 700, easing: Easing.inOut(Easing.quad), toValue: 0, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])
  return (
    <View style={{ alignItems: 'center', gap: 18, paddingVertical: 80 }}>
      <Animated.View
        style={{ opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }), transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.04] }) }] }}
      >
        <TailguardMark size={64} />
      </Animated.View>
      <Body>Reading the contract, pools and holders</Body>
    </View>
  )
}

function Report({ r, fromAlert }: { r: TokenReport; fromAlert: boolean }) {
  const v = r.verdict
  const color = LEVEL_COLOR[v.level]
  const holdings = useHoldings()
  const held = holdings.data?.holdings.find((h) => h.address === r.address && h.balance > 0)

  return (
    <View style={{ gap: 18 }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 14 }}>
        <TokenAvatar size={54} symbol={r.symbol} uri={r.imageUrl} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: C.text, fontFamily: F.display, fontSize: 26, letterSpacing: -0.6 }}>
            {r.symbol}
          </Text>
          <Text numberOfLines={1} style={{ color: C.faint, fontFamily: F.body, fontSize: 13 }}>
            {r.name}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 3 }}>
          <Text style={{ color: C.text, fontFamily: F.display, fontSize: 18 }}>{priceUsd(r.priceUsd)}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>1h</Text>
            <Change value={v.priceChange.h1} size={12} />
            <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>24h</Text>
            <Change value={v.priceChange.h24} size={12} />
          </View>
        </View>
      </View>

      {fromAlert || held ? <ExitCard fromAlert={fromAlert} held={held ?? null} r={r} /> : null}

      <Surface tint={color}>
        <LevelPill level={v.level} size="lg" />
        <Text style={{ color: C.text, fontFamily: F.display, fontSize: 28, letterSpacing: -0.7, lineHeight: 32 }}>{v.headline}</Text>
        <View style={{ gap: 14, paddingTop: 4 }}>
          {v.findings.map((f) => (
            <View key={f.title} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ backgroundColor: LEVEL_COLOR[f.level], borderRadius: 2, height: 30, marginTop: 2, width: 4 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: C.text, fontFamily: F.display, fontSize: 15.5 }}>{f.title}</Text>
                <Body style={{ fontSize: 14 }}>{f.detail}</Body>
              </View>
            </View>
          ))}
        </View>
        <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5, lineHeight: 16, paddingTop: 4 }}>
          Tailguard&apos;s read of Coingecko API onchain data. The labels are Tailguard&apos;s, not Coingecko&apos;s. Not financial advice.
        </Text>
      </Surface>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Stat hint="All pools" label="Liquidity" value={usd(v.liquidityUsd)} />
        <Stat color={C.lime} hint="Before the price moves 2% (est.)" label="Sellable now" value={usd(v.exitUsdAt2Pct)} />
        <Stat
          hint={v.top10Pct !== null ? `Top 10 hold ${v.top10Pct.toFixed(0)}%` : undefined}
          label="Holders"
          value={v.holderCount !== null ? v.holderCount.toLocaleString('en-US') : 'n/a'}
        />
        <Stat hint="Coingecko trust score" label="GT Score" value={v.gtScore !== null ? `${v.gtScore.toFixed(0)}/100` : 'n/a'} />
        <Stat label="Market cap" value={usd(r.marketCapUsd)} />
        <Stat
          label="Oldest pool"
          value={
            v.poolAgeHours === null
              ? 'n/a'
              : v.poolAgeHours < 48
                ? `${Math.max(1, Math.round(v.poolAgeHours))}h`
                : `${Math.round(v.poolAgeHours / 24)}d`
          }
        />
      </View>

      <ExitCheck r={r} />
      <GuardButton r={r} />
      <CoingeckoAttribution />
    </View>
  )
}

const SIZES = [100, 500, 2000]

// A real quote beats the estimate: ask Jupiter what selling a given size returns right now.
function ExitCheck({ r }: { r: TokenReport }) {
  const [size, setSize] = useState<number | null>(null)
  const raw = size && r.priceUsd ? rawAmountForUsd(size, r.priceUsd, r.decimals) : null
  const q = useQuery({
    enabled: Boolean(raw),
    queryFn: () => quoteExit(r.address, raw as string),
    queryKey: ['exit-check', r.address, raw],
    retry: false,
    staleTime: 15_000,
  })

  return (
    <Surface>
      <Label>Could you get out?</Label>
      <Body>Pick a size. Tailguard asks Jupiter what selling it returns right now.</Body>
      <Segments format={(s) => `Sell ${usd(s)}`} onPick={setSize} options={SIZES} value={size} />
      {q.isFetching ? <Body>Asking Jupiter...</Body> : null}
      {q.error ? <Body style={{ color: C.danger }}>{(q.error as Error).message}</Body> : null}
      {q.data && !q.isFetching ? <QuoteLine quote={q.data} size={size ?? 0} /> : null}
    </Surface>
  )
}

function QuoteLine({ quote, size }: { quote: ExitQuote; size: number }) {
  const lost = size > 0 ? Math.max(0, ((size - quote.outUsdc) / size) * 100) : 0
  const bad = quote.priceImpactPct > 5 || lost > 8
  const tone = bad ? C.danger : C.clear
  return (
    <View style={{ gap: 4 }}>
      <View style={{ alignItems: 'baseline', flexDirection: 'row', gap: 8 }}>
        <Text style={{ color: C.text, fontFamily: F.display, fontSize: 30, letterSpacing: -0.8 }}>
          ${quote.outUsdc.toLocaleString('en-US', { maximumFractionDigits: 2 })}
        </Text>
        <Text style={{ color: C.muted, fontFamily: F.displayMed, fontSize: 14 }}>USDC back</Text>
      </View>
      <Text style={{ color: tone, fontFamily: F.display, fontSize: 14 }}>{quote.priceImpactPct.toFixed(2)}% price impact</Text>
      <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12 }}>Route: {quote.route || 'Jupiter'}</Text>
    </View>
  )
}

function ExitCard({
  r,
  held,
  fromAlert,
}: {
  r: TokenReport
  held: { balance: number; balanceRaw: string; valueUsd: number | null } | null
  fromAlert: boolean
}) {
  const [pct, setPct] = useState(100)
  const exit = useExitToUsdc()
  const connected = Boolean(useMobileWallet().account)
  const raw = held ? ((BigInt(held.balanceRaw) * BigInt(pct)) / 100n).toString() : null
  const q = useQuery({
    enabled: Boolean(raw && raw !== '0'),
    queryFn: () => quoteExit(r.address, raw as string),
    queryKey: ['exit-quote', r.address, raw],
    retry: false,
    staleTime: 10_000,
  })

  if (!held) {
    return (
      <Surface tint={C.danger}>
        <Label style={{ color: C.danger }}>Guard alert</Label>
        <Body style={{ color: C.text }}>
          {connected
            ? `The connected wallet holds no ${r.symbol}, so there is nothing to sell. You are only watching it.`
            : 'Connect your wallet on the Guard tab to see your position and get out in one tap.'}
        </Body>
      </Surface>
    )
  }

  const confirm = () => {
    if (!q.data) return
    Alert.alert(
      `Sell ${pct}% of your ${r.symbol}?`,
      `About $${q.data.outUsdc.toFixed(2)} USDC after ${q.data.priceImpactPct.toFixed(2)}% price impact. Your wallet will ask you to approve.`,
      [
        { style: 'cancel', text: 'Cancel' },
        {
          onPress: () =>
            exit.mutate(q.data as ExitQuote, {
              onError: (e) => Alert.alert('Not sent', (e as Error).message),
              onSuccess: (sig) =>
                Alert.alert('Sell sent', 'Your sell is on its way.', [
                  { text: 'OK' },
                  { onPress: () => void Linking.openURL(`https://solscan.io/tx/${sig}`), text: 'View on Solscan' },
                ]),
            }),
          style: 'destructive',
          text: 'Sell now',
        },
      ],
    )
  }

  return (
    <Surface tint={fromAlert ? C.danger : C.lime}>
      <Label style={{ color: fromAlert ? C.danger : C.lime }}>{fromAlert ? 'Guard alert: your way out' : 'Your position'}</Label>
      <Text style={{ color: C.text, fontFamily: F.display, fontSize: 20 }}>
        {held.balance.toLocaleString('en-US', { maximumFractionDigits: 2 })} {r.symbol}
        {held.valueUsd !== null ? <Text style={{ color: C.muted }}>{`  ${usd(held.valueUsd, 2)}`}</Text> : null}
      </Text>
      <Segments color={C.danger} format={(p) => `${p}%`} onPick={setPct} options={[25, 50, 100]} value={pct} />
      {q.isFetching ? <Body>Getting a live quote...</Body> : null}
      {q.error ? <Body style={{ color: C.danger }}>{(q.error as Error).message}</Body> : null}
      {q.data && !q.isFetching ? <QuoteLine quote={q.data} size={(held.valueUsd ?? 0) * (pct / 100)} /> : null}
      <Btn disabled={!q.data} kind="danger" loading={exit.isPending} onPress={confirm}>
        {exit.isPending ? 'Waiting for your wallet' : `Sell ${pct}% to USDC`}
      </Btn>
    </Surface>
  )
}

function GuardButton({ r }: { r: TokenReport }) {
  const guards = useStore($guards)
  const guarding = Boolean(guards[r.address])
  const count = Object.keys(guards).length
  const { limit } = useGuardLimit()

  if (guarding) {
    return (
      <Btn icon={<Ionicons color={C.lime} name="shield-checkmark" size={18} />} kind="ghost" onPress={() => removeGuard(r.address)}>
        Guarding. Tap to stop
      </Btn>
    )
  }
  return (
    <Btn
      icon={<Ionicons color={C.limeInk} name="shield" size={18} />}
      onPress={() => {
        if (count >= limit) {
          Alert.alert('Guard list full', `Remove a token first. Free wallets guard up to ${limit} tokens; Seeker Genesis holders have no limit.`)
          return
        }
        addGuard({
          address: r.address,
          baselineLiquidityUsd: r.verdict.liquidityUsd,
          baselinePriceUsd: r.priceUsd,
          imageUrl: r.imageUrl,
          level: r.verdict.level,
          name: r.name,
          symbol: r.symbol,
        })
        void Haptics.selectionAsync().catch(() => undefined)
      }}
    >
      Guard this token
    </Btn>
  )
}
