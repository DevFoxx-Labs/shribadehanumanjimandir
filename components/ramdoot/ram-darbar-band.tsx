import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { Art } from "@/components/ramdoot/art";
import { Icon } from "@/components/icon";
import { formatNumber } from "@/lib/format";

/**
 * RamDarbarBand (§3, HOME-06): maroon→brown band — art left, marigold eyebrow, H2 (#FFE7B8),
 * text, a doha with a marigold left rule, a 2×2 link grid and a Ram naam counter box.
 * Art: commissioned / AI Ram Darbar art labelled "कलाकृति" (DESIGN §5) replaces the placeholder.
 */
export function RamDarbarBand({
  eyebrow,
  title,
  body,
  doha,
  links,
  count,
  countNote,
  writeLabel,
  artCaption,
  comingSoon,
}: {
  eyebrow: string;
  title: string;
  body: string;
  doha: string;
  links: string[];
  count: number;
  countNote: string;
  writeLabel: string;
  artCaption: string;
  comingSoon: string;
}) {
  return (
    <section className="bg-linear-to-b from-maroon-dark to-brown py-10 text-[#f8e3c4] sm:py-16">
      <div className="mx-auto grid max-w-[1200px] items-center gap-8 px-4 lg:grid-cols-[1fr_1.05fr] lg:gap-[50px] xl:px-0">
        <Art tone="maroon" caption={artCaption} className="h-[260px] sm:h-[470px]" />
        <div>
          <p className="text-[13px] font-semibold text-marigold">{eyebrow}</p>
          <h2 className="mb-3.5 mt-2.5 font-head text-[28px] font-bold leading-[1.25] text-on-dark-head sm:text-[42px]">{title}</h2>
          <p className="text-[16px] leading-[1.75] text-on-dark sm:text-[17px]">{body}</p>
          <blockquote lang="hi" className="my-5 border-l-[3px] border-marigold py-1.5 pl-[18px] font-sacred text-[19px] leading-[1.7] text-on-dark-head sm:text-[21px]">
            {doha}
          </blockquote>
          <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {links.map((l) => (
              <li key={l}>
                <span aria-disabled="true" title={comingSoon} className="flex min-h-12 items-center justify-between rounded-[12px] border border-gold-light/35 bg-white/[0.04] px-3.5 py-3 text-[15px] font-semibold">
                  {l}
                  <Icon icon={ArrowRight01Icon} size={16} />
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center gap-4 rounded-[14px] border border-marigold/40 bg-marigold/12 px-4 py-3.5">
            <b className="font-head text-[26px] font-bold text-marigold sm:text-[30px]">{formatNumber(count)}</b>
            <span className="text-[14px] font-medium text-on-dark">
              {countNote}
              <br />
              <span aria-disabled="true" title={comingSoon} className="font-semibold text-marigold">{writeLabel}</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
