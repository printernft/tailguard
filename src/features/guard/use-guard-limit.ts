import type { Address } from '@solana/kit'
import { useQuery } from '@tanstack/react-query'
import { hasSeekerGenesisToken } from '@solana-mobile/skr-genesis-token'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { FREE_GUARD_LIMIT } from '@/features/guard/store'
import { mainnetRpc } from '@/features/wallet/data-access/mainnet-rpc'

// Seeker perk: a wallet holding the Seeker Genesis Token can guard any number of tokens.
export function useGuardLimit() {
  const { account } = useMobileWallet()
  const address = account?.address as Address | undefined
  const genesis = useQuery({
    enabled: Boolean(address),
    queryFn: () => hasSeekerGenesisToken(mainnetRpc, address as Address),
    queryKey: ['has-seeker-genesis-token', address],
    staleTime: 60 * 60 * 1000,
  })
  const isSeeker = genesis.data === true
  return { isSeeker, limit: isSeeker ? Number.POSITIVE_INFINITY : FREE_GUARD_LIMIT }
}
