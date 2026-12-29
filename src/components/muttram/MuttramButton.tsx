"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { LiquidGlass } from "@/components/ui/LiquidGlass";

export type MuttramButtonVariant = "primary" | "secondary" | "outline" | "ghost";
export type MuttramButtonSize = "sm" | "md" | "lg";

export interface MuttramButtonProps {
  children: React.ReactNode;
  variant?: MuttramButtonVariant;
  size?: MuttramButtonSize;
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  icon?: React.ReactNode;
  /** Set when the button sits on a sangam-deep / peacock-deep band. */
  onDark?: boolean;
  /** Opens href in a new tab (external links). */
  external?: boolean;
  ariaLabel?: string;
  /** Enables Maavu-Etched emerald-cta liquid glass on primary optical CTAs. */
  liquid?: boolean;
}

export const MuttramButton: React.FC<MuttramButtonProps> = ({
  children,
  variant = "primary",
  size = "md",
  href,
  onClick,
  className = "",
  disabled = false,
  type = "button",
  icon,
  onDark = false,
  external = false,
  ariaLabel,
  liquid = false,
}) => {
  const sizeStyles = {
    sm: "min-h-11 px-4 py-2 text-sm gap-1.5",
    md: "min-h-12 px-6 py-3 text-sm gap-2",
    lg: "px-8 py-4 text-base gap-2.5",
  }[size];

  // Color roles (C2): teal = action, purple = identity/secondary, zari ring = cultural hover cue.
  const variantStyles = (onDark
    ? {
        primary:
          "sangam-chamfer bg-brand-teal-dark text-ink-on-teal font-semibold hover:bg-brand-teal-hover-dark",
        secondary:
          "sangam-bracket border border-brand-lavender/45 text-brand-lavender font-medium hover:bg-brand-lavender/10 hover:border-brand-lavender",
        outline:
          "sangam-bracket text-ink-alabaster font-medium hover:text-accent-zari",
        ghost: "link-editorial-underline text-ink-sand font-medium hover:text-brand-teal-dark",
      }
    : {
        primary:
          "sangam-chamfer bg-brand-teal text-ink-alabaster font-medium hover:bg-brand-teal-hover",
        secondary:
          "sangam-bracket border border-brand-purple/40 text-brand-purple font-medium hover:bg-brand-purple-soft hover:border-brand-purple",
        outline:
          "sangam-bracket text-ink-earth font-medium hover:text-brand-purple",
        ghost: "link-editorial-underline text-ink-earth font-medium hover:text-brand-teal",
      })[variant];

  const baseStyles = `inline-flex items-center justify-center font-sans transition-colors duration-state select-none cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-zari ${sizeStyles} ${
    liquid && variant === "primary"
      ? "text-ink-alabaster font-semibold overflow-hidden"
      : variantStyles
  } ${
    disabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""
  } ${className}`;

  if (href) {
    return (
      <motion.div
        whileHover={{ scale: disabled ? 1 : 1.02 }}
        tabIndex={-1} // whileTap would make this wrapper a second Tab stop before the real control
        whileTap={{ scale: disabled ? 1 : 0.97 }}
        transition={{ type: "spring", stiffness: 350, damping: 25 }}
        className="inline-block"
      >
        {liquid && variant === "primary" ? (
          <LiquidGlass
            variant="emerald-cta"
            intensity="subtle"
            frost="dusted"
            pulliReveal
            interactive
            chamfered
            className="inline-block overflow-hidden"
          >
            <Link
              href={href}
              onClick={onClick}
              className={baseStyles}
              aria-label={ariaLabel}
              {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {icon && <span className="shrink-0">{icon}</span>}
              <span>{children}</span>
            </Link>
          </LiquidGlass>
        ) : (
          <Link
            href={href}
            onClick={onClick}
            className={baseStyles}
            aria-label={ariaLabel}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {icon && <span className="shrink-0">{icon}</span>}
            <span>{children}</span>
          </Link>
        )}
      </motion.div>
    );
  }

  if (liquid && variant === "primary") {
    return (
      <LiquidGlass
        as="button"
        type={type}
        disabled={disabled}
        onClick={onClick}
        aria-label={ariaLabel}
        variant="emerald-cta"
        intensity="subtle"
        frost="dusted"
        pulliReveal
        interactive
        chamfered
        className={baseStyles}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span>{children}</span>
      </LiquidGlass>
    );
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      transition={{ type: "spring", stiffness: 350, damping: 25 }}
      className={baseStyles}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </motion.button>
  );
};
