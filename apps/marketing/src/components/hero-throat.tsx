"use client";
/* eslint-disable @next/next/no-img-element -- the brand's own mark, already sized and compressed. */

import { useRef } from "react";
import type { HomeCopy } from "@/content/home";
import { OrderStreams } from "./order-streams";

/** Where the opening's threads meet: what comes in, the mark, and what leaves it (order-streams.tsx draws them). */
export function HeroThroat({ copy }: { copy: HomeCopy["hero"]["flow"] }) {
  const mark = useRef<HTMLSpanElement>(null);
  return (
    <>
      <OrderStreams mark={mark} />
      <div className="zm-throat">
        <p>{copy.from}</p>
        <span ref={mark}>
          <img src="/brand/zimos-icon-180.png" width={48} height={48} alt="" />
        </span>
        <p>{copy.to}</p>
      </div>
    </>
  );
}
