"use client";

import React from "react";
import { useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";

const emptySubscribe = () => () => {};

export interface SplitTextProps {
  text: string;
  className?: string;
  stagger?: number;
  delay?: number;
  as?: React.ElementType;
  splitType?: string;
  effect?: string;
  /** Words rise out of a hidden edge instead of fading up. */
  mask?: boolean;
}

/**
 * SplitText Primitive (Inspired by reactbits.dev/text-animations/split-text)
 * Short word-by-word rise for English display headlines.
 */
export function SplitText({
  text,
  className = "",
  stagger = 0.04,
  delay = 0,
  as: Component = "span",
  mask = false,
}: SplitTextProps) {
  const shouldReduceMotion = useReducedMotion();
  // useReducedMotion is null on the server; switching markup during hydration caused a
  // text mismatch for reduced-motion visitors. Take the plain branch only after hydration.
  const hydrated = useSyncExternalStore(emptySubscribe, () => true, () => false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Tag = Component as any;
  const words = text.split(" ");

  if (hydrated && shouldReduceMotion) {
    return <Tag className={className}>{text}</Tag>;
  }

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
        delayChildren: delay,
      },
    },
  };

  const wordVariants = {
    hidden: {
      y: mask ? "115%" : 12,
      opacity: mask ? 1 : 0,
    },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        duration: mask ? 0.7 : 0.35,
        ease: mask ? ([0.23, 1, 0.32, 1] as const) : ([0.33, 1, 0.68, 1] as const),
      },
    },
  };

  return (
    <Tag className={className} aria-label={text}>
      <motion.span
        aria-hidden="true"
        className="inline-block"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "0px 0px -4% 0px" }}
      >
        {words.map((word, i) => (
          <React.Fragment key={i}>
            <span
              // The padding keeps descenders inside the mask; only the vertical edges are clipped.
              className={`inline-block align-top leading-tight ${mask ? "-mb-[0.18em] pb-[0.18em] [overflow-y:clip]" : ""}`}
            >
              <motion.span variants={wordVariants} className="inline-block">
                {word}
              </motion.span>
            </span>
            {i < words.length - 1 ? " " : ""}
          </React.Fragment>
        ))}
      </motion.span>
    </Tag>
  );
}
