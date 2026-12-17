// Cloud relay is an additional transport; legacy PeerJS remains available.
export const RELAY_URL = "wss://quizpro-live-relay.goldplushighdefinition.workers.dev";
export const RELAY_READY = true;
class Events {
  constructor() { this.handlers = new Map(); }
  on(event, callback) {
    if (!this.handlers.has(event)) this.handlers.set(event, []);
    this.handlers.get(event).push(callback);
    return this;
  }
  emit(event, ...args) { for (const callback of this.handlers.get(event) || []) callback(...args); }
}
class RelayConnection extends Events {
  constructor(owner, token, id, open = true) {
    super(); Object.assign(this, {owner,token,id,open});
  }
  send(payload) {
    if (!this.open || this.owner.socket?.readyState !== WebSocket.OPEN) throw new Error("Relay not connected");
    this.owner.socket.send(JSON.stringify(this.owner.host
      ? {type:"snapshot",token:this.token,id:this.id,payload} : payload));
  }
  close(notify = true) {
    if (!this.open) return;
    this.open = false;
    if (notify && this.owner.host && this.owner.socket?.readyState===WebSocket.OPEN) {
      try { this.owner.socket.send(JSON.stringify({type:"close",token:this.token,id:this.id})); } catch {}
    } else if (notify && !this.owner.host) this.owner.socket?.close();
    this.emit("close");
  }
}
export class RelayPeer extends Events {
  constructor(id) {
    super(); Object.assign(this,{host:Boolean(id),id,socket:null,connections:new Map(),allowedTokens:[],disconnected:false,destroyed:false,registered:false});
    if (this.host) {
      const key="quizpro-relay-host:"+id;
      let secret;
      try { secret=localStorage.getItem(key); } catch {}
      if (!/^[a-f0-9]{48}$/i.test(secret || "")) {
        secret=Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,"0")).join("");
        try { localStorage.setItem(key,secret); } catch {}
      }
      this.secret=secret;
      this.connectSocket();
    } else queueMicrotask(()=>{if(!this.destroyed)this.emit("open","relay-client");});
  }
  setAllowedTokens(tokens) {
    const changed=JSON.stringify(tokens)!==JSON.stringify(this.allowedTokens);
    this.allowedTokens=tokens;
    if (this.host && this.socket?.readyState===WebSocket.OPEN && (changed || !this.registered)) {
      this.socket.send(JSON.stringify({type:"register",tokens}));
    }
  }
  connect(peerId, options={}) {
    if (this.host) throw new Error("Host cannot join as a player");
    this.id=peerId;
    this.teamToken=options.teamToken || new URL(window.location.href).hash.split("/").pop();
    this.clientConnection=new RelayConnection(this,this.teamToken,null,false);
    this.connectSocket();
    return this.clientConnection;
  }
  connectSocket() {
    if(this.destroyed)return;
    this.registered=false;
    const code=String(this.id||"").replace(/^quizpro-/i,"").toUpperCase();
    if(!/^[A-Z0-9]{6}$/.test(code)) throw new Error("Invalid session code");
    const url=new URL(RELAY_URL+"/session/"+code);
    url.searchParams.set("role",this.host?"host":"team");
    url.searchParams.set(this.host?"secret":"token",this.host?this.secret:this.teamToken);
    const socket=new WebSocket(url.href);
    this.socket=socket;
    const current=()=>!this.destroyed&&this.socket===socket;
    socket.onopen=()=>{
      if(!current())return;
      this.disconnected=false;
      if(this.host) this.setAllowedTokens(this.allowedTokens);
      else {this.clientConnection.open=true;this.clientConnection.emit("open");}
    };
    socket.onmessage=event=>{
      if(!current())return;
      let msg;try{msg=JSON.parse(event.data);}catch{return;}
      if(!this.host){this.clientConnection?.emit("data",msg);return;}
      if(msg.type==="registered"){
        if(!this.registered){this.registered=true;this.emit("open",this.id);}
      } else if(msg.type==="team-joined"){
        this.connections.get(msg.token)?.close(false);
        const connection=new RelayConnection(this,msg.token,msg.id);
        this.connections.set(msg.token,connection);
        this.emit("connection",connection);
      } else {
        const conn=this.connections.get(msg.token);
        if(!conn||conn.id!==msg.id)return;
        if(msg.type==="team-left"){conn.close(false);this.connections.delete(msg.token);}
        else if(msg.type==="team-message"&&conn.open)conn.emit("data",msg.payload);
      }
    };
    socket.onclose=()=>{
      if(!current())return;
      this.disconnected=true;
      this.registered=false;
      if(this.host){
        this.connections.forEach(conn=>conn.close(false));
        this.connections.clear();
        this.emit("disconnected");
      }else{
        this.clientConnection.open=false;
        this.clientConnection.emit("close");
      }
    };
    socket.onerror=()=>{if(current())this.emit("error",{type:"network",message:"Relay connection unavailable"});};
  }
  reconnect(){if(!this.destroyed&&this.disconnected)this.connectSocket();}
  destroy(){
    this.destroyed=true;
    this.connections.forEach(conn=>conn.close(false));this.connections.clear();
    this.socket?.close();
  }
}
