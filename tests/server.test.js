import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { afterEach, describe, expect, inject, it } from 'vitest';

/** Avvia il vero server.js in un processo a parte e raccoglie quello che scrive. */
function startServer(port) {
  const child = spawn(process.execPath, ['src/server.js'], {
    env: { ...process.env, PORT: String(port), MONGODB_URI: `${inject('mongoUri')}test_server` },
  });
  const run = { child, output: '' };
  child.stdout.on('data', (chunk) => { run.output += chunk; });
  child.stderr.on('data', (chunk) => { run.output += chunk; });
  return run;
}

/** Occupa una porta libera scelta dal sistema. */
async function occupyPort() {
  const blocker = createServer().listen(0);
  await once(blocker, 'listening');
  return { port: blocker.address().port, release: () => new Promise((resolve) => { blocker.close(resolve); }) };
}

describe('avvio del server', () => {
  let run;
  afterEach(() => run?.child.kill());

  it('se la porta è occupata scrive l\'errore e chiude il processo, senza dire di essere in ascolto', async () => {
    const { port, release } = await occupyPort();
    run = startServer(port);
    const [code] = await once(run.child, 'close');
    await release();

    expect(code).toBe(1);
    expect(run.output).toContain(`Avvio non riuscito: la porta ${port} è già in uso`);
    expect(run.output).not.toContain('in ascolto');
  });

  it('se la porta è libera parte e risponde', async () => {
    const { port, release } = await occupyPort();
    await release();
    run = startServer(port);

    await expect.poll(() => run.output, { timeout: 15_000 }).toContain('in ascolto');
    const res = await fetch(`http://localhost:${port}/health`);
    expect(await res.json()).toEqual({ status: 'ok' });
  });
});
