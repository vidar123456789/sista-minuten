// Sista minuten, servern för matcher mot kompis. Körs på Cloudflare Workers med ett Durable Object per rum.
// Servern räknar inte på spelet och sparar ingenting. Den skickar bara vidare meddelanden mellan två spelare i samma rum.
// Adress: /rum/KOD?roll=vard|gast&id=slumptal
import { DurableObject } from 'cloudflare:workers';

const FROM = /^https:\/\/vidar123456789\.github\.io$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/; // sidor som får använda servern
const MAX = 4096; // största meddelandet i byte

export default {
  async fetch(req, env) {
    const u = new URL(req.url), m = /^\/rum\/([A-Z0-9]{5})$/.exec(u.pathname);
    if (!m) return new Response('Sista minuten');
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Bara för spelet', { status: 426 });
    if (!FROM.test(req.headers.get('Origin') || '')) return new Response('Fel sida', { status: 403 });
    return env.RUM.get(env.RUM.idFromName(m[1])).fetch(req);
  },
};

export class Rum extends DurableObject {
  async fetch(req) {
    const q = new URL(req.url).searchParams, role = q.get('roll') === 'vard' ? 'vard' : 'gast', id = 'id:' + (q.get('id') || '').slice(0, 24);
    const [client, ws] = Object.values(new WebSocketPair()), old = this.ctx.getWebSockets(role), other = this.ctx.getWebSockets(role === 'vard' ? 'gast' : 'vard');
    const no = !other.length && role === 'gast' ? 4404 : old.some(o => !this.ctx.getTags(o).includes(id)) ? 4409 : 0;
    if (no) { ws.accept(); ws.close(no, 'nej'); return new Response(null, { status: 101, webSocket: client }); }
    this.ctx.acceptWebSocket(ws, [role, id]);
    for (const o of old) { o.serializeAttachment('ersatt'); o.close(4410, 'ersatt'); } // samma spelare kopplar upp sig igen
    if (other.length) for (const o of [ws, ...other]) this.tell(o, '{"k":"_in"}');
    return new Response(null, { status: 101, webSocket: client });
  }
  tell(ws, m) { try { ws.send(m); } catch {} }
  others(ws) { const r = this.ctx.getTags(ws)[0] === 'vard' ? 'gast' : 'vard'; return this.ctx.getWebSockets(r); }
  webSocketMessage(ws, m) {
    if ((typeof m === 'string' ? m.length : m.byteLength) > MAX) return ws.close(1009, 'för stort');
    for (const o of this.others(ws)) this.tell(o, m);
  }
  webSocketClose(ws) { this.gone(ws); try { ws.close(); } catch {} }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) { if (ws.deserializeAttachment() !== 'ersatt') for (const o of this.others(ws)) this.tell(o, '{"k":"_ut"}'); }
}
