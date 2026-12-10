import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import { useQuery } from '@tanstack/react-query'
import * as Clipboard from 'expo-clipboard'
import { router, useFocusEffect } from 'expo-router'
import { Button } from 'heroui-native/button'
import { Input } from 'heroui-native/input'
import { useCallback, useState } from 'react'
import { Pressable, Text, View } from 'react-native'

import { extractAddress, getTrending } from '@/features/guard/api'
import { $recents } from '@/features/guard/store'
import { Change, CoingeckoAttribution, LevelPill, SectionTitle, shortAddress, TokenAvatar } from '@/features/guard/ui'
import { usd } from '@/features/guard/verdict'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

function openToken(address: string) {
  router.push({ params: { address }, pathname: '/token/[address]' })
}

export default function CheckScreen() {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const recents = useStore($recents)
  const trending = useQuery({ queryFn: getTrending, queryKey: ['trending'], staleTime: 60_000 })

  // Copied a contract address in Telegram or X? Offer it the moment you come back.
  useFocusEffect(
    useCallback(() => {
      void Clipboard.getStringAsync()
        .then((s) => setCopied(extractAddress(s)))
        .catch(() => setCopied(null))
    }, []),
  )

  const submit = () => {
    const address = extractAddress(text)
    if (!address) {
      setError('That is not a Solana token address or link.')
      return
    }
    setError(null)
    setText('')
    openToken(address)
  }

  return (
    <ShellUiPage>
      <View className="gap-1 pt-2">
        <Text className="text-3xl font-bold text-neutral-900 dark:text-white">Check before you buy</Text>
        <Text className="text-base text-neutral-600 dark:text-neutral-400">
          Scan or paste any Solana token. Tailguard reads its contract, pools and holders in seconds.
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        className="items-center gap-2 rounded-3xl bg-[#208AEF] py-8 active:opacity-80"
        onPress={() => router.push('/scan')}
      >
        <Ionicons color="white" name="qr-code-outline" size={44} />
        <Text className="text-lg font-bold text-white">Scan a token QR</Text>
      </Pressable>

      {copied ? (
        <Pressable
          className="flex-row items-center gap-3 rounded-2xl border border-[#208AEF]/40 bg-[#208AEF]/10 p-4"
          onPress={() => openToken(copied)}
        >
          <Ionicons color="#208AEF" name="clipboard-outline" size={22} />
          <View className="flex-1">
            <Text className="font-semibold text-neutral-900 dark:text-white">Check the token you copied</Text>
            <Text className="text-sm text-neutral-500">{shortAddress(copied)}</Text>
          </View>
          <Ionicons color="#208AEF" name="chevron-forward" size={20} />
        </Pressable>
      ) : null}

      <View className="gap-2">
        <Input
          autoCapitalize="none"
          autoCorrect={false}
          onChangeText={(v) => {
            setText(v)
            setError(null)
          }}
          onSubmitEditing={submit}
          placeholder="Paste an address or a pump.fun, Jupiter, Dexscreener link"
          returnKeyType="search"
          value={text}
        />
        {error ? <Text className="text-sm text-red-500">{error}</Text> : null}
        <Button isDisabled={!text.trim()} onPress={submit} variant="secondary">
          Check token
        </Button>
      </View>

      {recents.length ? (
        <View className="gap-2">
          <SectionTitle>Recent checks</SectionTitle>
          {recents.map((r) => (
            <Pressable
              className="flex-row items-center gap-3 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-900"
              key={r.address}
              onPress={() => openToken(r.address)}
            >
              <TokenAvatar size={36} symbol={r.symbol} uri={r.imageUrl} />
              <View className="flex-1">
                <Text className="font-semibold text-neutral-900 dark:text-white">{r.symbol}</Text>
                <Text className="text-xs text-neutral-500" numberOfLines={1}>
                  {r.name}
                </Text>
              </View>
              <LevelPill level={r.level} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <View className="gap-2">
        <SectionTitle>Trending on Solana this hour</SectionTitle>
        {trending.isLoading ? <Text className="text-neutral-500">Loading...</Text> : null}
        {trending.error ? <Text className="text-red-500">{(trending.error as Error).message}</Text> : null}
        {(trending.data ?? []).slice(0, 8).map((t) => (
          <Pressable
            className="flex-row items-center gap-3 rounded-2xl bg-neutral-100 p-3 dark:bg-neutral-900"
            key={t.address}
            onPress={() => openToken(t.address)}
          >
            <TokenAvatar size={36} symbol={t.symbol} uri={t.imageUrl} />
            <View className="flex-1">
              <Text className="font-semibold text-neutral-900 dark:text-white">{t.symbol}</Text>
              <Text className="text-xs text-neutral-500">Pool liquidity {usd(t.liquidityUsd)}</Text>
            </View>
            <View className="items-end">
              <Change value={t.change1h} />
              <Text className="text-xs text-neutral-500">1h</Text>
            </View>
          </Pressable>
        ))}
      </View>

      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
