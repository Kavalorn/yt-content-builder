const id = process.argv[2]!;
for (;;) {
  const d = await (await fetch(`http://localhost:4321/api/jobs/${id}`)).json() as any;
  if (["waiting", "failed", "done", "cancelled"].includes(d.job.status)) {
    console.log("job", d.job.status);
    for (const s of d.steps) console.log(" ", s.key.padEnd(8), s.status, "$" + s.cost_usd.toFixed(2), (s.error ?? "").slice(0, 300));
    break;
  }
  await Bun.sleep(15000);
}
