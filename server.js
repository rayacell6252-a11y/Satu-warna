const http=require('http'),fs=require('fs'),crypto=require('crypto');
const rooms={},C=['merah','kuning','hijau','biru'];
const rnd=n=>crypto.randomInt(n);
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
function deck(){const d=[];for(const c of C){d.push({c,v:'0'});for(const v of ['1','2','3','4','5','6','7','8','9','Lewat','Balik','+2'])d.push({c,v},{c,v})}
for(let i=0;i<4;i++)d.push({c:'hitam',v:'Warna'},{c:'hitam',v:'+4'});return shuffle(d)}
function draw(r,p,n){while(n--){if(!r.deck.length){const top=r.pile.pop();r.deck=shuffle(r.pile);r.pile=[top]}if(r.deck.length)p.hand.push(r.deck.pop())}}
const next=(r,s=1)=>{const n=r.players.length;r.turn=((r.turn+r.dir*s)%n+n)%n;r.drew=false};
const ok=(r,k)=>k.c==='hitam'||k.c===r.color||k.v===r.pile.at(-1).v;
function start(r){r.deck=deck();r.players.forEach(p=>{p.hand=[];draw(r,p,7)});
let i=r.deck.findIndex(k=>k.c!=='hitam'&&k.v.length===1);r.pile=r.deck.splice(i,1);r.color=r.pile[0].c;
r.turn=rnd(r.players.length);r.dir=1;r.drew=false;r.win=null;r.on=true;r.log='Permainan dimulai!'}
function act(b){
 const name=String(b.name||'').trim().slice(0,14);
 if(b.a==='create'||b.a==='join'){
  if(!name)throw'Isi nama dulu';
  let code=String(b.code||'').toUpperCase().trim();
  if(b.a==='create'){do code=crypto.randomBytes(3).toString('hex').slice(0,4).toUpperCase();while(rooms[code]);rooms[code]={players:[],on:false,log:''}}
  const r=rooms[code];if(!r)throw'Room tidak ditemukan';
  if(r.on)throw'Game sudah berjalan';if(r.players.length>=7)throw'Room penuh (max 7)';
  const id=crypto.randomUUID();r.players.push({id,name,hand:[]});r.used=Date.now();return{code,id}}
 const r=rooms[b.code];if(!r)throw'Room sudah tidak ada';
 const i=r.players.findIndex(p=>p.id===b.id),p=r.players[i];if(!p)throw'Kamu tidak ada di room';
 r.used=Date.now();
 if(b.a==='start'){if(i!==0)throw'Hanya host';if(r.players.length<4)throw'Minimal 4 pemain';start(r)}
 else if(b.a==='skip'){if(i!==0||!r.on)throw'Hanya host';draw(r,r.players[r.turn],1);r.log=r.players[r.turn].name+' dilewati host';next(r)}
 else if(b.a==='play'||b.a==='draw'||b.a==='pass'){
  if(!r.on||r.turn!==i)throw'Bukan giliranmu';
  if(b.a==='draw'){if(r.drew)throw'Sudah ambil, mainkan atau lewat';draw(r,p,1);r.drew=true;r.log=p.name+' ambil 1 kartu'}
  else if(b.a==='pass'){if(!r.drew)throw'Ambil kartu dulu';r.log=p.name+' lewat';next(r)}
  else{const k=p.hand[b.i];if(!k||!ok(r,k))throw'Kartu tidak cocok';
   if(k.c==='hitam'&&!C.includes(b.color))throw'Pilih warna';
   p.hand.splice(b.i,1);r.pile.push(k);r.color=k.c==='hitam'?b.color:k.c;r.log=p.name+' main '+k.v+' '+r.color;
   if(!p.hand.length){r.on=false;r.win=p.name;return{}}
   if(p.hand.length===1&&!b.satu){draw(r,p,2);r.log+=' (lupa bilang SATU, +2)'}
   if(k.v==='Balik')r.dir*=-1;
   next(r);
   if(k.v==='Lewat')next(r);
   if(k.v==='+2'||k.v==='+4'){draw(r,r.players[r.turn],+k.v[1]);next(r)}}}
 const t=r.players[r.turn];
 return{code:b.code,on:r.on,win:r.win,log:r.log,color:r.color,top:r.on?r.pile.at(-1):null,drew:r.drew,me:i,turn:r.turn,dir:r.dir,
  players:r.players.map(q=>({name:q.name,n:q.hand.length})),
  hand:p.hand.map(k=>({...k,ok:r.on&&t===p&&ok(r,k)}))}}
setInterval(()=>{for(const c in rooms)if(Date.now()-rooms[c].used>36e5)delete rooms[c]},6e5);
http.createServer((q,s)=>{
 if(q.method==='POST'){let d='';q.on('data',x=>{d+=x;if(d.length>2000)q.destroy()});q.on('end',()=>{let out;try{out=act(JSON.parse(d))}catch(e){out={error:typeof e==='string'?e:'Permintaan salah'}}s.setHeader('content-type','application/json');s.end(JSON.stringify(out))})}
 else{s.setHeader('content-type','text/html;charset=utf-8');s.end(fs.readFileSync(__dirname+'/index.html'))}
}).listen(process.env.PORT||3000,()=>console.log('Jalan di port '+(process.env.PORT||3000)));
