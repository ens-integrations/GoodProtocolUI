/* eslint-env jest, es2021 */

import React, { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import useENSContentHash from './useENSContentHash'
import useENSName from './useENSName'

const mockReadName = jest.fn()
const mockReadContentHash = jest.fn()
const mockUseQuery = useQuery
let mockChainId: number

jest.mock('@reown/appkit/react', () => ({ useAppKitNetwork: () => ({ chainId: mockChainId }) }))
jest.mock('../utils', () => ({ isAddress: (value: string) => value }))
jest.mock('../utils/resolveENSContentHash', () => ({ __esModule: true, default: () => mockReadContentHash() }))
// viem/chains needs a TextEncoder on import, which jsdom does not have
jest.mock('viem/chains', () => ({ mainnet: { id: 1 } }))
// wagmi is published as ES modules only; its useEnsName is a react-query query like this one
jest.mock('wagmi', () => ({
    usePublicClient: () => ({}),
    useEnsName: ({ address, query }: any) =>
        mockUseQuery({ queryKey: ['ensName', address], queryFn: () => mockReadName(), ...query }),
}))

describe('ENS hooks', () => {
    let root: Root
    let queryClient: QueryClient
    let latest: { name: ReturnType<typeof useENSName>; hash: ReturnType<typeof useENSContentHash> }

    function View() {
        latest = {
            name: useENSName('0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045'),
            hash: useENSContentHash('vitalik.eth'),
        }
        return null
    }

    async function renderOn(chainId: number) {
        mockChainId = chainId
        await act(async () => {
            root.render(React.createElement(QueryClientProvider, { client: queryClient }, React.createElement(View)))
        })
        await act(async () => {
            await new Promise((resolve) => setTimeout(resolve, 10))
        })
    }

    beforeEach(() => {
        ;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
        mockReadName.mockReset().mockResolvedValue('vitalik.eth')
        mockReadContentHash.mockReset().mockResolvedValue('0xe301')
        queryClient = new QueryClient()
        root = createRoot(document.createElement('div'))
    })

    afterEach(() => {
        act(() => root.unmount())
        queryClient.clear()
        delete (globalThis as any).IS_REACT_ACT_ENVIRONMENT
    })

    it('does not look anything up while the wallet is on another network', async () => {
        await renderOn(42220)
        expect(latest.name).toEqual({ ENSName: null, loading: false })
        expect(latest.hash).toEqual({ contenthash: null, loading: false })
        expect(mockReadName).not.toHaveBeenCalled()
        expect(mockReadContentHash).not.toHaveBeenCalled()
    })

    it('clears the results when the wallet leaves mainnet', async () => {
        await renderOn(1)
        expect(latest.name).toEqual({ ENSName: 'vitalik.eth', loading: false })
        expect(latest.hash).toEqual({ contenthash: '0xe301', loading: false })

        await renderOn(42220)
        expect(latest.name).toEqual({ ENSName: null, loading: false })
        expect(latest.hash).toEqual({ contenthash: null, loading: false })
    })
})
