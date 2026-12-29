import { useAppKitNetwork } from '@reown/appkit/react'
import { useQuery } from '@tanstack/react-query'
import { PublicClient } from 'viem'
import { mainnet } from 'viem/chains'
import { usePublicClient } from 'wagmi'
import resolveENSContentHash from '../utils/resolveENSContentHash'

/**
 * Does a lookup for an ENS name to find its contenthash.
 */
export default function useENSContentHash(ensName?: string | null): { loading: boolean; contenthash: string | null } {
    const { chainId } = useAppKitNetwork()
    const onMainnet = chainId === mainnet.id
    const client = usePublicClient({ chainId: mainnet.id }) as PublicClient | undefined
    const { data, isLoading } = useQuery({
        queryKey: ['ensContentHash', ensName],
        queryFn: () => resolveENSContentHash(ensName as string, client as PublicClient),
        enabled: !!ensName && !!client && onMainnet,
        retry: false,
    })

    // a disabled query still returns its cached data
    if (!onMainnet) return { contenthash: null, loading: false }

    return { contenthash: data ?? null, loading: isLoading }
}
