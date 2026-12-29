"use client";

import React, { useMemo } from "react";
import { motion, type Variants } from "framer-motion";

interface SplitTextProps {
  text: string;
  className?: string;
  delay?: number;
  duration?: number;
  stagger?: number;
}

/**
 * ReactBits SplitText kinematic component.
 * Mimics physical letterpress printing of a magazine header.
 * Uses Intl.Segmenter to preserve Tamil grapheme clusters and diacritics.
 */
export function SplitText({
  text,
  className = "",
  delay = 0.05,
  duration = 0.35,
  stagger = 0.025,
}: SplitTextProps) {
  // Words stay whole when the title wraps; letters are grapheme clusters, so Tamil vowel signs never detach.
  const words = useMemo(() => {
    const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
    return text.split(" ").map((word) => (segmenter ? Array.from(segmenter.segment(word), (s) => s.segment) : Array.from(word)));
  }, [text]);

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: stagger,
        delayChildren: delay,
      },
    },
  };

  const letterVariants: Variants = {
    hidden: {
      opacity: 0,
      y: 12,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration,
        ease: [0.33, 1, 0.68, 1],
      },
    },
  };

  return (
    <motion.span
      className={`inline-block ${className}`}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {words.map((letters, w) => (
        <React.Fragment key={w}>
          {w > 0 && " "}
          <span className="inline-block">
            {letters.map((char, i) => (
              <motion.span
                key={i}
                variants={letterVariants}
                className="inline-block will-change-transform"
              >
                {char}
              </motion.span>
            ))}
          </span>
        </React.Fragment>
      ))}
    </motion.span>
  );
}

export default SplitText;
