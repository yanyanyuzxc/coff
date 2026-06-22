import { useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStoreMap, StoreMapItem } from "@/hooks/use-dashboard";
import { useChinaGeo, useDatavGeo, CHINA_ADCODE } from "@/hooks/use-city-geo";
import { useReverseGeocode } from "@/hooks/use-reverse-geocode";
import { StoreMapCanvas } from "./StoreMapCanvas";
import { MappedStore, normalizeLevel } from "./store-load";

const EMPTY_STORES: StoreMapItem[] = [];
const CHINA_MAP_KEY = `china_${CHINA_ADCODE}`;

export function StoreMap() {
  const { data } = useStoreMap();
  const [selectedCity, setSelectedCity] = useState<string>("all"); // "all" | cityAdcode

  const stores = data?.stores ?? EMPTY_STORES;

  // 离线反查门店所属省/市
  const { annotated, cities } = useReverseGeocode(stores);

  const isAll = selectedCity === "all";

  const visibleStores = useMemo<MappedStore[]>(
    () => (isAll ? annotated : annotated.filter((s) => s.cityAdcode === selectedCity)),
    [annotated, selectedCity, isAll]
  );

  // 底图：全部城市 → 中国省级；选定城市 → 该市区级
  const { data: chinaGeo } = useChinaGeo();
  const { data: cityGeo } = useDatavGeo(isAll ? undefined : selectedCity);

  const geo = isAll ? chinaGeo : cityGeo;
  const mapKey = isAll ? CHINA_MAP_KEY : selectedCity;

  // 表头统计
  const summary = data?.summary ?? {
    highLoadCount: 0, normalCount: 0, lowLoadCount: 0, inactiveCount: 0,
  };
  const activeCount = visibleStores.filter((s) => s.status === "active").length;
  const cityLabel = isAll
    ? "全部城市"
    : cities.find((c) => c.adcode === selectedCity)?.name ?? selectedCity;

  const legendCounts = isAll
    ? summary
    : {
        highLoadCount: visibleStores.filter((s) => s.status === "active" && normalizeLevel(s.loadLevel) === "high").length,
        normalCount: visibleStores.filter((s) => s.status === "active" && normalizeLevel(s.loadLevel) === "normal").length,
        lowLoadCount: visibleStores.filter((s) => s.status === "active" && normalizeLevel(s.loadLevel) === "low").length,
        inactiveCount: visibleStores.filter((s) => s.status !== "active").length,
      };

  return (
    <div className="bg-[#0a0a0a] border border-[#222] rounded-lg p-3 h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
          <span className="text-sm font-medium flex-shrink-0">门店分布地图</span>
          <span className="text-xs text-[#666] truncate">
            · {cityLabel} ({activeCount}/{visibleStores.length})
          </span>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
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
                <SelectItem key={city.adcode} value={city.adcode} className="text-[10px] focus:bg-[#1e1e1e] focus:text-white">
                  {city.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-3 text-[10px] flex-wrap">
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
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage: `
              linear-gradient(to right, rgba(127,0,255,0.04) 1px, transparent 1px),
              linear-gradient(to bottom, rgba(127,0,255,0.04) 1px, transparent 1px)
            `,
            backgroundSize: "50px 50px",
          }}
        />

        {/* ECharts 地图 */}
        {geo && (
          <StoreMapCanvas
            geo={geo}
            mapKey={mapKey}
            stores={visibleStores}
            autoFit={isAll}
          />
        )}

        {/* 加载 / 空态 */}
        {!geo && (
          <div className="absolute inset-0 flex items-center justify-center text-[#444] text-xs pointer-events-none">
            地图加载中…
          </div>
        )}
        {geo && visibleStores.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-[#444] text-xs pointer-events-none">
            暂无门店数据
          </div>
        )}

        <div className="absolute bottom-1 right-2 text-[9px] text-[#444] pointer-events-none">
          数据更新: {new Date().toLocaleTimeString("zh-CN")}
        </div>
      </div>
    </div>
  );
}
