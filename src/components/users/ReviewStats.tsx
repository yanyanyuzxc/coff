import { Star, ThumbsUp, ThumbsDown, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReviewStats, useNegativeReviews } from "@/hooks/use-reviews";

export function ReviewStatsPanel() {
  const { data, isLoading } = useReviewStats();

  if (isLoading) {
    return (
      <div className="bg-[#121212] border border-[#333] rounded-xl p-4 flex flex-col items-center justify-center h-full">
        <Loader2 className="w-6 h-6 text-[#6B7280] animate-spin" />
      </div>
    );
  }

  if (!data || data.totalReviews === 0) {
    return (
      <div className="bg-[#121212] border border-[#333] rounded-xl p-4 flex flex-col items-center justify-center h-full">
        <Inbox className="w-8 h-8 text-[#6B7280] mb-2" />
        <span className="text-xs text-[#6B7280]">暂无评价数据</span>
      </div>
    );
  }

  const { avgRating, positiveRatio, totalReviews, distribution } = data;
  const buckets = [5, 4, 3, 2, 1].map((star) => {
    const found = distribution.find((d) => d.star === star);
    return { rating: star, count: found?.count ?? 0, pct: found ? found.ratio * 100 : 0 };
  });

  return (
    <div className="bg-[#121212] border border-[#333] rounded-xl p-4 flex flex-col h-full">
      <h3 className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <ThumbsUp className="w-3 h-3" /> 用户评价统计
      </h3>

      {/* Summary row */}
      <div className="flex items-center gap-4 mb-3 pb-3 border-b border-[#333]">
        <div className="text-center">
          <p className="font-mono text-3xl font-black text-white tabular-nums">{avgRating.toFixed(1)}</p>
          <div className="flex items-center justify-center gap-0.5 mt-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className={cn("w-3 h-3", s <= Math.round(avgRating) ? "fill-yellow-400 text-yellow-400" : "text-[#333]")} />
            ))}
          </div>
          <p className="text-[9px] text-[#6B7280] mt-0.5">平均评分</p>
        </div>
        <div className="h-10 w-px bg-[#333]" />
        <div className="text-center">
          <p className="font-mono text-xl font-bold text-white tabular-nums">{Math.round(positiveRatio * 100)}%</p>
          <p className="text-[9px] text-[#6B7280]">好评率</p>
        </div>
        <div className="h-10 w-px bg-[#333]" />
        <div className="text-center">
          <p className="font-mono text-xl font-bold text-white tabular-nums">{totalReviews.toLocaleString()}</p>
          <p className="text-[9px] text-[#6B7280]">总评价</p>
        </div>
      </div>

      {/* Rating distribution */}
      <div className="flex-1 space-y-1.5">
        {buckets.map((b) => (
          <div key={b.rating} className="flex items-center gap-2 text-xs">
            <span className="font-mono text-[#9CA3AF] w-8 text-right">{b.rating}星</span>
            <div className="flex-1 h-2 bg-[#1F1F23] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${b.pct}%`,
                  backgroundColor: b.rating >= 4 ? "#22c55e" : b.rating === 3 ? "#f59e0b" : "#ef4444",
                }}
              />
            </div>
            <span className="font-mono text-[#6B7280] w-10 text-right tabular-nums">{b.pct.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NegativeReviewList() {
  const { data: reviews = [], isLoading } = useNegativeReviews();

  return (
    <div className="bg-[#121212] border border-[#333] rounded-xl p-4 flex flex-col h-full">
      <h3 className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <ThumbsDown className="w-3 h-3 text-[#ef4444]" /> 差评列表
        {reviews.length > 0 && (
          <span className="ml-auto font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#ef4444]/10 text-[#ef4444]">
            {reviews.length}
          </span>
        )}
      </h3>

      {isLoading ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-6 h-6 text-[#6B7280] animate-spin" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center">
          <Inbox className="w-8 h-8 text-[#6B7280] mb-2" />
          <span className="text-xs text-[#6B7280]">暂无差评</span>
        </div>
      ) : (
        <div className="flex-1 space-y-2 overflow-y-auto pr-1">
          {reviews.map((r) => (
            <div key={r.id} className="p-2.5 rounded-lg bg-[#0a0a0a] border border-[#222] hover:border-[#ef4444]/30 transition-colors">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-white font-medium">{r.customerName || "匿名"}</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={cn("w-2.5 h-2.5", s <= r.rating ? "fill-[#ef4444] text-[#ef4444]" : "text-[#333]")} />
                    ))}
                  </div>
                </div>
                <span className="text-[9px] text-[#6B7280] font-mono">
                  {new Date(r.createdAt).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" })}
                </span>
              </div>
              <p className="text-xs text-[#9CA3AF] line-clamp-2 mb-1">{r.comment || "无评论内容"}</p>
              <span className="text-[9px] text-[#6B7280]">📍 {r.storeName}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
