import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * shadcn/ui Button with the Ramdoot variants (DESIGN.md §3 Button): always a pill.
 * primary = sindoor · outline = sindoor-dark · gold = donations only · white = on coloured bands.
 * Sizes 34 / 42 / 52 px; `lg` also meets the 48 px tap target for elderly users (§7).
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] font-body font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sindoor disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55",
  {
    variants: {
      variant: {
        primary: "border-sindoor bg-sindoor text-white hover:border-sindoor-dark hover:bg-sindoor-dark",
        outline: "border-sindoor bg-transparent text-sindoor-dark hover:bg-peach",
        gold: "border-gold bg-linear-to-b from-[#f0c56a] to-gold text-[#3a1a0e] hover:from-[#f4d07f]",
        white: "border-white bg-white text-whatsapp-deep hover:bg-cream",
      },
      size: {
        sm: "h-[34px] px-[13px] text-[13.5px]",
        md: "h-[42px] px-[18px] text-[15px]",
        lg: "h-[52px] px-[26px] text-[16.5px]",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
