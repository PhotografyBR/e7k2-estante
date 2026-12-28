// Uso: node atualiza.js base.json discos.json [estado.json]
// Sem o estado.json (coleção "estado" do app), o hall da fama fica como está.
// Lê os dados do app "Ouvindo agora" e refaz as listas D e P do index.html e a lista do sw.js.
const fs=require("fs"),vm=require("vm");
const [,,fb,fd,fe]=process.argv;
const base=JSON.parse(fs.readFileSync(fb,"utf8")),docs=[];
{const t=fs.readFileSync(fd,"utf8").trim(),poe=x=>{if(Array.isArray(x))x.forEach(poe);else if(x&&x.data&&x.id)docs.push(x);else if(x&&(x.documents||x.docs))poe(x.documents||x.docs)};
 try{poe(JSON.parse(t))}catch{for(const l of t.split("\n")){const s=l.trim();if(s[0]==="{")try{poe(JSON.parse(s))}catch{}}}}
if(!Array.isArray(base)||base.length<150)throw new Error("base.json incompleto");
if(!docs.length)throw new Error("discos.json vazio ou em formato desconhecido");
const m=new Map(base.map(d=>[d.id,d]));for(const x of docs)m.set(x.id,{...m.get(x.id),...x.data,id:x.id});
const norm=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const igual=s=>norm(s).replace(/&/g," and ").replace(/[^a-z0-9]+/g," ").trim().replace(/^the /,"");
const par=(a,b)=>igual(a)+"|"+igual(b);
let h=fs.readFileSync("index.html","utf8");
const lista=n=>{const s=h.indexOf(`const ${n}=[`);if(s<0)return[];const e=h.indexOf("\n];",s);return vm.runInNewContext("("+h.slice(h.indexOf("[",s),e+2)+")")};
const velho=lista("D"),velhoP=lista("P"),ant=new Map([...velhoP,...velho].map(d=>[par(d[0],d[1]),d]));
const falta=[];
const capa=d=>{for(const c of [d.capa,"capas/"+(igual(d.art)+" "+igual(d.alb)).replace(/ /g,"-")+".jpg"])if(c&&/^capas\/[\w-]+\.jpg$/.test(c)&&fs.existsSync(c))return c;falta.push((d.capa||"capas/"+(igual(d.art)+" "+igual(d.alb)).replace(/ /g,"-")+".jpg")+" | "+d.art+" - "+d.alb);return""};
const RUIM=/letras?\b[^.]*confer|tema geral|fronteira|satan|filtro|confirme se já ouviu/i;
const obs=t=>String(t||"").replace(/^Antes:\s*/i,"").split(/(?<=[.!])\s+/).filter(x=>!RUIM.test(x)).join(" ").trim();
const linha=d=>{const v=ant.get(par(d.art,d.alb)),o=v&&v[7]?v[7]:obs(d.obs);
 return[String(d.art),String(d.alb),d.st||"",+d.nota||null,d.flac||"",+d.ano||"",d.rod||"",o,d.em?d.em.slice(0,10).split("-").reverse().join("/"):v?v[8]||"":"",d]};
const todos=[...m.values()].filter(d=>d.art&&d.alb),unico=v=>{const s=new Set;return v.filter(d=>{const k=par(d.art,d.alb);return s.has(k)?false:s.add(k)})};
const nota=unico(todos.filter(d=>+d.nota)),ja=new Set(nota.map(d=>par(d.art,d.alb)));
const ouvir=unico(todos.filter(d=>!+d.nota&&d.st!=="Ouvi"&&!ja.has(par(d.art,d.alb))));
ouvir.sort((a,b)=>!!a.fila-!!b.fila||String(a.art).localeCompare(String(b.art),"pt")||String(a.alb).localeCompare(String(b.alb),"pt"));
const fim=(v,avisa)=>v.map(d=>{const l=linha(d),n=falta.length;l[9]=capa(d);if(!avisa&&d.fila)falta.length=n;return l});
const D=fim(nota,true),P=fim(ouvir,false);
const js=v=>"[\n"+v.map(x=>JSON.stringify(x).replace(/</g,"\\u003c")).join(",\n")+"\n];";
const troca=(n,v)=>{const s=h.indexOf(`const ${n}=[`),e=h.indexOf("\n];",s);if(s<0||e<0)throw new Error("não achei a lista "+n);h=h.slice(0,s)+`const ${n}=`+js(v)+h.slice(e+3)};
const velhoF=lista("F");let F=velhoF;
if(fe){const est=[];for(const l of fs.readFileSync(fe,"utf8").split("\n")){const s=l.trim();if(s[0]==="{")try{const x=JSON.parse(s);if(x.id&&x.data)est.push(x)}catch{}}
 if(!est.length)throw new Error("estado.json vazio ou em formato desconhecido");
 F=est.filter(x=>x.id.startsWith("fama-")).map(x=>({d:m.get(x.id.slice(5)),x:x.data})).filter(({d})=>d&&+d.nota===5).map(({d,x})=>[String(d.art),String(d.alb),String(x.motivo||""),x.em?x.em.slice(0,10).split("-").reverse().join("/"):""]);}
const mudou=JSON.stringify([velho,velhoP,velhoF])!==JSON.stringify([D,P,F]);
troca("D",D);troca("P",P);troca("F",F);
const hoje=new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",year:"numeric"}).format(new Date);
if(mudou)h=h.replace(/const UPDATED="[^"]*"/,`const UPDATED="${hoje}"`);
h=h.replace(/const CONFERIDO="[^"]*"/,`const CONFERIDO="${hoje}"`);
for(const s of h.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(s[1]);
let w=fs.readFileSync("sw.js","utf8");
const arq=["./","index.html","3d.html","manifest.json","icon-180.png","icon-192.png","icon-512.png",...new Set([...D,...P].map(d=>d[9]).filter(Boolean))].sort((a,b)=>a.startsWith("capas")-b.startsWith("capas"));
w=w.replace(/const V="estante-v(\d+)"/,(x,n)=>`const V="estante-v${+n+1}"`).replace(/const ARQ=\[.*?\];/s,()=>"const ARQ="+JSON.stringify(arq)+";");
new vm.Script(w);
fs.writeFileSync("index.html",h);fs.writeFileSync("sw.js",w);
const k=v=>new Map(v.map(d=>[par(d[0],d[1]),d])),A=k(velho),B=k(D),nome=d=>d[0]+" - "+d[1];
console.log("COM NOTA:",D.length,"| PARA OUVIR:",P.length,"| MUDOU:",mudou?"sim":"não");
console.log("ENTRARAM:",[...B].filter(([x])=>!A.has(x)).map(([,d])=>nome(d)+" ("+d[3]+")").join("; ")||"nenhum");
console.log("SAÍRAM:",[...A].filter(([x])=>!B.has(x)).map(([,d])=>nome(d)).join("; ")||"nenhum");
console.log("NOTA ALTERADA:",[...B].filter(([x,d])=>A.has(x)&&A.get(x)[3]!==d[3]).map(([x,d])=>nome(d)+" "+A.get(x)[3]+" -> "+d[3]).join("; ")||"nenhuma");
console.log("HALL DA FAMA:",F.map(f=>f[0]+" - "+f[1]).join("; ")||"vazio");
console.log("CAPAS QUE FALTAM:",falta.length?"\n"+falta.join("\n"):"nenhuma");
