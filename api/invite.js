// Serverless functie: nodigt een nieuw teamlid uit voor het dashboard via Supabase Auth.
// De geheime Supabase-key blijft hier server-only (nooit naar de browser gestuurd).
// Alleen een al ingelogde gebruiker mag dit aanroepen — hun sessie-token wordt eerst
// geverifieerd bij Supabase voordat de (bevoorrechte) uitnodiging wordt verstuurd.
const SUPABASE_URL = 'https://qpvbkmehpyoqqfqpgxws.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ihSYPBQKmiUPWJ63NcS3UA_xGJvX-wv';

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token) {
    res.status(401).json({ error: 'Niet ingelogd.' });
    return;
  }

  const userRes = await fetch(SUPABASE_URL + '/auth/v1/user', {
    headers: { Authorization: 'Bearer ' + token, apikey: SUPABASE_PUBLISHABLE_KEY },
  });
  if (!userRes.ok) {
    res.status(401).json({ error: 'Sessie ongeldig, log opnieuw in.' });
    return;
  }

  const email = (req.body && req.body.email || '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Ongeldig e-mailadres.' });
    return;
  }

  const inviteRes = await fetch(SUPABASE_URL + '/auth/v1/invite', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: process.env.SUPABASE_SECRET_KEY,
      Authorization: 'Bearer ' + process.env.SUPABASE_SECRET_KEY,
    },
    body: JSON.stringify({ email }),
  });
  const data = await inviteRes.json().catch(() => ({}));

  if (!inviteRes.ok) {
    res.status(inviteRes.status).json({ error: data.msg || data.message || 'Uitnodigen mislukt.' });
    return;
  }

  res.status(200).json({ ok: true });
};
