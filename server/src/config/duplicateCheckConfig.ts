/**
 * duplicateCheckConfig.ts
 *
 * Reads and validates duplicate-check thresholds/limits from environment
 * variables at module load. Any misconfiguration causes a hard exit with a
 * clear error message so problems surface at startup, not at request time.
 *
 * NOTE: These starting thresholds (DUP_HIGH_THRESHOLD=0.80,
 * DUP_MEDIUM_THRESHOLD=0.65) came from a small synthetic test with the
 * all-MiniLM-L6-v2 model. They are NOT calibrated on real civic-issue data
 * and MUST be re-tuned once sufficient labeled pairs are available.
 */

function parseFloat_(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!Number.isFinite(v)) {
    console.error(`[duplicateCheckConfig] ${name}="${raw}" is not a finite number. Exiting.`);
    process.exit(1);
  }
  return v;
}

function parseInt_(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const v = Number(raw);
  if (!Number.isFinite(v) || v <= 0 || !Number.isInteger(v)) {
    console.error(`[duplicateCheckConfig] ${name}="${raw}" must be a positive integer. Exiting.`);
    process.exit(1);
  }
  return v;
}

const DUP_HIGH_THRESHOLD   = parseFloat_('DUP_HIGH_THRESHOLD',     0.80);
const DUP_MEDIUM_THRESHOLD = parseFloat_('DUP_MEDIUM_THRESHOLD',   0.65);
const DUPLICATE_RADIUS_METERS    = parseInt_('DUPLICATE_RADIUS_METERS',    100);
const DUPLICATE_MAX_CANDIDATES   = parseInt_('DUPLICATE_MAX_CANDIDATES',    20);
const MIN_DESCRIPTION_LENGTH     = parseInt_('MIN_DESCRIPTION_LENGTH',      25);

// Validate threshold values are in [-1, 1]
if (DUP_HIGH_THRESHOLD < -1 || DUP_HIGH_THRESHOLD > 1) {
  console.error(
    `[duplicateCheckConfig] DUP_HIGH_THRESHOLD=${DUP_HIGH_THRESHOLD} must be in [-1, 1]. Exiting.`,
  );
  process.exit(1);
}
if (DUP_MEDIUM_THRESHOLD < -1 || DUP_MEDIUM_THRESHOLD > 1) {
  console.error(
    `[duplicateCheckConfig] DUP_MEDIUM_THRESHOLD=${DUP_MEDIUM_THRESHOLD} must be in [-1, 1]. Exiting.`,
  );
  process.exit(1);
}
// Thresholds must be strictly ordered: medium < high
if (DUP_MEDIUM_THRESHOLD >= DUP_HIGH_THRESHOLD) {
  console.error(
    `[duplicateCheckConfig] DUP_MEDIUM_THRESHOLD (${DUP_MEDIUM_THRESHOLD}) must be` +
      ` strictly less than DUP_HIGH_THRESHOLD (${DUP_HIGH_THRESHOLD}). Exiting.`,
  );
  process.exit(1);
}

export {
  DUP_HIGH_THRESHOLD,
  DUP_MEDIUM_THRESHOLD,
  DUPLICATE_RADIUS_METERS,
  DUPLICATE_MAX_CANDIDATES,
  MIN_DESCRIPTION_LENGTH,
};
