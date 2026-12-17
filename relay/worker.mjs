// Each quiz session has an isolated, authenticated WebSocket relay.
// Only the host's registered team tokens are permitted to connect.
const OPEN = 1;
const validToken = token => typeof token === "string" && /^[a-z0-9-]{12,80}$/i.test(token);
const playerMessages = new Set(["hello", "save-answer", "set-team-name", "lock-round", "tie-breaker-guess"]);

export class QuizSession {
  constructor(state) {
    this.state = state;
    state.blockConcurrencyWhile(async () => {
      this.credential = await state.storage.get("hostCredential");
    });
  }
  current(tag) {
    return this.state.getWebSockets(tag).find(ws => ws.readyState === OPEN);
  }
  send(ws, msg) {
    if (ws?.readyState === OPEN) {
      try { ws.send(JSON.stringify(msg)); } catch { try { ws.close(1011, "Relay send failed"); } catch {} }
    }
  }
  closeTeams() {
    for (const ws of this.state.getWebSockets("team")) {
      try { ws.close(1012, "Host reconnecting"); } catch {}
    }
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("WebSocket required", {status:426});
    const role = url.searchParams.get("role");
    const token = url.searchParams.get("token") || "";
    const secret = url.searchParams.get("secret") || "";
    const host = this.current("host");
    if (role === "host") {
      if (!/^[a-f0-9]{48}$/i.test(secret)) return new Response("Invalid host secret", {status:403});
      const expired = !host && this.credential?.expires < Date.now();
      if (this.credential && !expired && this.credential.secret !== secret) return new Response("Session already controlled", {status:403});
      this.credential = {secret, expires:Date.now()+86400000};
      await this.state.storage.put("hostCredential",this.credential);
      if (host) { try { host.close(1000,"Host reconnected"); } catch {} }
      this.closeTeams();
    } else if (role === "team") {
      if (!validToken(token)) return new Response("Invalid team token",{status:403});
      if (!host || !host.deserializeAttachment()?.tokens?.includes(token)) return new Response("Host unavailable or token unregistered",{status:503});
      const previous = this.current("t:"+token);
      if (previous) { try { previous.close(1000,"Team reconnected"); } catch {} }
    } else return new Response("Invalid role",{status:403});
    const [client,server] = Object.values(new WebSocketPair());
    const id = crypto.randomUUID();
    this.state.acceptWebSocket(server,role === "host" ? ["host"] : ["team","t:"+token]);
    server.serializeAttachment(role === "host" ? {role,tokens:[]} : {role,token,id});
    if (role === "host") this.send(server,{type:"relay-ready"});
    else this.send(host,{type:"team-joined",token,id});
    return new Response(null,{status:101,webSocket:client});
  }
  webSocketMessage(ws, raw) {
    if (typeof raw !== "string") return;
    let msg;
    try { msg=JSON.parse(raw); } catch { return; }
    if (!msg || typeof msg !== "object") return;
    const info=ws.deserializeAttachment();
    if (info?.role==="host") {
      if (this.current("host") !== ws) return;
      if (msg.type==="register" && Array.isArray(msg.tokens)) {
        const tokens=[...new Set(msg.tokens.filter(validToken))].slice(0,200);
        ws.serializeAttachment({...info,tokens});
        for (const team of this.state.getWebSockets("team")) {
          if (!tokens.includes(team.deserializeAttachment()?.token)) { this.send(team,{type:"rejected",reason:"This team QR code is no longer valid."}); try { team.close(1008,"Invalid team"); } catch {} }
        }
        this.send(ws,{type:"registered"});
        return;
      }
      if (!validToken(msg.token) || !info.tokens.includes(msg.token)) return;
      const team=this.current("t:"+msg.token);
      if (!team || team.deserializeAttachment()?.id!==msg.id) return;
      if (msg.type==="close") { try { team.close(1000,"Connection replaced"); } catch {} return; }
      if (msg.type==="snapshot" && ["snapshot","rejected","session-finished"].includes(msg.payload?.type)) this.send(team,msg.payload);
    } else if (info?.role==="team") {
      if (this.current("t:"+info.token)!==ws || !playerMessages.has(msg.type)) return;
      const host=this.current("host");
      if (!host?.deserializeAttachment()?.tokens?.includes(info.token)) { try { ws.close(1012,"Host unavailable"); } catch {} return; }
      if (msg.type==="hello" && msg.teamToken!==info.token) return;
      this.send(host,{type:"team-message",token:info.token,id:info.id,payload:msg});
    }
  }
  webSocketClose(ws) {
    const info=ws.deserializeAttachment();
    if (info?.role==="host" && !this.state.getWebSockets("host").some(other=>other!==ws && other.readyState===OPEN)) this.closeTeams();
    if (info?.role==="team") this.send(this.current("host"),{type:"team-left",token:info.token,id:info.id});
    try { ws.close(); } catch {}
  }
  webSocketError(ws) { this.webSocketClose(ws); }
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname==="/health") return new Response("QuizPro relay ready",{headers:{"Cache-Control":"no-store"}});
    const match=url.pathname.match(/^\/session\/([A-Z0-9]{6})$/);
    if (!match) return new Response("Not found",{status:404});
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return new Response("WebSocket required",{status:426});
    return env.QUIZ_SESSIONS.get(env.QUIZ_SESSIONS.idFromName(match[1])).fetch(request);
  }
};
