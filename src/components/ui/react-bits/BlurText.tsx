"use client";

import React from "react";
import { useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "framer-motion";

const emptySubscribe = () => () => {};

export interface BlurTextProps {
  text: string;
  className?: string;
  lang?: string;
  stagger?: number;
  delay?: number;
  as?: React.ElementType;
  animateBy?: "words" | "letters";
}

/**
 * BlurText Primitive (Inspired by reactbits.dev/text-animations/blur-text)
 * Tamil-safe whole-word blur-to-focus pull animation.
 * Enforces zero character-level splitting to strictly preserve Unicode vowel ligatures.
 */
export function BlurText({
  text,
  className = "",
  lang,
  stagger = 0.05,
  delay = 0.05,
  as: Component = "span",
}: BlurTextProps) {
  const shouldReduceMotion = useReducedMotion();
  // useReducedMotion is null on the server: switch to the plain branch only after hydration
  // so reduced-motion visitors don't get a hydration text mismatch.
  const hydrated = useSyncExternalStore(emptySubscribe, () => true, () => false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Tag = Component as any;
  // Strictly split by whitespace only — NEVER by character codepoints!
  const words = text.split(/\s+/).filter(Boolean);

  if (hydrated && shouldReduceMotion) {
    return (
      <Tag lang={lang} className={className} style={{ letterSpacing: lang === "ta" ? 0 : undefined }}>
        {text}
      </Tag>
    );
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
      filter: "blur(8px)",
      opacity: 0,
      y: 10,
    },
    visible: {
      filter: "blur(0px)",
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1] as const,
      },
    },
  };

  return (
    <Tag lang={lang} className={className} style={{ letterSpacing: lang === "ta" ? 0 : undefined }}>
      <motion.span
        className="inline-block"
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-10% 0px" }}
      >
        {words.map((word, i) => (
          <React.Fragment key={i}>
            <motion.span
              variants={wordVariants}
              className="inline-block will-change-[filter,opacity,transform]"
            >
              {word}
            </motion.span>
            {i < words.length - 1 ? " " : ""}
          </React.Fragment>
        ))}
      </motion.span>
    </Tag>
  );
}
