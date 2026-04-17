import { useQuery } from '@tanstack/react-query'
import request from '@/lib/request'

export type DosStatus = 'meltdown' | 'warning' | 'safe'

export interface StoreDosStat {
  storeId: string
  storeName: string
  dos: number
  status: DosStatus
  bottleneckMaterialId: string | null
  bottleneckMaterialName: string | null
}

export interface DosSnapshotSummary {
  pendingStoreCount: number
  totalMaterialItems: number
  estimatedDeliveryDate: string
}

interface DosSnapshotResponse {
  summary: DosSnapshotSummary
  stores: Array<{
    storeId: string
    storeName: string
    dos: number
    status: string
    bottleneckMaterialId: string | null
    bottleneckMaterialName: string | null
  }>
}

function toDosStatus(dos: number): DosStatus {
  if (dos < 2) return 'meltdown'
  if (dos < 4) return 'warning'
  return 'safe'
}

export function useDosSnapshot(status?: DosStatus) {
  return useQuery({
    queryKey: ['supply', 'dos-snapshot', status],
    queryFn: () =>
      request.get<DosSnapshotResponse>('/supply/dos-snapshot', {
        params: status ? { status } : undefined,
      }),
    select: (data) => ({
      summary: data.summary,
      stores: data.stores.map((s) => ({
        storeId: s.storeId,
        storeName: s.storeName,
        dos: s.dos,
        // 以实际 dos 值重新计算状态，保证与前端阈值定义一致
        status: toDosStatus(s.dos),
        bottleneckMaterialId: s.bottleneckMaterialId ?? null,
        bottleneckMaterialName: s.bottleneckMaterialName ?? null,
      })) as StoreDosStat[],
    }),
  })
}
