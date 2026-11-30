import { mkdir, readFile, writeFile, rename, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { Application, Experience, Narrative } from '../shared/types';
import { ValidationError } from './errors';

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await readFile(file, 'utf8')) as T;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return fallback;
    throw err;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  const tmp = `${file}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await rename(tmp, file);
}

export function createStore(dataDir: string) {
  const expFile = join(dataDir, 'experiences.json');
  const narFile = join(dataDir, 'narratives.json');
  const appDir = join(dataDir, 'applications');
  const appPath = (id: string) => {
    if (!/^[A-Za-z0-9-]+$/.test(id)) throw new ValidationError(`잘못된 id: ${id}`);
    return join(appDir, `${id}.json`);
  };

  return {
    async ensure() {
      await mkdir(appDir, { recursive: true });
    },
    listExperiences: () => readJson<Experience[]>(expFile, []),
    saveExperiences: (items: Experience[]) => writeJson(expFile, items),
    listNarratives: () => readJson<Narrative[]>(narFile, []),
    saveNarratives: (items: Narrative[]) => writeJson(narFile, items),
    async listApplications(): Promise<Application[]> {
      const files = (await readdir(appDir)).filter((f) => f.endsWith('.json'));
      const apps = await Promise.all(
        files.map((f) => readJson<Application | null>(join(appDir, f), null)),
      );
      return apps
        .filter((a): a is Application => a !== null)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async getApplication(id: string) {
      return readJson<Application | null>(appPath(id), null);
    },
    async saveApplication(app: Application) {
      await writeJson(appPath(app.id), app);
    },
    async deleteApplication(id: string) {
      await rm(appPath(id), { force: true });
    },
  };
}

export type Store = ReturnType<typeof createStore>;
