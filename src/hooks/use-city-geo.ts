import { useQuery } from '@tanstack/react-query'

// ─── GeoJSON 类型（覆盖 datav 行政区划数据实际结构） ──────────────────────────
export interface GeoPolygon { type: 'Polygon'; coordinates: number[][][] }
export interface GeoMultiPolygon { type: 'MultiPolygon'; coordinates: number[][][][] }
export type GeoGeometry = GeoPolygon | GeoMultiPolygon
export interface GeoFeature {
  type: 'Feature'
  geometry: GeoGeometry
  properties: {
    name: string
    adcode: number | string
    center?: [number, number]
    [k: string]: unknown
  }
}
export interface FeatureCollection {
  type: 'FeatureCollection'
  features: GeoFeature[]
}

// 全国行政区划代码
export const CHINA_ADCODE = '100000'

// 直辖市 adcode：省级即市级，反查时直接作为城市，不再下钻
export const MUNICIPALITY_ADCODES = new Set(['110000', '120000', '310000', '500000'])

export function fetchDatavGeo(adcode: string): Promise<FeatureCollection> {
  return fetch(
    `https://geo.datav.aliyun.com/areas_v3/bound/${adcode}_full.json`
  ).then((res) => {
    if (!res.ok) throw new Error(`geo fetch failed: ${adcode} ${res.status}`)
    return res.json()
  })
}

/** 按任意行政区划 adcode 加载 GeoJSON（省 / 市 / 区通用），永久缓存 */
export function useDatavGeo(adcode: string | undefined | null) {
  return useQuery<FeatureCollection>({
    queryKey: ['geo', adcode],
    queryFn: () => fetchDatavGeo(adcode as string),
    enabled: !!adcode,
    staleTime: Infinity, // 行政边界不会变
    gcTime: Infinity,
    retry: 2,
  })
}

/** 全国省级底图（同时复用于门店经纬度 → 省份反查） */
export function useChinaGeo() {
  return useDatavGeo(CHINA_ADCODE)
}
