import { Book02Icon, FavouriteCircleIcon, FireIcon, GiftIcon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/icon";

const icons: Record<string, IconSvgElement> = { fire: FireIcon, book: Book02Icon, gift: GiftIcon, heart: FavouriteCircleIcon };

/** SevaCard (§3): peach icon tile, title, short description, "₹ X से" + link, optional "लोकप्रिय" tag. */
export function SevaCard({
  icon,
  title,
  body,
  price,
  cta,
  popular,
  comingSoon,
}: {
  icon: keyof typeof icons | string;
  title: string;
  body: string;
  price: string;
  cta: string;
  popular?: string;
  comingSoon: string;
}) {
  return (
    <article className="rd-card relative flex flex-col gap-2 overflow-hidden p-5">
      {popular ? <span className="absolute right-3.5 top-3.5 rounded-full bg-tulsi px-2 py-0.5 text-[11px] font-semibold text-white">{popular}</span> : null}
      <span className="mb-1.5 flex size-[46px] items-center justify-center rounded-[14px] bg-linear-135 from-[#ffe7c2] to-[#f9c98b] text-sindoor-dark">
        <Icon icon={icons[icon] ?? FireIcon} size={22} />
      </span>
      <h3 className="font-head text-[17px] font-bold leading-snug text-maroon sm:text-[19px]">{title}</h3>
      <p className="flex-1 text-[14.5px] leading-[1.55] text-rd-ink-2">{body}</p>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[15px] font-bold text-rd-ink">{price}</span>
        <span aria-disabled="true" title={comingSoon} className="text-[14px] font-semibold text-sindoor">{cta}</span>
      </div>
    </article>
  );
}
