import { getBase58Decoder, getTransactionDecoder } from '@solana/kit'
import { useMutation } from '@tanstack/react-query'
import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { useAppCluster } from '@/features/cluster/data-access/cluster-provider'
import { buildExitTransaction, type ExitQuote } from '@/features/guard/jupiter'

// Sell into USDC: Jupiter builds the swap for this wallet, the wallet signs and sends it over Mobile Wallet Adapter.
export function useExitToUsdc() {
  const { account, signAndSendTransaction } = useMobileWallet()
  const { client } = useAppCluster()

  return useMutation({
    mutationFn: async (quote: ExitQuote) => {
      if (!account) throw new Error('Connect a wallet first.')
      const bytes = await buildExitTransaction(quote, account.address)
      const transaction = getTransactionDecoder().decode(bytes)
      const { context } = await client.rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
      const result = (await signAndSendTransaction(transaction, context.slot)) as unknown
      if (typeof result === 'string') return result
      if (result instanceof Uint8Array) return getBase58Decoder().decode(result)
      if (Array.isArray(result) && result[0] instanceof Uint8Array) return getBase58Decoder().decode(result[0])
      throw new Error('The wallet did not return a signature.')
    },
  })
}
