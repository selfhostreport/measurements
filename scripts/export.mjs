#!/usr/bin/env node
/**
 * Regenerate data/runs.json and data/runs.csv from the site's own records.
 *
 * This repository is a build product. Nothing here is typed by hand and nothing is rounded: every value is the field the
 * site publishes, under a column name that carries its unit. A record that withholds a figure keeps the column empty and
 * says why in withheld_reason, because a guess in this file would be worse than a blank.
 *
 *   node scripts/export.mjs --site ../selfhostreport
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const args = process.argv.slice(2);
const siteIndex = args.indexOf('--site');
const site = siteIndex === -1 ? '../selfhostreport' : args[siteIndex + 1];
const SITE = 'https://selfhostreport.com';

// The same alias table the site uses: a record measured under a load family names itself by the family, and the page it
// belongs to is the app. Reading the site's own table is what keeps this file's page_url from pointing at a page that
// does not exist.
let ALIAS = {};
try {
  const dataTs = readFileSync(join(site, 'lib', 'data.ts'), 'utf8');
  const block = dataTs.match(/const APP_ALIASES: Record<string, string> = (\{[\s\S]*?\n\};)/);
  if (block) ALIAS = eval(`(${block[1].replace(/;$/, '')})`);
} catch (err) {
  console.error(`could not read the site's alias table: ${err.message}`);
  process.exit(1);
}

const runsRoot = join(site, 'content', 'runs');
const files = [];
for (const dir of readdirSync(runsRoot, { withFileTypes: true })) {
  if (!dir.isDirectory()) continue;
  for (const f of readdirSync(join(runsRoot, dir.name))) {
    if (f.endsWith('.json')) files.push(join(runsRoot, dir.name, f));
  }
}

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v) => (typeof v === 'string' && v.length ? v : null);

const rows = [];
for (const file of files) {
  const rec = JSON.parse(readFileSync(file, 'utf8'));
  const slug = ALIAS[rec.app] ?? rec.appSlug ?? rec.app;
  const load = rec.phases?.load ?? {};
  const install = rec.phases?.install ?? {};
  const disk = rec.phases?.disk ?? {};
  const gate = rec.settleGate ?? {};
  const containers = rec.containers ?? [];
  const restFromContainers = containers
    .map((c) => num(c.idleMemoryMedianMb))
    .filter((v) => v !== null);
  const restMb = restFromContainers.length
    ? Math.round(restFromContainers.reduce((a, b) => a + b, 0) * 10) / 10
    : num(rec.phases?.idle?.medianStackRssMb);
  const withheldReason =
    str(rec.restWithheld?.reason) ??
    (rec.phases?.idle?.settled === false ? 'the settle gate did not pass, so no at-rest figure is published' : null);
  rows.push({
    app: slug,
    app_name: str(rec.appName),
    record_app: rec.app,
    run_label: str(rec.runLabel),
    run_date: rec.runDate,
    record_type: str(rec.recordType) ?? 'measured',
    protocol_version: str(rec.protocolVersion),
    version: str(rec.appVersion),
    image_digests: containers.map((c) => str(c.digest)).filter(Boolean).join(' '),
    page_url: `${SITE}/measure/${slug}/`,
    record_url: `${SITE}/records/${file.split('/').pop()}`,
    memory_mb: withheldReason ? null : restMb,
    memory_basis: withheldReason ? null : restFromContainers.length ? 'sum of the containers the run installed' : 'the stack reading the record states',
    withheld_reason: withheldReason,
    load_peak_mb: num(load.stackPeakMb),
    rate_per_second: num(load.ratePerSecond),
    objects_attempted: num(load.attempted),
    objects_accepted: num(load.accepted),
    rate_note: str(load.rateNote),
    corpus: str(rec.corpusId),
    load_family: str(load.family),
    concurrency: num(load.concurrency),
    install_seconds: num(install.timeToWorkingApiSeconds),
    containers_up_seconds: num(install.composeUpSeconds),
    healthy_after_seconds: num(install.healthyAfterSeconds),
    disk_kb: num(disk.totalKb),
    backup_bytes: num(rec.phases?.backup?.bytes),
    restore_seconds: num(rec.phases?.restore?.seconds),
    gate_settled: gate.settled === undefined ? null : String(gate.settled),
    gate_wait_seconds: num(gate.waitSeconds),
    gate_threshold_pct_of_one_core: num(gate.thresholdPctOfOneCore),
    noise_floor_mb: num(rec.hostMemory?.noiseFloorMb),
    box_delta_mb: num(rec.hostMemory?.deltaMb),
    box_delta_resolvable: typeof rec.hostMemory?.resolvable === 'boolean' ? rec.hostMemory.resolvable : null,
    box_delta_attribution: str(rec.appCostDelta?.deltaAttribution),
    failures: (rec.failures ?? []).length,
  });
}
rows.sort((a, b) => (a.app < b.app ? -1 : a.app > b.app ? 1 : String(a.run_date).localeCompare(String(b.run_date))));

const columns = Object.keys(rows[0] ?? {});
const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = [columns.join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n';

mkdirSync(join(process.cwd(), 'data'), { recursive: true });
writeFileSync(join(process.cwd(), 'data', 'runs.json'), JSON.stringify(rows, null, 2) + '\n');
writeFileSync(join(process.cwd(), 'data', 'runs.csv'), csv);
console.log(`exported ${rows.length} run(s) from ${runsRoot}`);
