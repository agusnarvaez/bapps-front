import type { ReactNode } from "react";
import Link from "next/link";
import { isExternalHref } from "@/lib/router";

const variants = {
  primary: "bg-bapps-purple text-background hover:bg-bapps-purple-light",
  secondary: "border border-border-hover text-foreground hover:bg-background-tertiary",
};

/** Link con forma de botón. Texto oscuro sobre el violeta: con blanco el contraste da 3,8 y el mínimo es 4,5. */
export default function Button({
  href,
  variant = "primary",
  children,
}: {
  href: string;
  variant?: keyof typeof variants;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      {...(isExternalHref(href) && { target: "_blank", rel: "noopener noreferrer" })}
      className={`inline-flex min-h-12 items-center justify-center rounded-full px-5 text-base sm:px-7 font-semibold transition-colors duration-200 ${variants[variant]}`}
    >
      {children}
    </Link>
  );
}
