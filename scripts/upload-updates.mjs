import { spawnSync } from 'node:child_process';
import { mkdir, readdir, rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';


const root = new URL('../', import.meta.url);
const pendingDirectory = new URL('.data/', root);
const appliedDirectory = new URL('.data/applied/', root);

// Files stay pending until D1 accepts them, so a failed upload is retried on the next run.
export async function uploadPendingUpdates({ isLocal }) {
  const files = (await readdir(pendingDirectory)).filter(name => /^d1-update-\d+\.sql$/.test(name)).sort();
  if (!files.length) {
    console.log('Nothing to upload to D1.');
    return;
  }
  await mkdir(appliedDirectory, { recursive: true });

  for (const name of files) {
    const file = new URL(name, pendingDirectory);
    console.log(`Uploading ${name} to ${isLocal ? 'local' : 'remote'} D1`);
    const { status, error } = spawnSync('npx', [
      'wrangler', 'd1', 'execute', 'black-reel-db', isLocal ? '--local' : '--remote', '--yes', `--file=${fileURLToPath(file)}`,
    ], { cwd: fileURLToPath(root), stdio: 'inherit' });
    if (error || status !== 0) {
      throw new Error(`Upload of ${name} failed. It stays in .data and will be retried on the next run.`, { cause: error });
    }
    await rename(file, new URL(name, appliedDirectory));
  }
  console.log(`Uploaded files: ${files.length}`);
}
