import { EstimatorLoader } from "@/components/estimator-loader";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-6 py-16">
      <header className="flex flex-col gap-4">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">Billdown</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Find out what your LLM bill should be.</h1>
        <p className="text-lg text-neutral-700 dark:text-neutral-300">
          Describe your workload and see which cheaper models, prompt caching, batch pricing and routing would cut it, priced
          from each provider&apos;s official rates.
        </p>
      </header>
      <EstimatorLoader />
    </main>
  );
}
