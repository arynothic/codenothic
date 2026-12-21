import { Slot } from "@radix-ui/react-slot";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Common = { variant?: "primary" | "outline" | "ghost" | "danger"; size?: "normal" | "small" | "icon"; className?: string; children?: ReactNode };
type Props = Common & ({ asChild: true } | ({ asChild?: false } & ComponentPropsWithoutRef<"button">));

export function Button({ variant = "primary", size = "normal", className, children, ...props }: Props) {
  const classes = cn("button", `button-${variant}`, `button-${size}`, className);
  if (props.asChild) return <Slot className={classes}>{children}</Slot>;
  const { asChild: _, ...attributes } = props;
  return <button className={classes} {...attributes}>{children}</button>;
}
