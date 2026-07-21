import { buildApp } from './app';

const port = Number(process.env['PORT'] ?? 3001);
const app = buildApp({ logger: true });

app
  .listen({ port, host: '0.0.0.0' })
  .then(() => app.log.info(`MicroBank BFF listening on :${port}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
