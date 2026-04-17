import { useQuery } from '@tanstack/react-query'

// 行政区划代码（市级）
const CITY_ADCODES: Record<string, string> = {
  '合肥': '340100',
  '上海': '310000',
  '北京': '110000',
  '广州': '440100',
  '深圳': '440300',
  '杭州': '330100',
  '南京': '320100',
  '武汉': '420100',
  '成都': '510100',
  '西安': '610100',
}

// 精简 GeoJSON 类型，仅覆盖行政区划数据中实际出现的结构
export interface GeoPolygon { type: 'Polygon'; coordinates: [number, number][][] }
export interface GeoMultiPolygon { type: 'MultiPolygon'; coordinates: [number, number][][][] }
export type GeoGeometry = GeoPolygon | GeoMultiPolygon
export interface GeoFeature {
  type: 'Feature'
  geometry: GeoGeometry
  properties: { name: string; adcode: string; [k: string]: unknown }
}
export interface FeatureCollection {
  type: 'FeatureCollection'
  features: GeoFeature[]
}

export function useCityGeo(city: string) {
  const adcode = CITY_ADCODES[city]
  return useQuery<FeatureCollection>({
    queryKey: ['geo', city],
    queryFn: async () => {
      const res = await fetch(
        `https://geo.datav.aliyun.com/areas_v3/bound/${adcode}_full.json`
      )
      if (!res.ok) throw new Error(`geo fetch failed: ${res.status}`)
      return res.json()
    },
    enabled: !!adcode,
    staleTime: Infinity,   // 行政边界不会变
    gcTime: Infinity,
    retry: 2,
  })
}
