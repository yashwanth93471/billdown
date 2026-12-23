"use client";

import dynamic from "next/dynamic";

export const EstimatorLoader = dynamic(() => import("./estimator").then((m) => m.Estimator), {
  ssr: false,
  loading: () => <p className="text-sm">Loading the calculator…</p>,
});
