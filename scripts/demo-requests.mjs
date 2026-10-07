// Esempio d'uso delle API: percorre un intero scenario e stampa richieste e risposte.
//   1. avvia le API  (npm run start:demo   oppure   npm start)
//   2. node scripts/demo-requests.mjs [http://localhost:3000]
const BASE = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '');

async function call(method, path, body) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  const extra = [response.headers.get('location') && `Location: ${response.headers.get('location')}`, response.headers.get('x-total-count') && `X-Total-Count: ${response.headers.get('x-total-count')}`]
    .filter(Boolean)
    .join(' · ');
  console.log(`\n${method} ${path}${body ? `\n  corpo: ${JSON.stringify(body)}` : ''}`);
  console.log(`  → ${response.status} ${response.statusText}${extra ? `  (${extra})` : ''}`);
  if (data) console.log(`  ${JSON.stringify(data).slice(0, 400)}`);
  return { status: response.status, data };
}

const email = `demo.${Date.now()}@example.com`;

console.log('=== 1. Utente ===');
const { data: user } = await call('POST', '/api/users', { email, name: 'Andrea', surname: 'Viani' });
await call('PATCH', `/api/users/${user.id}`, { surname: 'Rossi' });
await call('POST', '/api/users', { email, name: 'Doppione', surname: 'Email' }); // 409

console.log('\n=== 2. Obiettivi predefiniti ===');
const { data: mindfulness } = await call('GET', '/api/goals?category=mindfulness');
const { data: salute } = await call('GET', '/api/goals?category=salute');

console.log('\n=== 3. Intervallo di ottobre con un obiettivo ===');
const { data: interval } = await call('POST', '/api/intervals', {
  startDate: '2026-10-01',
  endDate: '2026-10-31',
  user: user.id,
  goals: [mindfulness[0].id],
});

console.log('\n=== 4. Associare un altro obiettivo all\'intervallo ===');
await call('PUT', `/api/intervals/${interval.id}/goals/${salute[0].id}`);

console.log('\n=== 5. Filtri ===');
await call('GET', `/api/intervals?goals=${mindfulness[0].id},${salute[0].id}&startDate=2026-10-01`);
await call('GET', `/api/intervals?goals=${salute[1].id}`); // nessun intervallo con quell'obiettivo → []
await call('GET', '/api/intervals?startDate=2027-01-01');

console.log('\n=== 6. Errori ===');
await call('POST', '/api/intervals', { startDate: '2026-10-31', endDate: '2026-10-01', user: user.id }); // fine < inizio
await call('GET', '/api/users/64b7f0f0f0f0f0f0f0f0f0f0'); // 404
await call('GET', '/api/intervals?user[$ne]=x'); // tentativo di NoSQL injection → 400

console.log('\n=== 7. Pulizia ===');
await call('DELETE', `/api/intervals/${interval.id}/goals/${salute[0].id}`);
await call('DELETE', `/api/intervals/${interval.id}`);
await call('DELETE', `/api/users/${user.id}`);
