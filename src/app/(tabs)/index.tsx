import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import { useQueries, useQuery } from '@tanstack/react-query'
import * as Clipboard from 'expo-clipboard'
import * as Haptics from 'expo-haptics'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native'
import Reanimated, { ZoomIn } from 'react-native-reanimated'

import { C, F } from '@/features/brand/theme'
import { Body, Btn, Display, Label, Surface } from '@/features/brand/ui'
import { extractAddress, getTokenReport, getTrending } from '@/features/guard/api'
import { SkeletonRow, TokenRow } from '@/features/guard/rows'
import { BrandHeader, Screen } from '@/features/guard/screen'
import { $guards, $recents } from '@/features/guard/store'
import { Change, CoingeckoAttribution, LEVEL_COLOR, LevelPill, shortAddress, TokenAvatar } from '@/features/guard/ui'
import { usd } from '@/features/guard/verdict'

function openToken(address: string) {
  router.push({ params: { address }, pathname: '/token/[address]' })
}

function sourceOf(text: string | null) {
  if (!text) return null
  if (/pump\.fun/i.test(text)) return 'pump.fun link'
  if (/dexscreener/i.test(text)) return 'Dexscreener link'
  if (/jup\.ag/i.test(text)) return 'Jupiter link'
  if (/(x|twitter)\.com/i.test(text)) return 'X post'
  if (/^https?:/i.test(text)) return 'link'
  return 'contract address'
}

export default function CheckScreen() {
  const [text, setText] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [clip, setClip] = useState<{ address: string; source: string | null } | null>(null)
  const recents = useStore($recents)
  const guards = useStore($guards)
  const guardCount = Object.keys(guards).length
  const trending = useQuery({ queryFn: getTrending, queryKey: ['trending'], staleTime: 60_000 })
  const top = (trending.data ?? []).slice(0, 7)
  // Tailguard's own read on what is trending: the product working before you paste anything.
  const reads = useQueries({
    queries: top.map((t) => ({ queryFn: () => getTokenReport(t.address), queryKey: ['report', t.address], staleTime: 5 * 60_000 })),
  })

  // Copied a contract in Telegram or X? It is waiting here when you switch over.
  useFocusEffect(
    useCallback(() => {
      void Clipboard.getStringAsync()
        .then((s) => {
          const address = extractAddress(s)
          setClip(address ? { address, source: sourceOf(s) } : null)
        })
        .catch(() => setClip(null))
    }, []),
  )

  const go = (address: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
    setText('')
    setNote(null)
    openToken(address)
  }

  const paste = async () => {
    const s = await Clipboard.getStringAsync().catch(() => '')
    const address = extractAddress(s)
    if (address) go(address)
    else setNote('Nothing to check on your clipboard yet. Copy a contract or a token link first.')
  }

  const submit = () => {
    const address = extractAddress(text)
    if (address) go(address)
    else setNote('That is not a Solana contract or token link.')
  }

  return (
    <Screen onRefresh={() => trending.refetch()}>
      <BrandHeader
        right={
          guardCount ? (
            <Pressable
              onPress={() => router.navigate('/guard')}
              style={{
                alignItems: 'center',
                backgroundColor: C.limeSoft,
                borderColor: `${C.lime}40`,
                borderRadius: 999,
                borderWidth: 1,
                flexDirection: 'row',
                gap: 6,
                paddingHorizontal: 11,
                paddingVertical: 6,
              }}
            >
              <View style={{ backgroundColor: C.lime, borderRadius: 4, height: 7, width: 7 }} />
              <Text style={{ color: C.lime, fontFamily: F.display, fontSize: 12.5 }}>{guardCount} guarded</Text>
            </Pressable>
          ) : null
        }
      />

      <Display style={{ fontSize: 34, lineHeight: 38, marginTop: 4 }}>
        What are you{'\n'}about to <Text style={{ color: C.lime }}>buy?</Text>
      </Display>

      {clip ? (
        <Pressable onPress={() => go(clip.address)}>
          <Surface tint={C.lime}>
            <View style={{ alignItems: 'center', flexDirection: 'row', gap: 10 }}>
              <Ionicons color={C.lime} name="clipboard" size={15} />
              <Label style={{ color: C.lime, flex: 1 }}>{`Copied ${clip.source ?? ''}`}</Label>
            </View>
            <Text style={{ color: C.text, fontFamily: F.display, fontSize: 30, letterSpacing: -0.8 }}>{shortAddress(clip.address)}</Text>
            <Btn icon={<Ionicons color={C.limeInk} name="scan" size={18} />} onPress={() => go(clip.address)}>
              Check it now
            </Btn>
          </Surface>
        </Pressable>
      ) : null}

      <View style={{ gap: 10 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: 'rgba(0,0,0,0.35)',
            borderColor: C.hairlineHi,
            borderRadius: 22,
            borderWidth: 1,
            flexDirection: 'row',
            gap: 10,
            paddingLeft: 18,
            paddingRight: 7,
            paddingVertical: 7,
          }}
        >
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={(v) => {
              setText(v)
              setNote(null)
            }}
            onSubmitEditing={submit}
            placeholder="Contract or token link"
            placeholderTextColor={C.faint}
            returnKeyType="go"
            selectionColor={C.lime}
            style={{ color: C.text, flex: 1, fontFamily: F.body, fontSize: 16, paddingVertical: 10 }}
            value={text}
          />
          <Btn
            compact
            icon={<Ionicons color={C.limeInk} name={text.trim() ? 'arrow-forward' : 'clipboard'} size={16} />}
            onPress={() => (text.trim() ? submit() : void paste())}
          >
            {text.trim() ? 'Check' : 'Paste'}
          </Btn>
        </View>
        {note ? <Text style={{ color: C.caution, fontFamily: F.body, fontSize: 13, paddingHorizontal: 6 }}>{note}</Text> : null}
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 8, paddingHorizontal: 6 }}>
          <Ionicons color={C.muted} name="share-social" size={14} />
          <Text style={{ color: C.muted, flex: 1, fontFamily: F.body, fontSize: 13 }}>
            Or tap <Text style={{ color: C.text, fontFamily: F.displayMed }}>Share</Text> on any token link in Telegram, X or your
            browser and pick Tailguard.
          </Text>
        </View>
      </View>

      {recents.length ? (
        <View style={{ gap: 12 }}>
          <Label>Your checks</Label>
          <ScrollView contentContainerStyle={{ gap: 10, paddingRight: 20 }} horizontal showsHorizontalScrollIndicator={false} style={{ marginRight: -20 }}>
            {recents.slice(0, 10).map((r) => (
              <Pressable key={r.address} onPress={() => openToken(r.address)}>
                <Surface padded={false} radius={22} style={{ width: 138 }}>
                  <View style={{ backgroundColor: LEVEL_COLOR[r.level], height: 3 }} />
                  <View style={{ gap: 10, padding: 14 }}>
                    <TokenAvatar size={34} symbol={r.symbol} uri={r.imageUrl} />
                    <Text numberOfLines={1} style={{ color: C.text, fontFamily: F.display, fontSize: 15.5 }}>
                      {r.symbol}
                    </Text>
                    <LevelPill level={r.level} />
                  </View>
                </Surface>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <View style={{ alignItems: 'baseline', flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label>Trending this hour</Label>
          <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11.5 }}>Tailguard&apos;s read</Text>
        </View>
        {trending.isLoading ? [0, 1, 2, 3, 4].map((k) => <SkeletonRow key={k} />) : null}
        {trending.error ? <Body style={{ color: C.danger }}>{(trending.error as Error).message}</Body> : null}
        {top.map((t, i) => {
          const read = reads[i]?.data
          return (
            <TokenRow
              imageUrl={t.imageUrl}
              key={t.address}
              name={`Pool ${usd(t.liquidityUsd)}`}
              onPress={() => openToken(t.address)}
              right={
                <View style={{ alignItems: 'flex-end', gap: 5 }}>
                  {read ? (
                    <Reanimated.View entering={ZoomIn.duration(260)}>
                      <LevelPill level={read.verdict.level} />
                    </Reanimated.View>
                  ) : (
                    <View style={{ backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 999, height: 22, width: 66 }} />
                  )}
                  <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}>
                    <Change size={12} value={t.change1h} />
                    <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11 }}>1h</Text>
                  </View>
                </View>
              }
              symbol={t.symbol}
            />
          )
        })}
      </View>

      <CoingeckoAttribution />
    </Screen>
  )
}
