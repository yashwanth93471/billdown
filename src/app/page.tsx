export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
        Billdown
      </p>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Find out what your LLM bill should be.
      </h1>
      <p className="text-lg text-neutral-700 dark:text-neutral-300">
        Describe your workload and see which cheaper models, prompt caching,
        batch pricing and routing would cut it, priced from each provider&apos;s
        official rates.
      </p>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        The calculator is in progress.
      </p>
    </main>
  );
}
