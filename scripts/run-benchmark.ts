import { runBenchmarkSuite } from '../src/engine/benchmark';

async function main() {
  const summary = await runBenchmarkSuite();
  console.log(JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
