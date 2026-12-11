import Ionicons from '@expo/vector-icons/Ionicons'
import { useStore } from '@nanostores/react'
import { useQuery } from '@tanstack/react-query'
import * as Clipboard from 'expo-clipboard'
import * as Haptics from 'expo-haptics'
import { router, useFocusEffect } from 'expo-router'
import { useCallback, useState } from 'react'
import { Text, TextInput, View } from 'react-native'

import { C, F } from '@/features/brand/theme'
import { Body, Btn, Display, Label, Surface } from '@/features/brand/ui'
import { extractAddress, getTrending } from '@/features/guard/api'
import { TokenRow } from '@/features/guard/rows'
import { $recents } from '@/features/guard/store'
import { BrandHeader, Screen } from '@/features/guard/screen'
import { Change, CoingeckoAttribution, LevelPill, shortAddress } from '@/features/guard/ui'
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
  const trending = useQuery({ queryFn: getTrending, queryKey: ['trending'], staleTime: 60_000 })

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

  const pasteAndCheck = async () => {
    const s = await Clipboard.getStringAsync().catch(() => '')
    const address = extractAddress(s)
    if (address) {
      void Haptics.selectionAsync().catch(() => undefined)
      openToken(address)
    } else {
      setNote('No contract on your clipboard. Copy one, or type it below.')
    }
  }

  const submit = () => {
    const address = extractAddress(text)
    if (!address) {
      setNote('That is not a Solana contract or token link.')
      return
    }
    setNote(null)
    setText('')
    openToken(address)
  }

  return (
    <Screen>
      <BrandHeader />

      <View style={{ gap: 10, paddingTop: 6 }}>
        <Display style={{ fontSize: 40, lineHeight: 44 }}>Check before{'\n'}you buy.</Display>
        <Body>Any Solana contract or token link. Tailguard reads the contract, pools and holders in seconds.</Body>
      </View>

      <Surface tint={C.lime}>
        {clip ? (
          <>
            <Label style={{ color: C.lime }}>On your clipboard</Label>
            <Text style={{ color: C.text, fontFamily: F.display, fontSize: 26, letterSpacing: -0.5 }}>
              {shortAddress(clip.address)}
            </Text>
            <Body style={{ marginTop: -6 }}>From a {clip.source}. One tap to read it.</Body>
            <Btn icon={<Ionicons color={C.limeInk} name="scan" size={18} />} onPress={() => openToken(clip.address)}>
              Check this token
            </Btn>
          </>
        ) : (
          <>
            <Label style={{ color: C.lime }}>Paste to check</Label>
            <Body style={{ color: C.text }}>Copy a contract or a pump.fun, Dexscreener, Jupiter or X link, then tap once.</Body>
            <Btn icon={<Ionicons color={C.limeInk} name="clipboard" size={18} />} onPress={() => void pasteAndCheck()}>
              Paste and check
            </Btn>
          </>
        )}
      </Surface>

      <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12, paddingHorizontal: 4 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: C.surface,
            borderColor: C.hairlineHi,
            borderRadius: 12,
            borderWidth: 1,
            height: 40,
            justifyContent: 'center',
            width: 40,
          }}
        >
          <Ionicons color={C.lime} name="share-outline" size={19} />
        </View>
        <Body style={{ flex: 1, fontSize: 13.5, lineHeight: 19 }}>
          Or share it. In Telegram, X or your browser, tap <Text style={{ color: C.text, fontFamily: F.display }}>Share</Text> on a
          token link and pick <Text style={{ color: C.text, fontFamily: F.display }}>Tailguard</Text>.
        </Body>
      </View>

      <View style={{ gap: 8 }}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: C.ink2,
            borderColor: C.hairline,
            borderRadius: 16,
            borderWidth: 1,
            flexDirection: 'row',
            gap: 10,
            paddingHorizontal: 14,
          }}
        >
          <Ionicons color={C.faint} name="search" size={17} />
          <TextInput
            autoCapitalize="none"
            autoCorrect={false}
            onChangeText={(v) => {
              setText(v)
              setNote(null)
            }}
            onSubmitEditing={submit}
            placeholder="Or type a contract address"
            placeholderTextColor={C.faint}
            returnKeyType="search"
            selectionColor={C.lime}
            style={{ color: C.text, flex: 1, fontFamily: F.body, fontSize: 15, paddingVertical: 14 }}
            value={text}
          />
        </View>
        {note ? <Text style={{ color: C.caution, fontFamily: F.body, fontSize: 13 }}>{note}</Text> : null}
      </View>

      {recents.length ? (
        <View style={{ gap: 10 }}>
          <Label>Your checks</Label>
          {recents.slice(0, 6).map((r) => (
            <TokenRow
              imageUrl={r.imageUrl}
              key={r.address}
              name={r.name}
              onPress={() => openToken(r.address)}
              right={<LevelPill level={r.level} />}
              symbol={r.symbol}
            />
          ))}
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Label>Trending on Solana this hour</Label>
        {trending.isLoading ? <Body>Loading...</Body> : null}
        {trending.error ? <Body style={{ color: C.danger }}>{(trending.error as Error).message}</Body> : null}
        {(trending.data ?? []).slice(0, 8).map((t) => (
          <TokenRow
            imageUrl={t.imageUrl}
            key={t.address}
            name={`Pool ${usd(t.liquidityUsd)}`}
            onPress={() => openToken(t.address)}
            right={
              <View style={{ alignItems: 'flex-end' }}>
                <Change value={t.change1h} size={14} />
                <Text style={{ color: C.faint, fontFamily: F.body, fontSize: 11 }}>1h</Text>
              </View>
            }
            symbol={t.symbol}
          />
        ))}
      </View>

      <CoingeckoAttribution />
    </Screen>
  )
}
