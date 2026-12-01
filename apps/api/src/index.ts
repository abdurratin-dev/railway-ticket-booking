import { buildApp } from './app';
import { env } from './config/env';

const app = buildApp();

app.listen(env.PORT, () => {
  console.log(`[api] environment=${env.NODE_ENV} listening on http://localhost:${env.PORT}`);
});
