import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import {
  useChinaGeo,
  fetchDatavGeo,
  MUNICIPALITY_ADCODES,
  FeatureCollection,
  GeoFeature,
  GeoGeometry,
} from './use-city-geo'

// ─── 离线点在多边形内判定（射线法，支持 Polygon / MultiPolygon + 孔洞） ──────────

function pointInRing(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1]
    const xj = ring[j][0], yj = ring[j][1]
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    if (intersect) inside = !inside
  }
  return inside
}

function pointInGeometry(lng: number, lat: number, geom: GeoGeometry): boolean {
  const polygons = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates
  for (const poly of polygons) {
    const outer = poly[0]
    if (!pointInRing(lng, lat, outer)) continue
    let inHole = false
    for (let h = 1; h < poly.length; h++) {
      if (pointInRing(lng, lat, poly[h])) { inHole = true; break }
    }
    if (!inHole) return true
  }
  return false
}

function findFeature(lng: number, lat: number, features: GeoFeature[]): GeoFeature | null {
  for (const f of features) {
    if (pointInGeometry(lng, lat, f.geometry)) return f
  }
  return null
}

// ─── 反查 hook ───────────────────────────────────────────────────────────────

export interface GeoPoint { longitude: number; latitude: number }

export interface ReverseGeo {
  provinceName?: string
  provinceAdcode?: string
  cityName?: string
  cityAdcode?: string
}

export interface CityOption { name: string; adcode: string }

export interface ReverseGeocodeResult<T> {
  annotated: (T & ReverseGeo)[]
  cities: CityOption[]
  loading: boolean
}

/**
 * 门店经纬度 → 省/市 离线反查。
 * 1. 全国省界做 point-in-polygon 命中省份
 * 2. 对出现门店的省份按需加载其市级 GeoJSON，再命中地级市
 * 3. 直辖市省级即市级，直接采用，不下钻
 */
export function useReverseGeocode<T extends GeoPoint>(
  points: T[]
): ReverseGeocodeResult<T> {
  const { data: chinaGeo } = useChinaGeo()

  // Step 1: 点 → 省份 feature（按下标缓存）
  const provinceFeatures = useMemo(() => {
    if (!chinaGeo) return points.map(() => null as GeoFeature | null)
    return points.map((p) => findFeature(p.longitude, p.latitude, chinaGeo.features))
  }, [chinaGeo, points])

  // 出现门店、且需要下钻到市级的省份（排除直辖市）
  const drillProvinceAdcodes = useMemo(() => {
    const set = new Set<string>()
    for (const f of provinceFeatures) {
      if (!f) continue
      const code = String(f.properties.adcode)
      if (!MUNICIPALITY_ADCODES.has(code)) set.add(code)
    }
    return Array.from(set)
  }, [provinceFeatures])

  // Step 2: 并行加载各省的市级 GeoJSON（永久缓存）
  const provinceQueries = useQueries({
    queries: drillProvinceAdcodes.map((code) => ({
      queryKey: ['geo', code],
      queryFn: () => fetchDatavGeo(code),
      staleTime: Infinity,
      gcTime: Infinity,
      retry: 2,
    })),
  })

  const provinceCityGeo = useMemo(() => {
    const m = new Map<string, FeatureCollection>()
    drillProvinceAdcodes.forEach((code, i) => {
      const data = provinceQueries[i]?.data
      if (data) m.set(code, data)
    })
    return m
  }, [drillProvinceAdcodes, provinceQueries])

  // Step 3: 点 → 市
  const annotated = useMemo(() => {
    return points.map((p, i) => {
      const prov = provinceFeatures[i]
      const result: ReverseGeo = {}
      if (prov) {
        const provAdcode = String(prov.properties.adcode)
        result.provinceName = String(prov.properties.name)
        result.provinceAdcode = provAdcode

        if (MUNICIPALITY_ADCODES.has(provAdcode)) {
          // 直辖市：省级即市级
          result.cityName = result.provinceName
          result.cityAdcode = provAdcode
        } else {
          const cityGeo = provinceCityGeo.get(provAdcode)
          if (cityGeo) {
            const city = findFeature(p.longitude, p.latitude, cityGeo.features)
            if (city) {
              result.cityName = String(city.properties.name)
              result.cityAdcode = String(city.properties.adcode)
            }
          }
        }
      }
      return { ...p, ...result }
    })
  }, [points, provinceFeatures, provinceCityGeo])

  // 实际命中的城市列表（用于下拉），按名称排序
  const cities = useMemo(() => {
    const map = new Map<string, string>() // adcode → name
    for (const a of annotated) {
      if (a.cityAdcode && a.cityName) map.set(a.cityAdcode, a.cityName)
    }
    return Array.from(map, ([adcode, name]) => ({ adcode, name })).sort((a, b) =>
      a.name.localeCompare(b.name, 'zh')
    )
  }, [annotated])

  const loading = !chinaGeo || provinceQueries.some((q) => q.isLoading)

  return { annotated, cities, loading }
}
