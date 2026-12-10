import { useQuery } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { getWalletHoldings } from '@/features/guard/api'

// Holdings of the connected wallet, priced by Coingecko API onchain wallet balances.
export function useHoldings() {
  const { account } = useMobileWallet()
  const owner = account?.address ? String(account.address) : null
  const query = useQuery({
    enabled: Boolean(owner),
    queryFn: () => getWalletHoldings(owner as string),
    queryKey: ['holdings', owner],
    staleTime: 30_000,
  })
  return { ...query, owner }
}
