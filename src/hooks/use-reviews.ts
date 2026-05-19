import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import request from "@/lib/request";

// ─── 评价统计 ────────────────────────────────────────────────
export interface ReviewStats {
  avgRating: number;
  positiveRatio: number;
  totalReviews: number;
  distribution: { star: number; count: number; ratio: number }[];
}

export function useReviewStats() {
  return useQuery<ReviewStats>({
    queryKey: ["reviews", "stats"],
    queryFn: () => request.get("/reviews/stats"),
  });
}

// ─── 差评列表 ────────────────────────────────────────────────
export interface NegativeReview {
  id: string;
  rating: number;
  comment: string;
  customerName: string;
  createdAt: string;
  storeId: string;
  storeName: string;
}

export function useNegativeReviews() {
  return useQuery<NegativeReview[]>({
    queryKey: ["reviews", "negative"],
    queryFn: () => request.get("/reviews"),
  });
}

// ─── 标记差评已处理 ─────────────────────────────────────────
export function useMarkReviewReviewed() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ratingId: string) =>
      request.post<void>(`/reviews/${ratingId}/mark-reviewed`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard", "alerts"] });
      queryClient.invalidateQueries({ queryKey: ["reviews", "negative"] });
      queryClient.invalidateQueries({ queryKey: ["reviews", "stats"] });
    },
  });
}
