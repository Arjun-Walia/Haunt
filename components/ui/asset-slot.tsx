import Image from "next/image";
import { ASSETS, type AssetKey } from "@/lib/assets";

type Props = {
  asset: AssetKey;
  isAvailable: boolean;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

/** Renders the illustration when its file exists, or a labelled, on-brand placeholder. */
export function AssetSlot({ asset, isAvailable, className = "", sizes = "50vw", priority = false }: Props) {
  const spec = ASSETS[asset];
  if (isAvailable) {
    return (
      <Image
        src={spec.src}
        alt={spec.alt}
        width={spec.width}
        height={spec.height}
        sizes={sizes}
        priority={priority}
        className={`h-full w-full object-contain ${className}`}
        draggable={false}
      />
    );
  }
  return (
    <div className={`asset-slot ${className}`} style={{ aspectRatio: `${spec.width} / ${spec.height}` }} role="img" aria-label={spec.alt}>
      <div className="max-w-[85%] space-y-2 p-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-accent">asset · {spec.key}</p>
        <p className="font-serif text-[15px] italic leading-snug">{spec.brief}</p>
        <p className="font-mono text-[10px] opacity-55">
          public{spec.src} · {spec.width}×{spec.height}
        </p>
      </div>
    </div>
  );
}
