# selfhostreport measurements

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25490034.svg)](https://doi.org/10.5281/zenodo.25490034)

Every run published on [selfhostreport.com](https://selfhostreport.com/measure/), as data: one row per run in
`data/runs.csv`, one object per run in `data/runs.json`.

Each row is a self-hosted application installed on one fixed 4 vCPU / 8 GB server and measured the same way: memory in
the configuration its own documentation installs, memory under load, disk after install, install time, and backup and
restore where the run did them. The method is published at [selfhostreport.com/method](https://selfhostreport.com/method/),
and the table these rows come from is at [selfhostreport.com/measure](https://selfhostreport.com/measure/).

## What is in a row

- `app`, `app_name`, `version`, `image_digests`: what was installed, pinned by digest where the run pinned it.
- `run_date`, `record_type`, `protocol_version`: when it was measured and under which protocol.
- `memory_mb` with `memory_basis`: the memory the app costs in the configuration it is installed for.
- `load_peak_mb`, `rate_per_second`, `objects_accepted`, `corpus`, `concurrency`, `rate_note`: what the load was, how
  fast it went, and what set the pace. A rate is one client's pace unless `rate_note` names a limiter, in which case the
  limiter set it and the note names which.
- `install_seconds`, `containers_up_seconds`, `healthy_after_seconds`, `disk_kb`, `backup_bytes`, `restore_seconds`.
- `gate_settled`, `gate_wait_seconds`, `gate_threshold_pct_of_one_core`, `noise_floor_mb`, `box_delta_mb`,
  `box_delta_resolvable`, `box_delta_attribution`: the fields that decide whether a figure is published at all.
- `page_url` and `record_url`: the page a reader lands on and the run's own JSON record.

Units are in the column names. Values are the values the site prints, not rounded again here.

## A withheld figure is empty, with the reason named

Where a run's stack never settled under the load, no at-rest memory figure is published, and that row's `memory_mb` is
empty with the reason in `withheld_reason`. This is deliberate: a blank with a reason is the truth, and a guess in its
place would be worse than the blank. The same applies to any other field a run did not measure: it is empty.

## How this repository is generated

`scripts/export.mjs` reads the site's own records and writes both files. It is a build product, not a hand-made dump:

```sh
git clone https://github.com/selfhostreport/selfhostreport  # the site, private
node scripts/export.mjs --site ../selfhostreport
```

It is refreshed when the site publishes new runs, which is most days the measurement box is running, and the row count
always matches the number of published runs on [selfhostreport.com/measure](https://selfhostreport.com/measure/).

## Licence

CC BY 4.0. See `LICENSE`. Attribution: **selfhostreport.com** — link to https://selfhostreport.com/ where you use it.

## How to cite

Cite the concept DOI, [10.5281/zenodo.25490034](https://doi.org/10.5281/zenodo.25490034): it always resolves to the latest release. A release of its own has a version DOI, and v1.0.0 is [10.5281/zenodo.25490035](https://doi.org/10.5281/zenodo.25490035).
