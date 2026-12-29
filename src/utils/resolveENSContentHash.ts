import {
    decodeFunctionResult,
    encodeFunctionData,
    getChainContractAddress,
    namehash,
    parseAbi,
    PublicClient,
    toHex,
} from 'viem'
import { mainnet } from 'viem/chains'
import { normalize, packetToBytes } from 'viem/ens'

const UNIVERSAL_RESOLVER_ABI = parseAbi([
    'function resolveWithGateways(bytes name, bytes data, string[] gateways) view returns (bytes result, address resolver)',
])

const CONTENTHASH_ABI = parseAbi(['function contenthash(bytes32 node) view returns (bytes)'])

// makes viem query the CCIP-Read gateways itself, same as its own ENS actions do
const LOCAL_BATCH_GATEWAY = 'x-batch-gateway:true'

/**
 * Fetches the contenthash of an ENS name on mainnet through the ENS Universal Resolver.
 * viem has no built-in action for the contenthash record.
 * @param ensName to resolve
 * @param client mainnet client to use to fetch the data
 */
export default async function resolveENSContentHash(ensName: string, client: PublicClient): Promise<string | null> {
    const name = normalize(ensName)
    const [result] = await client.readContract({
        address: getChainContractAddress({ chain: mainnet, contract: 'ensUniversalResolver' }),
        abi: UNIVERSAL_RESOLVER_ABI,
        functionName: 'resolveWithGateways',
        args: [
            toHex(packetToBytes(name)),
            encodeFunctionData({ abi: CONTENTHASH_ABI, args: [namehash(name)] }),
            [LOCAL_BATCH_GATEWAY],
        ],
    })
    if (result === '0x') return null

    const contenthash = decodeFunctionResult({ abi: CONTENTHASH_ABI, data: result })
    return contenthash === '0x' ? null : contenthash
}
