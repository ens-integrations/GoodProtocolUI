import { useAppKitNetwork } from '@reown/appkit/react'
import { Address } from 'viem'
import { mainnet } from 'viem/chains'
import { useEnsName } from 'wagmi'
import { isAddress } from '../utils'

/**
 * Does a reverse lookup for an address to find its ENS name.
 * Note this is not the same as looking up an ENS name to find an address.
 */
export default function useENSName(address?: string): { ENSName: string | null; loading: boolean } {
    const { chainId } = useAppKitNetwork()
    const onMainnet = chainId === mainnet.id
    const { data, isLoading } = useEnsName({
        address: (isAddress(address) || undefined) as Address | undefined,
        chainId: mainnet.id,
        query: { enabled: onMainnet },
    })

    // a disabled query still returns its cached data
    if (!onMainnet) return { ENSName: null, loading: false }

    return { ENSName: data ?? null, loading: isLoading }
}
