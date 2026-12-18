// Legt beim ersten Start eine Demo-Kampagne an, sofern im Kampagnen-Ordner noch nichts liegt.
// Vorhandene Kampagnen werden niemals verändert.
import { cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { listCampaigns, projectRoot, resolveCampaignsDir } from './campaign-library.mjs';

const campaignsDir = resolveCampaignsDir();
const demoSource = path.join(projectRoot, 'examples', 'campaigns', 'demo');
const legacyData = path.join(projectRoot, 'public', 'data', 'regions.json');

if ((await listCampaigns(campaignsDir)).length > 0) process.exit(0);

if (existsSync(legacyData)) {
  process.stdout.write(
    '\nHinweis: Unter public/ liegen noch Kampagnendaten im alten Format.\n' +
      'Übernimm sie mit: npm run migrate:public -- --id meine-kampagne --name "Meine Kampagne"\n\n',
  );
  process.exit(0);
}

const target = path.join(campaignsDir, 'demo');
await cp(demoSource, target, { recursive: true, errorOnExist: true, force: false });
process.stdout.write(`Demo-Kampagne angelegt: ${target}\n`);
