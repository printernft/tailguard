import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Button } from 'heroui-native/button'
import { useEffect, useState } from 'react'
import { Alert, Linking, Pressable, Text, View } from 'react-native'

import { getTokenReport, type TokenReport } from '@/features/guard/api'
import { quoteExit, rawAmountForUsd, type ExitQuote } from '@/features/guard/jupiter'
import { $guards, addGuard, addRecent, removeGuard } from '@/features/guard/store'
import { Change, CoingeckoAttribution, LEVEL_COLOR, LevelPill, SectionTitle, Stat, TokenAvatar } from '@/features/guard/ui'
import { useExitToUsdc } from '@/features/guard/use-exit'
import { useGuardLimit } from '@/features/guard/use-guard-limit'
import { useHoldings } from '@/features/guard/use-holdings'
import { priceUsd, usd } from '@/features/guard/verdict'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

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
    <ShellUiPage>
      <Stack.Screen options={{ title: report.data ? report.data.symbol : 'Checking...' }} />
      {report.isLoading ? <Loading /> : null}
      {report.error ? (
        <View className="items-center gap-3 py-10">
          <Ionicons color="#EF4444" name="alert-circle-outline" size={40} />
          <Text className="text-center text-neutral-700 dark:text-neutral-300">{(report.error as Error).message}</Text>
          <Button onPress={() => void report.refetch()} variant="outline">
            Try again
          </Button>
        </View>
      ) : null}
      {report.data ? <Report fromAlert={exit === '1'} r={report.data} /> : null}
    </ShellUiPage>
  )
}

function Loading() {
  return (
    <View className="items-center gap-3 py-16">
      <Ionicons color="#208AEF" name="shield-half-outline" size={48} />
      <Text className="text-neutral-500">Reading contract, pools and holders...</Text>
    </View>
  )
}

function Report({ r, fromAlert }: { r: TokenReport; fromAlert: boolean }) {
  const v = r.verdict
  const color = LEVEL_COLOR[v.level]
  const holdings = useHoldings()
  const held = holdings.data?.holdings.find((h) => h.address === r.address && h.balance > 0)

  return (
    <View className="gap-5 pb-4">
      <View className="flex-row items-center gap-3 pt-2">
        <TokenAvatar size={52} symbol={r.symbol} uri={r.imageUrl} />
        <View className="flex-1">
          <Text className="text-2xl font-bold text-neutral-900 dark:text-white">{r.symbol}</Text>
          <Text className="text-sm text-neutral-500" numberOfLines={1}>
            {r.name}
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-lg font-semibold text-neutral-900 dark:text-white">{priceUsd(r.priceUsd)}</Text>
          <View className="flex-row gap-2">
            <Text className="text-xs text-neutral-500">1h</Text>
            <Change value={v.priceChange.h1} />
            <Text className="text-xs text-neutral-500">24h</Text>
            <Change value={v.priceChange.h24} />
          </View>
        </View>
      </View>

      {fromAlert || held ? <ExitCard fromAlert={fromAlert} held={held ?? null} r={r} /> : null}

      <View className="gap-3 rounded-3xl p-5" style={{ backgroundColor: `${color}1A`, borderColor: `${color}55`, borderWidth: 1 }}>
        <LevelPill level={v.level} size="lg" />
        <Text className="text-2xl font-bold text-neutral-900 dark:text-white">{v.headline}</Text>
        {v.findings.map((f) => (
          <View className="flex-row gap-3" key={f.title}>
            <View className="mt-1.5 h-2.5 w-2.5 rounded-full" style={{ backgroundColor: LEVEL_COLOR[f.level] }} />
            <View className="flex-1">
              <Text className="font-semibold text-neutral-900 dark:text-white">{f.title}</Text>
              <Text className="text-sm text-neutral-600 dark:text-neutral-400">{f.detail}</Text>
            </View>
          </View>
        ))}
        <Text className="pt-1 text-xs text-neutral-500">
          Tailguard&apos;s read of Coingecko API onchain data. Labels are Tailguard&apos;s, not Coingecko&apos;s. Not financial advice.
        </Text>
      </View>

      <View className="flex-row flex-wrap gap-3">
        <Stat hint="All pools" label="Liquidity" value={usd(v.liquidityUsd)} />
        <Stat hint="Before price moves 2% (est.)" label="Sellable now" value={usd(v.exitUsdAt2Pct)} />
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

// A real quote beats the estimate: ask Jupiter what selling a given size costs right now.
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
    <View className="gap-3 rounded-3xl bg-neutral-100 p-4 dark:bg-neutral-900">
      <SectionTitle>Could you get out?</SectionTitle>
      <Text className="text-sm text-neutral-600 dark:text-neutral-400">Pick a size to get a live sell quote from Jupiter.</Text>
      <View className="flex-row gap-2">
        {SIZES.map((s) => (
          <Pressable
            className="flex-1 items-center rounded-xl py-2"
            key={s}
            onPress={() => setSize(s)}
            style={{ backgroundColor: size === s ? '#208AEF' : 'transparent', borderColor: '#208AEF', borderWidth: 1 }}
          >
            <Text className="font-semibold" style={{ color: size === s ? 'white' : '#208AEF' }}>
              Sell {usd(s)}
            </Text>
          </Pressable>
        ))}
      </View>
      {q.isFetching ? <Text className="text-neutral-500">Asking Jupiter...</Text> : null}
      {q.error ? <Text className="text-red-500">{(q.error as Error).message}</Text> : null}
      {q.data && !q.isFetching ? <QuoteLine quote={q.data} size={size ?? 0} /> : null}
    </View>
  )
}

function QuoteLine({ quote, size }: { quote: ExitQuote; size: number }) {
  const lost = size > 0 ? Math.max(0, ((size - quote.outUsdc) / size) * 100) : 0
  const bad = quote.priceImpactPct > 5 || lost > 8
  return (
    <View className="gap-1">
      <Text className="text-base font-semibold" style={{ color: bad ? '#EF4444' : '#22C55E' }}>
        You would get ${quote.outUsdc.toLocaleString('en-US', { maximumFractionDigits: 2 })} USDC ({quote.priceImpactPct.toFixed(2)}% price impact)
      </Text>
      <Text className="text-xs text-neutral-500">Route: {quote.route || 'Jupiter'}</Text>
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
      <View className="gap-2 rounded-3xl border border-red-500/40 bg-red-500/10 p-4">
        <Text className="text-lg font-bold text-red-500">Guard alert</Text>
        <Text className="text-neutral-700 dark:text-neutral-300">
          {connected
            ? `The connected wallet holds no ${r.symbol}, so there is nothing to exit. You are watching it only.`
            : 'Connect your wallet on the Guard tab to see your position and exit in one tap.'}
        </Text>
      </View>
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
              onError: (e) => Alert.alert('Exit not sent', (e as Error).message),
              onSuccess: (sig) =>
                Alert.alert('Exit sent', 'Your sell is on its way.', [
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
    <View
      className="gap-3 rounded-3xl p-4"
      style={{ backgroundColor: fromAlert ? '#EF44441A' : '#208AEF14', borderColor: fromAlert ? '#EF444466' : '#208AEF44', borderWidth: 1 }}
    >
      <Text className="text-lg font-bold" style={{ color: fromAlert ? '#EF4444' : '#208AEF' }}>
        {fromAlert ? 'Guard alert: your exit' : 'Your position'}
      </Text>
      <Text className="text-neutral-700 dark:text-neutral-300">
        You hold {held.balance.toLocaleString('en-US', { maximumFractionDigits: 2 })} {r.symbol}
        {held.valueUsd !== null ? ` (${usd(held.valueUsd, 2)})` : ''}
      </Text>
      <View className="flex-row gap-2">
        {[25, 50, 100].map((p) => (
          <Pressable
            className="flex-1 items-center rounded-xl py-2"
            key={p}
            onPress={() => setPct(p)}
            style={{ backgroundColor: pct === p ? '#EF4444' : 'transparent', borderColor: '#EF4444', borderWidth: 1 }}
          >
            <Text className="font-semibold" style={{ color: pct === p ? 'white' : '#EF4444' }}>
              {p}%
            </Text>
          </Pressable>
        ))}
      </View>
      {q.isFetching ? <Text className="text-neutral-500">Getting a live quote...</Text> : null}
      {q.error ? <Text className="text-red-500">{(q.error as Error).message}</Text> : null}
      {q.data && !q.isFetching ? <QuoteLine quote={q.data} size={(held.valueUsd ?? 0) * (pct / 100)} /> : null}
      <Button isDisabled={!q.data || exit.isPending} onPress={confirm} variant="danger">
        {exit.isPending ? 'Waiting for your wallet...' : `Exit ${pct}% to USDC`}
      </Button>
    </View>
  )
}

function GuardButton({ r }: { r: TokenReport }) {
  const guards = useStore($guards)
  const guarding = Boolean(guards[r.address])
  const count = Object.keys(guards).length
  const { limit } = useGuardLimit()

  if (guarding) {
    return (
      <Button onPress={() => removeGuard(r.address)} variant="outline">
        <View className="flex-row items-center gap-2">
          <Ionicons color="#22C55E" name="shield-checkmark" size={18} />
          <Button.Label>Guarding: tap to stop</Button.Label>
        </View>
      </Button>
    )
  }
  return (
    <Button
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
      <View className="flex-row items-center gap-2">
        <Ionicons color="white" name="shield-outline" size={18} />
        <Button.Label>Guard this token</Button.Label>
      </View>
    </Button>
  )
}
