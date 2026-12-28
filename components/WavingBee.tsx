"use client";

import { useState } from "react";

/** Bee waves beside the photo. Clicking her stops or restarts the wave; `still` starts her at rest. */
export function WavingBee({ still }: { still: boolean }) {
  const [waving, setWaving] = useState(!still);
  return (
    <button
      type="button"
      className="me-bee"
      onClick={() => setWaving(!waving)}
      aria-label={waving ? "Stop Bee waving" : "Make Bee wave"}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- already small, and animated */}
      <img src={waving ? "/bee-waving.webp" : "/bee-hello.webp"} alt="" width={175} height={300} />
    </button>
  );
}
