import { useState } from "react";
import { ImageOff } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

function fileName(url: string) {
  try {
    const u = new URL(url);
    const parts = u.pathname.split("/");
    return decodeURIComponent(parts[parts.length - 1] || url);
  } catch {
    const parts = url.split("/");
    return parts[parts.length - 1] || url;
  }
}

interface Props {
  images: string[];
  /** 缩略图模式：list=带文件名横排，grid=纯缩略图 */
  variant?: "list" | "grid";
  size?: number;
  className?: string;
}

export function EvidenceImages({ images, variant = "grid", size = 48, className }: Props) {
  const [preview, setPreview] = useState<string | null>(null);

  if (!images || images.length === 0) {
    return <span className="text-xs text-muted-foreground/50">无凭证</span>;
  }

  return (
    <>
      <div className={cn(variant === "list" ? "space-y-2" : "flex flex-wrap gap-2", className)}>
        {images.map((url, i) => (
          <button
            key={`${url}-${i}`}
            type="button"
            onClick={() => setPreview(url)}
            className={cn(
              "group flex items-center gap-2 text-left",
              variant === "grid" && "flex-col"
            )}
          >
            <span
              className="flex shrink-0 items-center justify-center overflow-hidden rounded border border-[#333] bg-[#1a1a1a]"
              style={{ width: size, height: size }}
            >
              <img
                src={url}
                alt="凭证"
                loading="lazy"
                className="h-full w-full object-cover transition-opacity group-hover:opacity-80"
                onError={(e) => {
                  const t = e.currentTarget;
                  t.style.display = "none";
                  const fb = t.nextElementSibling as HTMLElement | null;
                  if (fb) fb.style.display = "flex";
                }}
              />
              <span className="hidden h-full w-full items-center justify-center text-muted-foreground/40">
                <ImageOff className="h-4 w-4" />
              </span>
            </span>
            {variant === "list" && (
              <span className="truncate text-xs text-muted-foreground group-hover:text-foreground">
                {fileName(url)}
              </span>
            )}
          </button>
        ))}
      </div>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-3xl border-[#333] bg-[#0e0e0e] p-2">
          {preview && (
            <img src={preview} alt="凭证大图" className="max-h-[80vh] w-full rounded object-contain" />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
