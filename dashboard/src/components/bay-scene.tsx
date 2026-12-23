import bayLarge from "@/assets/bay-2560.webp"
import baySmall from "@/assets/bay-1344.webp"
import lightLarge from "@/assets/bay-light-2560.webp"
import lightSmall from "@/assets/bay-light-1344.webp"
import { cn } from "@/lib/utils"

const srcSet = (small: string, large: string) => `${small} 1344w, ${large} 2560w`

/**
 * A city e-bike above the bay at dusk. The light from its headlight is a second, transparent image on top,
 * so it can switch on `lightAt` seconds after load. Leave `lightAt` out for a light that is simply on.
 */
export function BayScene({
  className,
  imageClassName,
  sizes,
  lightAt,
  eager,
}: {
  className?: string
  imageClassName?: string
  sizes: string
  lightAt?: number
  eager?: boolean
}) {
  const image = cn("absolute inset-0 size-full object-cover", imageClassName)
  return (
    <div className={cn("relative", className)}>
      <img
        src={baySmall}
        srcSet={srcSet(baySmall, bayLarge)}
        sizes={sizes}
        width={2560}
        height={1440}
        fetchPriority={eager ? "high" : undefined}
        alt="A city e-bike parked on a stone promenade above a bay at dusk"
        className={image}
      />
      <img
        src={lightSmall}
        srcSet={srcSet(lightSmall, lightLarge)}
        sizes={sizes}
        width={2560}
        height={1440}
        alt=""
        className={cn(image, lightAt !== undefined && "animate-lamp")}
        style={lightAt === undefined ? undefined : { animationDelay: `${lightAt}s` }}
      />
    </div>
  )
}
