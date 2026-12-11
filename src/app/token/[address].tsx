import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import { useQueries, useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { useLocalSearchParams } from 'expo-router'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { useEffect, useState } from 'react'
import { Alert, Animated, Easing, Linking, Text, View } from 'react-native'
import Reanimated, { FadeIn, FadeInLeft, ZoomIn } from 'react-native-reanimated'

import { TailguardMark } from '@/features/brand/mark'
import { C, F } from '@/features/brand/theme'
import { Body, Btn, Label, Meter, Segments, Surface } from '@/features/brand/ui'
import { getTokenReport, type TokenReport } from '@/features/guard/api'
import { FindingIcon, RiskSteps, ScoreRing } from '@/features/guard/gauges'
import { quoteExit, rawAmountForUsd, type ExitQuote } from '@/features/guard/jupiter'
import { setupGuardAlerts } from '@/features/guard/monitor'
import { DetailScreen } from '@/features/guard/screen'
import { $guards, addGuard, addRecent, removeGuard } from '@/features/guard/store'
import { Change, CoingeckoAttribution, LEVEL_COLOR, LEVEL_LABEL, TokenAvatar } from '@/features/guard/ui'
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
  const r = report.data

  useEffect(() => {
    if (!r) return
    addRecent({ address: r.address, imageUrl: r.imageUrl, level: r.verdict.level, name: r.name, symbol: r.symbol })
    void Haptics.notificationAsync(
      r.verdict.level === 'danger'
        ? Haptics.NotificationFeedbackType.Error
        : r.verdict.level === 'caution'
          ? Haptics.NotificationFeedbackType.Warning
          : Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined)
  }, [r])

  return (
    <DetailScreen
      footer={r ? <GuardButton r={r} /> : undefined}
      title={r ? r.symbol : 'Token check'}
      tone={r ? LEVEL_COLOR[r.verdict.level] : undefined}
    >
      {report.isLoading ? <Loading /> : null}
      {report.error ? (
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 60 }}>
          <Ionicons color={C.danger} name="alert-circle-outline" size={40} />
          <Body style={{ textAlign: 'center' }}>{(report.error as Error).message}</Body>
          <Btn kind="ghost" onPress={() => void report.refetch()}>
            Try again
          </Btn>
        </View>
      ) : null}
      {r ? <Report fromAlert={exit === '1'} r={r} /> : null}
    </DetailScreen>
  )
}

function Loading() {
  const [pulse] = useState(() => new Animated.Value(0))
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { duration: 650, easing: Easing.inOut(Easing.quad), toValue: 1, useNativeDriver: true }),
        Animated.timing(pulse, { duration: 650, easing: Easing.inOut(Easing.quad), toValue: 0, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [pulse])
  return (
    <View style={{ alignItems: 'center', gap: 20, paddingVertical: 110 }}>
      <Animated.View
        style={{
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.04] }) }],
        }}
      >
        <TailguardMark size={72} />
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
    <View style={{ gap: 22 }}>
      {/* Token */}
      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 14 }}>
        <TokenAvatar size={58} symbol={r.symbol} uri={r.imageUrl} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: C.text, fontFamily: F.display, fontSize: 28, letterSpacing: -0.8 }}>
            {r.symbol}
          </Text>
          <Text numberOfLines={1} style={{ color: C.faint, fontFamily: F.body, fontSize: 13 }}>
            {r.name}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={{ color: C.text, fontFamily: F.display, fontSize: 18 }}>{priceUsd(r.priceUsd)}</Text>
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 6 }}>
            <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5 }}>1h</Text>
            <Change size={12} value={v.priceChange.h1} />
            <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5 }}>24h</Text>
            <Change size={12} value={v.priceChange.h24} />
          </View>
        </View>
      </View>

      {fromAlert || held ? <ExitCard fromAlert={fromAlert} held={held ?? null} r={r} /> : null}

      {/* Verdict */}
      <View style={{ gap: 14 }}>
        <Reanimated.View entering={ZoomIn.duration(320)} style={{ alignItems: 'center', alignSelf: 'flex-start', flexDirection: 'row', gap: 10 }}>
          <View style={{ backgroundColor: color, borderRadius: 6, height: 12, width: 12 }} />
          <Text style={{ color, fontFamily: F.display, fontSize: 15, letterSpacing: 2.4 }}>{LEVEL_LABEL[v.level].toUpperCase()}</Text>
        </Reanimated.View>
        <Reanimated.Text
          entering={FadeIn.delay(90).duration(380)}
          style={{ color: C.text, fontFamily: F.display, fontSize: 36, letterSpacing: -1.2, lineHeight: 40 }}
        >
          {v.headline}
        </Reanimated.Text>
        <RiskSteps level={v.level} />
      </View>

      <Surface padded={false}>
        {v.findings.map((f, i) => (
          <Reanimated.View
            entering={FadeInLeft.delay(380 + i * 90).duration(320)}
            key={f.title}
            style={{
              alignItems: 'center',
              borderTopColor: C.hairline,
              borderTopWidth: i === 0 ? 0 : 1,
              flexDirection: 'row',
              gap: 14,
              paddingHorizontal: 18,
              paddingVertical: 15,
            }}
          >
            <FindingIcon level={f.level} title={f.title} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ color: C.text, fontFamily: F.display, fontSize: 15.5 }}>{f.title}</Text>
              <Body style={{ fontSize: 13.5, lineHeight: 19 }}>{f.detail}</Body>
            </View>
          </Reanimated.View>
        ))}
      </Surface>

      <ExitLadder r={r} />

      {/* Holders and trust */}
      <Surface>
        <Label>Who holds it</Label>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 18 }}>
          <View style={{ flex: 1, gap: 10 }}>
            <View style={{ alignItems: 'baseline', flexDirection: 'row', gap: 8 }}>
              <Text style={{ color: C.text, fontFamily: F.display, fontSize: 28, letterSpacing: -0.8 }}>
                {v.holderCount !== null ? v.holderCount.toLocaleString('en-US') : 'n/a'}
              </Text>
              <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 13 }}>holders</Text>
            </View>
            {v.top10Pct !== null ? (
              <>
                <Meter
                  color={v.top10Pct > 70 ? C.danger : v.top10Pct > 45 ? C.caution : C.clear}
                  delay={200}
                  value={v.top10Pct / 100}
                />
                <Text style={{ color: C.muted, fontFamily: F.body, fontSize: 12.5 }}>Top 10 wallets hold {v.top10Pct.toFixed(0)}%</Text>
              </>
            ) : (
              <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12.5 }}>Holder split not published yet</Text>
            )}
          </View>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <ScoreRing score={v.gtScore} />
            <Text style={{ color: C.faint, fontFamily: F.displayMed, fontSize: 10.5, letterSpacing: 1.2 }}>GT SCORE</Text>
          </View>
        </View>
        <View style={{ borderTopColor: C.hairline, borderTopWidth: 1, flexDirection: 'row', paddingTop: 14 }}>
          <Fact label="Market cap" value={usd(r.marketCapUsd)} />
          <Fact label="Liquidity" value={usd(v.liquidityUsd)} />
          <Fact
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
      </Surface>

      <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5, lineHeight: 17, paddingHorizontal: 4 }}>
        Danger, Caution and Clear are Tailguard&apos;s reading of Coingecko API onchain data, not Coingecko&apos;s labels. Exit quotes are live
        from Jupiter. Not financial advice.
      </Text>
      <CoingeckoAttribution />
    </View>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={{ color: C.faint, fontFamily: F.displayMed, fontSize: 10.5, letterSpacing: 1.2 }}>{label.toUpperCase()}</Text>
      <Text style={{ color: C.text, fontFamily: F.display, fontSize: 16 }}>{value}</Text>
    </View>
  )
}

const SIZES = [100, 500, 2000]

// Could you get out? Three live Jupiter sell quotes as a ladder: what comes back, and what price impact eats.
function ExitLadder({ r }: { r: TokenReport }) {
  const quotes = useQueries({
    queries: SIZES.map((s) => {
      const raw = r.priceUsd ? rawAmountForUsd(s, r.priceUsd, r.decimals) : null
      return {
        enabled: Boolean(raw),
        queryFn: () => quoteExit(r.address, raw as string),
        queryKey: ['exit-ladder', r.address, s, raw],
        retry: false,
        staleTime: 20_000,
      }
    }),
  })
  return (
    <Surface>
      <View style={{ alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between' }}>
        <Label>Could you get out?</Label>
        <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5 }}>Live Jupiter quotes</Text>
      </View>
      {SIZES.map((s, i) => {
        const q = quotes[i]
        const impact = q.data ? q.data.priceImpactPct : null
        const tone = impact === null ? C.faint : impact > 5 ? C.danger : impact > 1.5 ? C.caution : C.clear
        return (
          <View key={s} style={{ gap: 8, paddingVertical: 4 }}>
            <View style={{ alignItems: 'baseline', flexDirection: 'row', gap: 8 }}>
              <Text numberOfLines={1} style={{ color: C.muted, fontFamily: F.displayMed, fontSize: 14, width: 92 }}>{`Sell ${usd(s)}`}</Text>
              <Text style={{ color: C.text, flex: 1, fontFamily: F.display, fontSize: 19 }}>
                {q.data ? `$${q.data.outUsdc.toLocaleString('en-US', { maximumFractionDigits: 2 })} back` : q.isError ? 'No route' : '...'}
              </Text>
              <Text style={{ color: tone, fontFamily: F.display, fontSize: 14 }}>{impact !== null ? `${impact.toFixed(1)}%` : ''}</Text>
            </View>
            <Meter color={tone} delay={i * 120} height={6} value={impact !== null ? Math.min(1, impact / 20) : 0} />
          </View>
        )
      })}
      <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 12, lineHeight: 17 }}>
        Each bar is the price impact of a real sell right now, routed by Jupiter. The longer the bar, the more you lose getting out.
      </Text>
    </Surface>
  )
}

function QuoteLine({ quote }: { quote: ExitQuote }) {
  const tone = quote.priceImpactPct > 5 ? C.danger : C.clear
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
  const alert = useStore($guards)[r.address]?.lastAlert ?? null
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
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
          <Ionicons color={C.danger} name="notifications" size={16} />
          <Label style={{ color: C.danger }}>Guard alert</Label>
        </View>
        {alert ? <Text style={{ color: C.text, fontFamily: F.display, fontSize: 20 }}>{alert}</Text> : null}
        <Body style={{ color: C.text }}>
          {connected
            ? `This wallet holds no ${r.symbol}, so there is nothing to sell. You are only watching it.`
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
      {fromAlert && alert ? <Text style={{ color: C.text, fontFamily: F.display, fontSize: 18 }}>{alert}</Text> : null}
      <Text style={{ color: C.text, fontFamily: F.display, fontSize: 20 }}>
        {held.balance.toLocaleString('en-US', { maximumFractionDigits: 2 })} {r.symbol}
        {held.valueUsd !== null ? <Text style={{ color: C.muted }}>{`  ${usd(held.valueUsd, 2)}`}</Text> : null}
      </Text>
      <Segments color={C.danger} format={(p) => `${p}%`} onPick={setPct} options={[25, 50, 100]} value={pct} />
      {q.isFetching ? <Body>Getting a live quote</Body> : null}
      {q.error ? <Body style={{ color: C.danger }}>{(q.error as Error).message}</Body> : null}
      {q.data && !q.isFetching ? <QuoteLine quote={q.data} /> : null}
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
        {`Guarding ${r.symbol}. Tap to stop`}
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
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined)
        // Ask for notifications here, where the reason is obvious, not on first launch.
        void setupGuardAlerts().catch(() => undefined)
      }}
    >
      {`Guard ${r.symbol}`}
    </Btn>
  )
}
