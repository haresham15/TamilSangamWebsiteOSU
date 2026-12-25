import { Fragment } from "react";

const TAMIL_RUN = /([\u0B80-\u0BFF](?:[\u0B80-\u0BFF\s&·-]*[\u0B80-\u0BFF])?)/;

/** Marks the Tamil runs inside an English string with lang="ta" and Tamil type rules. */
export function MixedText({ text }: { text: string }) {
  return text.split(TAMIL_RUN).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="ta" className="font-tamil normal-case tracking-normal">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    )
  );
}
