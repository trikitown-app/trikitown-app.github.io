// Lee un grupo compartido de Tricount a partir de su enlace, para importarlo en TrikiTown.
// Tricount no tiene una API pública: se usa la misma que su app para abrir un enlace compartido
// (sesión anónima de «participante», sin cuenta de nadie). Si Tricount la cambia, esto deja de funcionar
// y la app lo dice («Tricount no responde»). La app solo manda la clave del enlace; aquí no se guarda nada.
//
// POST { clave } → 200 { Registry } | 400 { error: 'clave' } | 404 { error: 'no-existe' } | 502 { error: 'tricount' }

const BASE = 'https://api.tricount.bunq.com';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const responde = (cuerpo: unknown, estado = 200) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function clavePem(): Promise<string> {
  const par = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', par.publicKey));
  const b64 = btoa(String.fromCharCode(...spki)).replace(/(.{64})/g, '$1\n');
  return `-----BEGIN PUBLIC KEY-----\n${b64}\n-----END PUBLIC KEY-----\n`;
}

/** Solo lo que usa la importación: nombres, gastos, repartos, fechas y monedas (sin fotos, ids de bunq ni más). */
function recorta(reg: any) {
  const socio = (m: any) => {
    const d = m && typeof m === 'object' && !('alias' in m) ? Object.values(m)[0] as any : m;
    return { RegistryMembershipNonUser: { id: d?.id ?? null, uuid: d?.uuid ?? null, alias: { display_name: d?.alias?.display_name ?? '' } } };
  };
  return {
    title: reg.title ?? '',
    currency: reg.currency ?? null,
    emoji: reg.emoji ?? null,
    memberships: (reg.memberships ?? []).map(socio),
    all_registry_entry: (reg.all_registry_entry ?? []).map((e: any) => {
      const x = e?.RegistryEntry ?? e;
      return {
        RegistryEntry: {
          status: x.status, type_transaction: x.type_transaction, description: x.description, date: x.date, category: x.category,
          amount: x.amount, amount_local: x.amount_local ?? null, exchange_rate: x.exchange_rate ?? null,
          membership_owned: socio(x.membership_owned),
          allocations: (x.allocations ?? []).map((a: any) => ({ membership: socio(a.membership), amount: a.amount, amount_local: a.amount_local ?? null })),
        },
      };
    }),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return responde({ error: 'metodo' }, 405);
  let clave = '';
  try { clave = String((await req.json())?.clave ?? ''); } catch { /* sin cuerpo */ }
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(clave)) return responde({ error: 'clave' }, 400);

  const instalacion = crypto.randomUUID();
  const cabeceras: Record<string, string> = {
    // bunq rechaza la sesión con versiones de su app que ya no admite («Invalid client request»): si pasa, subir esta.
    'User-Agent': 'com.bunq.tricount.android:RELEASE:14.8.1:14080100:ANDROID:14:C',
    'app-id': instalacion,
    'X-Bunq-Client-Request-Id': crypto.randomUUID(),
    'Content-Type': 'application/json',
  };
  try {
    const sesion = await fetch(`${BASE}/v1/session-registry-installation`, {
      method: 'POST',
      headers: cabeceras,
      body: JSON.stringify({ app_installation_uuid: instalacion, client_public_key: await clavePem(), device_description: 'Android' }),
    });
    if (!sesion.ok) return responde({ error: 'tricount', paso: 'sesion', estado: sesion.status, detalle: (await sesion.text()).slice(0, 300) }, 502);
    const datos = (await sesion.json())?.Response ?? [];
    const token = datos.find((x: any) => x.Token)?.Token?.token;
    const usuario = datos.map((x: any) => (x.UserPerson ?? x.UserRegistryAnonymous ?? x.UserCompany ?? x.UserApiKey)?.id).find(Boolean);
    if (!token || !usuario) return responde({ error: 'tricount', paso: 'sesion' }, 502);

    const r = await fetch(`${BASE}/v1/user/${usuario}/registry?public_identifier_token=${encodeURIComponent(clave)}`, {
      headers: { ...cabeceras, 'X-Bunq-Client-Authentication': token },
    });
    if (r.status === 404) return responde({ error: 'no-existe' }, 404);
    if (!r.ok) return responde({ error: 'tricount', paso: 'grupo', estado: r.status }, 502);
    const reg = (await r.json())?.Response?.[0]?.Registry;
    if (!reg) return responde({ error: 'no-existe' }, 404);
    return responde({ Registry: recorta(reg) });
  } catch (e) {
    return responde({ error: 'tricount', paso: 'red', detalle: String(e).slice(0, 200) }, 502);
  }
});
