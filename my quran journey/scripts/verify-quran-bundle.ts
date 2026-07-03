import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  formatQuranImportValidationReport,
  validateQuranContentBundle,
  type QuranContentBundle,
} from '@/services/quranImportService';

const bundlePath = process.argv[2];

if (!bundlePath) {
  console.error('Usage: npm run content:verify -- <path-to-quran-bundle.json>');
  process.exitCode = 1;
} else {
  try {
    const resolvedPath = path.resolve(process.cwd(), bundlePath);
    const bundle = JSON.parse(readFileSync(resolvedPath, 'utf8')) as QuranContentBundle;
    const report = formatQuranImportValidationReport({
      sourceLabel: bundlePath,
      validation: validateQuranContentBundle(bundle),
    });

    report.lines.forEach((line) => {
      console.log(line);
    });

    process.exitCode = report.exitCode;
  } catch (error) {
    console.error(`Quran bundle: ${bundlePath}`);
    console.error(`BLOCKER: Unable to read or parse bundle. ${error instanceof Error ? error.message : 'Unknown error.'}`);
    process.exitCode = 1;
  }
}
