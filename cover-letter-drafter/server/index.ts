import { join } from 'node:path';
import { createStore } from './store';
import { createClaudeRunner } from './claudeRunner';
import { createDrafter } from './drafter';
import { createApp } from './routes';

const dataDir = process.env.DATA_DIR ?? join(process.cwd(), 'data');
const port = Number(process.env.API_PORT ?? 3101);

const store = createStore(dataDir);
await store.ensure();
const runner = createClaudeRunner();
const app = createApp({ store, drafter: createDrafter(store, runner), runner });

app.listen(port, '127.0.0.1', () => {
  console.log(`API 서버: http://127.0.0.1:${port}  (데이터: ${dataDir})`);
});
