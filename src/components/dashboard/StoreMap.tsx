import { useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStoreMap, StoreMapItem } from "@/hooks/use-dashboard";
import {
  useCityGeo,
  FeatureCollection,
  GeoGeometry,
} from "@/hooks/use-city-geo";

// ─── 城市中心坐标表 ───────────────────────────────────────────────────────────

interface CityDef {
  name: string;
  centerLng: number;
  centerLat: number;
}

const CITY_DEFS: CityDef[] = [
  { name: "合肥", centerLng: 117.27, centerLat: 31.86 },
  { name: "上海", centerLng: 121.47, centerLat: 31.23 },
  { name: "北京", centerLng: 116.40, centerLat: 39.90 },
  { name: "广州", centerLng: 113.27, centerLat: 23.13 },
  { name: "深圳", centerLng: 114.06, centerLat: 22.54 },
  { name: "杭州", centerLng: 120.15, centerLat: 30.28 },
  { name: "南京", centerLng: 118.80, centerLat: 32.06 },
  { name: "武汉", centerLng: 114.31, centerLat: 30.52 },
  { name: "成都", centerLng: 104.07, centerLat: 30.67 },
  { name: "西安", centerLng: 108.95, centerLat: 34.27 },
];

function inferCity(lng: number, lat: number): string {
  let best = CITY_DEFS[0];
  let bestDist = (lng - best.centerLng) ** 2 + (lat - best.centerLat) ** 2;
  for (let i = 1; i < CITY_DEFS.length; i++) {
    const d = (lng - CITY_DEFS[i].centerLng) ** 2 + (lat - CITY_DEFS[i].centerLat) ** 2;
    if (d < bestDist) { bestDist = d; best = CITY_DEFS[i]; }
  }
  return best.name;
}

// ─── 边界框 ──────────────────────────────────────────────────────────────────

interface Bounds {
  minLng: number; maxLng: number;
  minLat: number; maxLat: number;
}

const STORE_PAD = 0.20;

function calcStoreBounds(stores: StoreMapItem[]): Bounds | null {
  if (stores.length === 0) return null;
  let minLng = stores[0].longitude, maxLng = stores[0].longitude;
  let minLat = stores[0].latitude,  maxLat = stores[0].latitude;
  for (const s of stores) {
    if (s.longitude < minLng) minLng = s.longitude;
    if (s.longitude > maxLng) maxLng = s.longitude;
    if (s.latitude  < minLat) minLat = s.latitude;
    if (s.latitude  > maxLat) maxLat = s.latitude;
  }
  const lngSpan = Math.max(maxLng - minLng, 0.05);
  const latSpan = Math.max(maxLat - minLat, 0.05);
  return {
    minLng: minLng - lngSpan * STORE_PAD,
    maxLng: maxLng + lngSpan * STORE_PAD,
    minLat: minLat - latSpan * STORE_PAD,
    maxLat: maxLat + latSpan * STORE_PAD,
  };
}

function calcGeoBounds(geo: FeatureCollection): Bounds | null {
  let minLng = Infinity, maxLng = -Infinity;
  let minLat = Infinity, maxLat = -Infinity;

  function walk(coords: unknown) {
    if (!Array.isArray(coords)) return;
    if (typeof coords[0] === "number") {
      const [lng, lat] = coords as [number, number];
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    } else {
      coords.forEach(walk);
    }
  }

  geo.features.forEach((f) => walk(f.geometry.coordinates));
  if (!isFinite(minLng)) return null;

  const pad = 0.04;
  const lngSpan = maxLng - minLng;
  const latSpan = maxLat - minLat;
  return {
    minLng: minLng - lngSpan * pad,
    maxLng: maxLng + lngSpan * pad,
    minLat: minLat - latSpan * pad,
    maxLat: maxLat + latSpan * pad,
  };
}

function coordToPercent(lng: number, lat: number, bounds: Bounds) {
  const x = ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100;
  const y = ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * 100;
  return { x: Math.max(2, Math.min(98, x)), y: Math.max(2, Math.min(98, y)) };
}

// ─── GeoJSON → SVG path ───────────────────────────────────────────────────────

function ringToD(ring: [number, number][], bounds: Bounds): string {
  return (
    ring
      .map(([lng, lat], i) => {
        const { x, y } = coordToPercent(lng, lat, bounds);
        return `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
      })
      .join(" ") + " Z"
  );
}

function geometryToD(geom: GeoGeometry, bounds: Bounds): string {
  if (geom.type === "Polygon") {
    return geom.coordinates.map((ring) => ringToD(ring, bounds)).join(" ");
  }
  return geom.coordinates
    .flatMap((polygon) => polygon.map((ring) => ringToD(ring, bounds)))
    .join(" ");
}

// ─── 城市地图层 ───────────────────────────────────────────────────────────────

interface CityMapLayerProps {
  geo: FeatureCollection;
  bounds: Bounds;
}

function CityMapLayer({ geo, bounds }: CityMapLayerProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 w-full h-full pointer-events-none"
      preserveAspectRatio="none"
    >
      {geo.features.map((feature) => {
        const d = geometryToD(feature.geometry, bounds);
        return (
          <path
            key={feature.properties.adcode}
            d={d}
            fill="hsl(270,60%,18%)"
            fillOpacity={0.06}
            stroke="hsl(270,55%,40%)"
            strokeWidth="0.25"
            strokeOpacity={0.35}
          />
        );
      })}
    </svg>
  );
}

// ─── 负载色 ──────────────────────────────────────────────────────────────────

type LoadLevel = "low" | "normal" | "high";

function getLoadMeta(level: LoadLevel) {
  switch (level) {
    case "high":   return { color: "#FF2D2D", label: "高负载" };
    case "normal": return { color: "#7F00FF", label: "正常" };
    case "low":    return { color: "#0D7377", label: "低负载" };
  }
}

function normalizeLevel(raw: string): LoadLevel {
  const l = raw.toLowerCase();
  if (l === "high")   return "high";
  if (l === "normal") return "normal";
  return "low";
}

// ─── StoreNode ────────────────────────────────────────────────────────────────

interface StoreNodeProps {
  store: StoreMapItem;
  bounds: Bounds;
}

function StoreNode({ store, bounds }: StoreNodeProps) {
  const isActive = store.status === "active";
  const { x, y } = coordToPercent(store.longitude, store.latitude, bounds);

  if (!isActive) {
    return (
      <HoverCard openDelay={0} closeDelay={100}>
        <HoverCardTrigger asChild>
          <div
            className="absolute cursor-pointer"
            style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)" }}
          >
            <div className="rounded-[1px]" style={{ width: 4, height: 4, backgroundColor: "#555", opacity: 0.25 }} />
          </div>
        </HoverCardTrigger>
        <HoverCardContent
          side="top" sideOffset={6}
          className="w-44 border-none p-2.5"
          style={{ backgroundColor: "rgba(20,20,25,0.85)", backdropFilter: "blur(8px)" }}
        >
          <p className="text-xs text-muted-foreground truncate">{store.name}</p>
          <p className="text-[10px] text-muted-foreground/60 mt-0.5">离线</p>
        </HoverCardContent>
      </HoverCard>
    );
  }

  const level = normalizeLevel(store.loadLevel);
  const { color, label } = getLoadMeta(level);
  const breathDuration = level === "high" ? "1.2s" : level === "normal" ? "2.4s" : "3.6s";

  return (
    <HoverCard openDelay={0} closeDelay={100}>
      <HoverCardTrigger asChild>
        <div
          className="absolute cursor-pointer"
          style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)" }}
        >
          <span
            className="absolute rounded-full animate-pulse-glow"
            style={{
              width: 12, height: 12,
              top: "50%", left: "50%",
              transform: "translate(-50%,-50%)",
              backgroundColor: color,
              opacity: 0.35,
              animationDuration: breathDuration,
            }}
          />
          <div
            className="relative rounded-full"
            style={{
              width: 6, height: 6,
              backgroundColor: color,
              boxShadow: `0 0 6px ${color}, 0 0 2px ${color}`,
            }}
          />
        </div>
      </HoverCardTrigger>
      <HoverCardContent
        side="top" sideOffset={6}
        className="w-52 border-none p-3"
        style={{ backgroundColor: "rgba(15,15,20,0.88)", backdropFilter: "blur(10px)" }}
      >
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-white truncate">{store.name}</p>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
            <span className="text-muted-foreground">{label}</span>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 pt-0.5">
            <span className="text-[10px] text-muted-foreground/60">当前排队</span>
            <span className="text-[10px] font-mono tabular-nums text-right text-muted-foreground">
              {store.currentOrderCount} 单
            </span>
            <span className="text-[10px] text-muted-foreground/60">今日出单</span>
            <span className="text-[10px] font-mono tabular-nums text-right text-muted-foreground">
              {store.todayOrderCount != null ? `${store.todayOrderCount} 单` : "—"}
            </span>
          </div>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
}

// ─── StoreMap ─────────────────────────────────────────────────────────────────

export function StoreMap() {
  const { data } = useStoreMap();
  const [selectedCity, setSelectedCity] = useState<string>("all");

  const storesWithCity = useMemo(
    () => (data?.stores ?? []).map((s) => ({ ...s, city: inferCity(s.longitude, s.latitude) })),
    [data?.stores]
  );

  const cities = useMemo(() => {
    const set = new Set(storesWithCity.map((s) => s.city!));
    return Array.from(set).sort();
  }, [storesWithCity]);

  const visibleStores = useMemo(
    () => selectedCity === "all" ? storesWithCity : storesWithCity.filter((s) => s.city === selectedCity),
    [storesWithCity, selectedCity]
  );

  // 只在选中具体城市时拉 GeoJSON
  const { data: geoData } = useCityGeo(selectedCity === "all" ? "" : selectedCity);

  // calcGeoBounds 只依赖 geoData，不随城市过滤器重算
  const geoBounds = useMemo(() => (geoData ? calcGeoBounds(geoData) : null), [geoData]);

  // 最终边界框：有 GeoJSON 时用城市实际范围，否则用门店坐标范围
  const bounds = useMemo(
    () => geoBounds ?? calcStoreBounds(visibleStores),
    [geoBounds, visibleStores]
  );

  const summary = data?.summary ?? { highLoadCount: 0, normalCount: 0, lowLoadCount: 0, inactiveCount: 0 };
  const activeCount = visibleStores.filter((s) => s.status === "active").length;
  const cityLabel = selectedCity === "all" ? "全部城市" : selectedCity;

  // When a specific city is selected, compute legend counts from visible stores
  const legendCounts = selectedCity === "all"
    ? { highLoadCount: summary.highLoadCount, normalCount: summary.normalCount, lowLoadCount: summary.lowLoadCount, inactiveCount: summary.inactiveCount }
    : {
        highLoadCount: visibleStores.filter((s) => s.status === "active" && normalizeLevel(s.loadLevel) === "high").length,
        normalCount: visibleStores.filter((s) => s.status === "active" && normalizeLevel(s.loadLevel) === "normal").length,
        lowLoadCount: visibleStores.filter((s) => s.status === "active" && normalizeLevel(s.loadLevel) === "low").length,
        inactiveCount: visibleStores.filter((s) => s.status !== "active").length,
      };

  return (
    <div className="bg-[#0a0a0a] border border-[#222] rounded-lg p-3 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">门店分布地图</span>
          <span className="text-xs text-[#666]">
            · {cityLabel} ({activeCount}/{visibleStores.length})
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Select value={selectedCity} onValueChange={setSelectedCity}>
            <SelectTrigger
              className={cn(
                "h-5 text-[10px] px-1.5 gap-1 border-[#333] bg-transparent text-[#888]",
                "hover:border-[#555] hover:text-[#aaa] focus:ring-0 focus:ring-offset-0 w-auto min-w-[64px]"
              )}
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-[#111] border-[#333] text-[#aaa] text-[10px]">
              <SelectItem value="all" className="text-[10px] focus:bg-[#1e1e1e] focus:text-white">全部城市</SelectItem>
              {cities.map((city) => (
                <SelectItem key={city} value={city} className="text-[10px] focus:bg-[#1e1e1e] focus:text-white">
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-3 text-[10px]">
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#FF2D2D" }} />
              <span className="text-[#666]">高负载({legendCounts.highLoadCount})</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#7F00FF" }} />
              <span className="text-[#666]">正常({legendCounts.normalCount})</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "#0D7377" }} />
              <span className="text-[#666]">低负载({legendCounts.lowLoadCount})</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-1.5 h-1.5 rounded-[1px]" style={{ backgroundColor: "#555", opacity: 0.3 }} />
              <span className="text-[#666]">离线({legendCounts.inactiveCount})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="flex-1 relative rounded-lg overflow-hidden" style={{ backgroundColor: "#060608" }}>
        {/* 网格底纹 */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(127,0,255,0.04) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(127,0,255,0.04) 1px, transparent 1px)
            `,
            backgroundSize: "50px 50px",
          }}
        />

        {/* 城市区级地图（选定城市时显示） */}
        {geoData && bounds && (
          <CityMapLayer geo={geoData} bounds={bounds} />
        )}

        {/* 无数据占位 */}
        {visibleStores.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-[#444] text-xs">
            暂无门店数据
          </div>
        )}

        {/* 门店圆点 */}
        {bounds && visibleStores.map((store) => (
          <StoreNode key={store.id} store={store} bounds={bounds} />
        ))}

        <div className="absolute bottom-1 right-2 text-[9px] text-[#444]">
          数据更新: {new Date().toLocaleTimeString("zh-CN")}
        </div>
      </div>
    </div>
  );
}
