import { config } from './config.js';
import { createApp } from './app.js';
import seed from './seed.js';

seed().then(() => {
  const app = createApp();
  app.listen(config.port, config.host, () => {
    console.log(`Aurelia Estates API listening on http://${config.host}:${config.port} (${config.env})`);
  });
}).catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
