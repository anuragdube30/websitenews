import { createApp } from './app.js';
import { env } from './lib/env.js';

const app = createApp();

app.listen(env.port, () => {
  console.log(
    `[TELLY SHINE ENTERTAINMENT] API server running at http://localhost:${env.port} (${env.nodeEnv})`,
  );
});
