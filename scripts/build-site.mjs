import { cp, mkdir, rm, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outputArgIndex = process.argv.indexOf('--output');
const dist = outputArgIndex >= 0 && process.argv[outputArgIndex + 1]
  ? join(root, process.argv[outputArgIndex + 1])
  : join(root, 'dist');

const legacyPublicDirs = [
  'ailp-previews',
  'woo-recruit-lp',
  'woo-datsumo-recruit-lp',
  'woo-datsumo-student-recruit-lp',
  'biyoshitsu-owner-hokago-lp',
  'chacha',
  'chacha-shinkoiwa',
  'eyebee-morioka-recruit-lp',
  'lifutage-shintokorozawa-lp',
  'marr',
  'google-sample',
  'test10',
  'resole',
  'site-map',
  'splender',
  'tete',
];

const appFrontRoot = join(root, 'AILP', 'front');
const appFrontFiles = [
  'index.html',
  'styles.css',
  'overrides.css',
  'production.css',
  'client-admin.css',
  'client-portal.css',
  'headquarters.css',
  'lp-categories.css',
  'lp-metrics.css',
  'detail-interactions.css',
  'detail-tabs-override.css',
  'ga-analysis-dashboard.css',
  'improvement-demo.css',
  'summary-dashboard.css',
  'detail-spec.css',
  'analysis-mock.css',
  'compare-preview.css',
  'foc-improvement.css',
  'foc-current.css',
  'improvement-axes.css',
  'section-parts.css',
  'version-management.css',
  'ai-improvement-plan.css',
  'common-gtm-settings.css',
  'appeal-lp-creation.css',
  'general-improvement.css',
  'initial-lp-setup.css',
  'initial-lp-workflow.css',
  'initial-phase-production.css',
  'customer-publish-workflow.css',
];

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const dir of legacyPublicDirs) {
  const source = join(root, dir);
  if (existsSync(source)) {
    await cp(source, join(dist, dir), {
      recursive: true,
      force: true,
      filter: (entry) => dir !== 'resole' || entry !== join(source, 'old'),
    });
  }
}

// MCP/new-client publication opts in exact LP folders, never an entire workspace.
const managedManifest=join(root,'ailp-public-lps.json');
if(existsSync(managedManifest)){
 const folders=JSON.parse(await readFile(managedManifest,'utf8')).folders;
 if(!Array.isArray(folders))throw new Error('Invalid managed LP manifest');
 for(const folder of new Set(folders)){
  if(typeof folder!=='string'||!/^[a-z][a-z0-9-]+\/lp[1-9][0-9]*$/.test(folder))throw new Error('Invalid managed LP folder');
  if(existsSync(join(root,folder)))await cp(join(root,folder),join(dist,folder),{recursive:true,force:true});
 }
}

// Publish only AQUA LP files; keep design documents and QA files private.
await cp(join(root, 'aqua-lp', 'lp'), join(dist, 'aqua-lp'), { recursive: true, force: true });
await cp(join(root, 'mellow-pilates', 'lp'), join(dist, 'mellow-pilates-test'), { recursive: true, force: true });

// Publish only the Bi..Nail LP; keep design documents and local helper scripts private.
await cp(join(root, 'binail-lp', 'lp'), join(dist, 'binail-lp', 'lp'), { recursive: true, force: true });

// Publish only the opt-in LP assets; keep local QA files private.
const optinDir = join(dist, 'salon-backoffice-optin');
await mkdir(join(optinDir, 'assets'), { recursive: true });
for (const file of ['index.html', 'style.css', 'script.js']) {
  await cp(join(root, 'salon-backoffice-optin', file), join(optinDir, file));
}
for (const file of ['page-1.png', 'page-6.png']) {
  await cp(join(root, 'salon-backoffice-optin', 'assets', file), join(optinDir, 'assets', file));
}

// Publish the Ichilab campaign pages and referenced production assets only.
await cp(join(root, 'ichilab'), join(dist, 'ichilab'), { recursive: true, force: true });

const maintenanceDir = join(dist, 'ailp-management');
await mkdir(maintenanceDir, { recursive: true });

for (const file of appFrontFiles) {
  await cp(join(appFrontRoot, file), join(maintenanceDir, file), { force: true });
}

await cp(join(appFrontRoot, 'public'), join(maintenanceDir, 'public'), { recursive: true, force: true });

// Publish the LP skill manual and its linked sample materials.
await cp(join(root, "docs", "codex-lp-seminar"), join(dist, "docs", "codex-lp-seminar"), { recursive: true, force: true });

// Publish the approved Sato Akihisa LP in previews and production.
await cp(join(root, 'satoakihisa-seikotsuin'), join(dist, 'satoakihisa-seikotsuin'), { recursive: true });
