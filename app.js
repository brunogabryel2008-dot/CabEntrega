const LOGO=`<img class="logo" src="logo.webp" alt="CabEntrega" width="48" height="48">`;
const BA={"Centro":[-15.8030,-46.9264],"Parque São João":[-15.7985,-46.9300],"Bairro Progresso":[-15.7960,-46.9230],"Parque João Amélia":[-15.8010,-46.9330],"Setor Vargem":[-15.8090,-46.9300],"Vila Redenção":[-15.8070,-46.9210],"Redenção":[-15.8040,-46.9215],"Nova República":[-15.7940,-46.9290],"Setor Enis Machado":[-15.8100,-46.9240],"Setor Mariano Machado":[-15.8130,-46.9270],"Jardim das Palmeiras":[-15.7990,-46.9370],"Vila Urucuia":[-15.8050,-46.9180]};
/* bairros antigos -> novos (migra dados já salvos no navegador) */
const OLDB={"Setor Norte":"Bairro Progresso","Setor Sul":"Setor Vargem","Vila Nova":"Vila Redenção","Jardim Primavera":"Jardim das Palmeiras","Zona Rural Próxima":"Vila Urucuia"};
function fixB(){let ch=0;try{db.users.forEach(u=>{if(!BA[u.bairro]){u.bairro=OLDB[u.bairro]||"Centro";ch=1}});if(ch)save()}catch(e){}}
const TAXA={base:4,kmExtra:1.5,kmIncl:1,minimo:4,comissao:1};
const R=n=>"R$ "+Number(n).toFixed(2).replace(".",",");
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);

function seed(){return{users:[
{id:"m1",role:"comercio",nome:"Pizzaria do Zé",email:"comercio@demo.com",senha:"123",bairro:"Centro",rua:"Rua 1, 120",saques:[]},
{id:"m2",role:"comercio",nome:"Sabor do Cerrado Lanches",email:"lanches@demo.com",senha:"123",bairro:"Bairro Progresso",rua:"Av. Goiás, 45",saques:[]},
{id:"c1",role:"cliente",nome:"Cliente Demo",email:"cliente@demo.com",senha:"123",bairro:"Vila Redenção",rua:"Rua das Flores, 8",saques:[]},
{id:"e1",role:"entregador",nome:"Entregador Demo",email:"entregador@demo.com",senha:"123",bairro:"Centro",rua:"Rua 3, 77",saques:[],pix:"entregador@demo.com"}],
menu:[
{id:"i1",mid:"m1",nome:"Pizza Calabresa",desc:"Grande, 8 fatias",preco:42},{id:"i2",mid:"m1",nome:"Pizza Mussarela",desc:"Grande, 8 fatias",preco:38},{id:"i3",mid:"m1",nome:"Refrigerante 2L",desc:"Guaraná ou Coca",preco:12},
{id:"i4",mid:"m2",nome:"X-Burger Cerrado",desc:"Pão, carne, queijo, salada",preco:22},{id:"i5",mid:"m2",nome:"Pastel de Carne",desc:"Frito na hora",preco:9},{id:"i6",mid:"m2",nome:"Suco de Caju",desc:"500 ml",preco:8}],
orders:[]}}
let db,me=null,tab="",cart={mid:null,items:{}},pay="pix",open={};
function load(){try{db=JSON.parse(localStorage.getItem("ec_db"))}catch(e){}if(!db)db=seed();ensure();seedGeo();fixB();try{me=localStorage.getItem("ec_me")}catch(e){}}
function save(){try{localStorage.setItem("ec_db",JSON.stringify(db))}catch(e){}}
window.addEventListener("storage",e=>{if(e.key==="ec_db"){try{db=JSON.parse(e.newValue);fixB()}catch(x){}render()}});
const U=id=>db.users.find(u=>u.id===id);
const cur=()=>me&&U(me);

/* Catálogo ampliado, cupons, avaliações */
const CATS=["Pizza","Lanches","Bebidas","Mercado"],EMO={Pizza:"🍕",Lanches:"🍔",Bebidas:"🍺",Mercado:"🛒"};
const hor=m=>(m.abre??0)+"h–"+(m.fecha??24)+"h";
function isOpen(m){if(m.pausa)return false;const a=m.abre??0,f=m.fecha??24,h=new Date().getHours();if(f-a>=24)return true;return a<f?h>=a&&h<f:h>=a||h<f}
const EXTRA=[{id:"a1",role:"admin",nome:"Administrador",email:"admin@demo.com",senha:"123",bairro:"Centro",rua:"Prefeitura",saques:[]},{id:"m3",role:"comercio",nome:"Adega do Cerrado",email:"adega@demo.com",senha:"123",bairro:"Setor Vargem",rua:"Av. Brasil, 300",saques:[],cat:"Bebidas",emoji:"🍺",notas:[5,4,5]},{id:"m4",role:"comercio",nome:"Mercadinho Central",email:"mercado@demo.com",senha:"123",bairro:"Centro",rua:"Rua 2, 15",saques:[],cat:"Mercado",emoji:"🛒",notas:[4,4,5,5]}];
const EXMENU=[{id:"i7",mid:"m3",nome:"Cerveja lata 350 ml",desc:"Gelada",preco:4.5},{id:"i8",mid:"m3",nome:"Combo 6 cervejas",desc:"Pack 6 latas",preco:25},{id:"i9",mid:"m3",nome:"Água 1,5 L",desc:"Sem gás",preco:4},{id:"i10",mid:"m4",nome:"Arroz 5 kg",desc:"Tipo 1",preco:28},{id:"i11",mid:"m4",nome:"Feijão 1 kg",desc:"Carioca",preco:8.5},{id:"i12",mid:"m4",nome:"Leite 1 L",desc:"Integral",preco:5.5}];
const IC={i1:"Pizzas",i2:"Pizzas",i3:"Bebidas",i4:"Lanches",i5:"Salgados",i6:"Bebidas",i7:"Cervejas",i8:"Combos",i9:"Águas",i10:"Mercearia",i11:"Mercearia",i12:"Laticínios"};
const IA={i1:[{n:"Borda catupiry",p:6},{n:"Bacon extra",p:4}],i2:[{n:"Borda catupiry",p:6}],i4:[{n:"Bacon",p:4},{n:"Ovo",p:2}]};
function ensure(){if(!db.geo)db.geo=[];db.menu.forEach(i=>{if(!i.cat){i.cat=IC[i.id]||"Cardápio";if(IA[i.id]&&!i.adds)i.adds=IA[i.id]}});db.users.forEach(u=>{if(u.id=="m1"&&u.minimo===undefined)u.minimo=20});if(!db.cupons)db.cupons=[{cod:"CABECEIRAS10",tipo:"pct",val:10,ativo:true},{cod:"FRETEGRATIS",tipo:"frete",val:0,ativo:true}];const M={m1:["Pizza","🍕",[5,4,5,5,4]],m2:["Lanches","🍔",[4,5,4,4]]};EXTRA.forEach(x=>{if(!db.users.some(u=>u.id==x.id))db.users.push(x)});EXMENU.forEach(x=>{if(!db.menu.some(i=>i.id==x.id))db.menu.push(x)});
db.users.forEach(u=>{if(u.role=="comercio"&&!u.cat){const m=M[u.id];u.cat=m?m[0]:"Lanches";u.emoji=m?m[1]:"🏪";u.notas=m?m[2]:[]}})}
let busca="",catSel="Tudo",cupom="",favs=[];try{favs=JSON.parse(localStorage.getItem("ec_fav")||"[]")}catch(e){}
const tot=o=>o.sub-(o.desc||0)+(o.frete??o.taxa);
const nota=m=>m.notas&&m.notas.length?(m.notas.reduce((a,b)=>a+b,0)/m.notas.length).toFixed(1):"Novo";
function fretes(sub,d,u){const t=taxa(d),prim=!db.orders.some(o=>o.cid==u.id);const cp=(db.cupons||[]).find(c=>c.ativo&&c.cod==cupom);let fr=t,why="";if((cp&&cp.tipo=="frete")||prim){fr=0;why=prim?"1º pedido":"cupom"}
const ds=cp&&cp.tipo=="pct"?Math.round(sub*cp.val)/100:0;return{frete:fr,desc:ds,why,total:sub-ds+fr}}
function fav(id){favs=favs.includes(id)?favs.filter(x=>x!=id):[...favs,id];try{localStorage.setItem("ec_fav",JSON.stringify(favs))}catch(e){}render()}

function rate(id,n){const o=db.orders.find(x=>x.id==id);o.nota=n;const m=U(o.mid);(m.notas=m.notas||[]).push(n);save();render()}
function steps(o){const k=["novo","preparando","pronto","caminho","entregue"],i=k.indexOf(o.status);return`<div class="step">${k.map((_,j)=>`<i class="${j<=i?"f":""}"></i>`).join("")}</div>`}
function lista(){const u=cur(),q=busca.toLowerCase();return db.users.filter(x=>x.role=="comercio"&&(catSel=="Tudo"||x.cat==catSel)&&(!q||(x.nome+" "+db.menu.filter(i=>i.mid==x.id).map(i=>i.nome).join(" ")).toLowerCase().includes(q))).sort((a,b)=>favs.includes(b.id)-favs.includes(a.id)).map(m=>{const d=km(m,u),fr=fretes(0,d,u);
return`<div class="card shop" onclick="openMenu('${m.id}')"><div class="row"><span class="em">${m.emoji}</span><button class="fav" onclick="event.stopPropagation();fav('${m.id}')">${favs.includes(m.id)?"♥":"♡"}</button></div><h3>${esc(m.nome)}</h3><p class="mut">⭐ ${nota(m)} · ${m.cat} · ${Math.round(15+d*4)}–${Math.round(25+d*4)} min · ${d.toFixed(1)} km</p><span class="tag">${!isOpen(m)?"🔒 Fechada · "+hor(m):fr.frete?"Entrega "+R(fr.frete):"🚚 Frete grátis"}</span></div>`}).join("")||'<p class="mut">Nada encontrado.</p>'}
function home(u){return`<div class="hero"><b>📍 ${esc(u.rua)} – ${u.bairro}</b><h2>O que você vai pedir hoje?</h2><div class="sbar"><img class="hero-bru" src="bruninho-celular-busto.webp" alt="" width="128" height="128"><input placeholder="🔍 Busque uma loja ou um prato" value="${esc(busca)}" oninput="busca=this.value;document.getElementById('lista').innerHTML=lista()" style="margin-bottom:0"></div></div>
<div class="promos"><div class="promo" style="background:#e8590c">🚚 Frete grátis<small>no seu 1º pedido</small></div>${promosCupons()}</div>
<div class="cats">${["Tudo","Pizza","Lanches","Bebidas","Mercado"].map(c=>`<button class="${catSel==c?"on":"sec"}" onclick="catSel='${c}';render()">${c}</button>`).join("")}</div><div class="grid" id="lista">${lista()}</div>`}


/* ===== Localização: banco de ruas e lotes + GPS ===== */
/* Ruas de Cabeceiras (bairro|rua|CEP) – pré-carregadas no banco de ruas. Sem coordenadas reais: usam o centro do bairro (ap=aproximado) até o admin importar lat/lng. */
const GEO_SEED=`Setor Mariano Machado|Rua Benigno Ribeiro|73872-324
Bairro Progresso|Rua Benigno Ribeiro|73872-250
Jardim das Palmeiras|Rua Campo Santo|73870-136
Setor Mariano Machado|Rua Cesário Martins|73872-330
Setor Enis Machado|Rua Antônio José Pereira|73870-186
Setor Mariano Machado|Rua Avelino Martins|73872-342
Setor Mariano Machado|Rua Benedito Ribeiro|73872-318
Bairro Progresso|Rua Benedito Ribeiro|73872-254
Setor Enis Machado|Rua Professor Jesuíno Torres|73870-204
Setor Enis Machado|Rua Professora Anésia Barbosa|73870-200
Setor Enis Machado|Rua Professora Maria Inês|73870-214
Centro|Rua Ribeiro dos Santos|73870-001
Nova República|Rua das Gardênias|73872-176
Redenção|Rua das Gardênias|73872-120
Nova República|Rua das Goiabeiras|73872-178
Nova República|Rua das Hortênsias|73872-188
Centro|Rua Pedro Alves Brandão|73870-013
Parque João Amélia|Rua Pedro Alves Brandão|73870-076
Setor Mariano Machado|Rua Pedro Pereira|73872-332
Bairro Progresso|Rua Pedro Pereira|73872-268
Jardim das Palmeiras|Rua 6|73870-138
Jardim das Palmeiras|Rua 8|73870-140
Bairro Progresso|Rua Amaro Juvenal|73872-262
Centro|Rua Antonina|73870-031
Setor Mariano Machado|Rua Mergiano Vicente|73872-316
Centro|Rua Nicolau Gomes Lima|73870-005
Vila Urucuia|Rua Nicolau Lima|73872-068
Setor Mariano Machado|Rua Noronhas|73872-314
Setor Mariano Machado|Rua Souza Caldas|73872-334
Bairro Progresso|Rua Souza Caldas|73872-270
Setor Enis Machado|Rua Valeriano Machado|73870-182
Centro|Rua Viela|73870-033
Setor Mariano Machado|Rua da Paz|73872-340
Bairro Progresso|Rua da Paz|73872-274
Nova República|Rua das Acácias|73872-170
Redenção|Rua das Acácias|73872-124
Bairro Progresso|Rua Cesário Martins|73872-266
Vila Urucuia|Rua Clarimundo de Melo|73872-066
Centro|Rua Cândido Florêncio|73870-029
Setor Enis Machado|Rua Cândido Jardim|73870-212
Redenção|Rua das Azaleias|73872-126
Nova República|Rua das Azaleias|73872-174
Nova República|Rua das Açucenas|73872-172
Redenção|Rua das Açucenas|73872-128
Nova República|Rua das Camélias|73872-200
Redenção|Rua das Carmélias|73872-118
Nova República|Rua das Dálias|73872-198
Bairro Progresso|Rua das Dálias|73872-258
Setor Mariano Machado|Rua Ilídio Machado|73872-326
Bairro Progresso|Rua Ilídio Machado|73872-264
Nova República|Rua Ipê Amarelo|73872-190
Redenção|Rua Ipê Amarelo|73872-134
Redenção|Rua das Hortênsias|73872-122
Nova República|Rua das Margaridas|73872-202
Redenção|Rua das Margaridas|73872-116
Nova República|Rua das Oliveiras|73872-180
Redenção|Rua das Oliveiras|73872-112
Nova República|Rua das Orquídeas|73872-208
Nova República|Rua das Tamareiras|73872-192
Redenção|Rua das Tamareiras|73872-130
Setor Enis Machado|Rua Deco Machado|73870-196
Parque João Amélia|Rua Dionisio Martins de Godoi|73870-080
Setor Mariano Machado|Rua Dionísio Martins|73872-320
Bairro Progresso|Rua Dionísio Martins|73872-252
Nova República|Rua dos Caquis|73872-204
Redenção|Rua dos Girassóis|73872-108
Nova República|Rua dos Jasmins|73872-186
Redenção|Rua dos Jasmins|73872-114
Redenção|Rua dos Lírios|73872-106
Centro|Rua dos Machados|73870-021
Jardim das Palmeiras|Rua dos Machados|73870-134
Setor Mariano Machado|Rua Felipe Martins|73872-322
Bairro Progresso|Rua Felipe Martins|73872-256
Setor Enis Machado|Rua Francisco Martins|73870-208
Centro|Rua Francisco Sebastião|73870-027
Parque João Amélia|Rua Gomes Lima|73870-084
Jardim das Palmeiras|Rua Henrique Cardoso|73870-130
Setor Mariano Machado|Rua Herculano Lobo|73872-328
Centro|Rua Ilídio Brandão|73870-019
Jardim das Palmeiras|Rua Ilídio Costa|73870-126
Setor Mariano Machado|Rua Jacinto Lima|73872-338
Setor Mariano Machado|Rua Joaquim Brandão|73872-312
Setor Enis Machado|Rua José Pereira de Sousa|73870-190
Nova República|Rua José Ribeiro|73872-184
Setor Enis Machado|Rua Laureano Martins|73870-216
Centro|Rua Lina Gomes|73870-023
Parque João Amélia|Rua Lina Gomes|73870-070
Setor Enis Machado|Rua Manoel Jesuíno|73870-192
Jardim das Palmeiras|Rua João Brandão|73870-122
Centro|Rua João D'Ingrácio|73870-007
Vila Urucuia|Rua João Martins|73872-062
Parque João Amélia|Rua João Neves|73870-082
Jardim das Palmeiras|Rua Marciano Ribeiro|73870-132
Parque João Amélia|Rua Maria Fernandes|73870-078
Setor Mariano Machado|Rua Maria Rosa|73872-336
Parque João Amélia|Rua Maria Rosa|73870-086
Bairro Progresso|Rua Maria Rosa|73872-272
Redenção|Avenida Presidente Juscelino Kubitschek|73872-102
Vila Urucuia|Avenida Presidente Juscelino Kubitschek|73872-070
Centro|Avenida Tancredo Neves|73870-003
Nova República|Avenida Tancredo Neves|73872-196
Parque João Amélia|Avenida Tancredo Neves|73870-072
Redenção|Avenida Tancredo Neves|73872-100
Vila Urucuia|Avenida Tancredo Neves|73872-060
Centro|Rua Martins de Godoy|73870-009
Nova República|Rua Martins de Godoy|73872-182
Redenção|Rua Martins de Godoy|73872-110
Setor Mariano Machado|Avenida Brasília|73872-310
Setor Enis Machado|Avenida Manoel José Machado|73870-184
Setor Enis Machado|Avenida Perimetral|73870-180
Jardim das Palmeiras|Avenida Perimetral|73870-144
Nova República|Avenida Teotônio Vilela|73872-194
Bairro Progresso|Rua Vital Marçal|73872-260
Nova República|Rua Vitória Régia|73872-206
Redenção|Rua Vitória Régia|73872-104
Centro|Rua Salomão Felipe|73870-015
Setor Enis Machado|Rua Santo Antônio|73870-198
Jardim das Palmeiras|Rua Sebastião Cardoso|73870-128
Setor Enis Machado|Rua Sebastião Gomes|73870-188
Setor Enis Machado|Rua Sebastião Gonzaga|73870-202
Vila Urucuia|Rua Sebastião Torres|73872-064
Centro|Rua Senador Pedro Ludovico|73870-017
Centro|Avenida Vicente de Paula Souza|73870-011
Parque João Amélia|Avenida Vicente de Paula Souza|73870-074
Jardim das Palmeiras|Rua 4|73870-142
Jardim das Palmeiras|Avenida Domingos Leite|73870-124
Setor Enis Machado|Avenida Atônio Ramos|73870-206
Centro|Avenida Brasília|73870-025
Jardim das Palmeiras|Avenida Brasília|73870-120`;
function seedGeo(){if(db.geoSeed>=2)return;db.geo=db.geo||[];const have=new Set(db.geo.map(x=>x.k+"|"+x.qn+"|"+x.ln));GEO_SEED.split("\n").forEach(l=>{const [b,r,cep]=l.split("|");if(!BA[b])return;const k=nz(b)+"|"+nz(r);if(have.has(k+"||"))return;have.add(k+"||");db.geo.push({b,r,q:"",l:"",cep,lat:BA[b][0],lng:BA[b][1],k,qn:"",ln:"",ap:1})});db.geoSeed=2;save()}
const viaOf=u=>u.via||String(u.rua||"").split(/[,–(]/)[0].trim();
function geoFind(u){const g=db.geo;if(!g||!g.length)return null;const via=viaOf(u);if(!via)return null;const k=nz(u.bairro)+"|"+nz(via),qn=nz(u.qd||""),ln=nz(u.lt||"");let rua=null,any=null;
for(const x of g){if(x.k!=k)continue;if(qn&&ln&&x.qn==qn&&x.ln==ln)return{p:[x.lat,x.lng],prec:"lote"};if(!x.q&&!x.l){if(!rua)rua=x}else if(!any)any=x}
const r=rua||any;return r?{p:[r.lat,r.lng],prec:r.ap?"bairro":"rua"}:null}
function posInfo(u){if(u.gps&&u.lat!=null&&u.lng!=null)return{p:[+u.lat,+u.lng],prec:"gps"};
const f=geoFind(u);if(f)return f;return{p:BA[u.bairro]||BA["Centro"],prec:"bairro"}}
const pos=u=>posInfo(u).p;
const PREC={gps:"📍 Localização exata (GPS)",lote:"📍 Lote cadastrado",rua:"🛣️ Rua cadastrada",bairro:"⚠️ Só o bairro (aproximado)"};
const precTag=u=>`<span class="tag">${PREC[posInfo(u).prec]}</span>`;
function navLinks(p){const i=posInfo(p),[la,lg]=i.p,ex=i.prec!="bairro",q=encodeURIComponent((p.rua||"")+", "+p.bairro+", Cabeceiras de Goiás - GO, Brasil");
const g=ex?`https://www.google.com/maps/dir/?api=1&destination=${la},${lg}&travelmode=driving`:`https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=driving`;
const w=ex?`https://waze.com/ul?ll=${la},${lg}&navigate=yes`:`https://waze.com/ul?q=${q}&navigate=yes`;
return`<a class="navb" href="${g}" target="_blank" rel="noopener">🧭 Google Maps</a><a class="navb" href="${w}" target="_blank" rel="noopener">🚗 Waze</a>`}
function ruasOpts(b){const g=db.geo||[];return[...new Set(g.filter(x=>x.b==b).map(x=>x.r))].sort().map(r=>`<option value="${esc(r)}">`).join("")}
function geoList(){const s=document.getElementById("a_bairro"),d=document.getElementById("dl_ruas");if(s&&d)d.innerHTML=ruasOpts(s.value)}
let regGps=null;
function pedirGPS(ok){if(!navigator.geolocation)return alert("Seu navegador não tem GPS disponível.");navigator.geolocation.getCurrentPosition(p=>ok({lat:p.coords.latitude,lng:p.coords.longitude,acc:Math.round(p.coords.accuracy)}),e=>alert("Não consegui pegar sua localização. Permita o acesso ao GPS no navegador e tente de novo."),{enableHighAccuracy:true,timeout:15000})}
function gpsReg(){pedirGPS(g=>{regGps=g;const e=document.getElementById("a_gps");if(e)e.textContent="✅ Localização capturada (precisão ~"+g.acc+" m)"})}
function marcarGPS(){pedirGPS(g=>{const u=cur();u.lat=g.lat;u.lng=g.lng;u.gps=true;save();render()})}
function localCard(u){return`<div class="card"><h3>📍 Minha localização</h3><p class="mut">${esc(u.rua)} – ${u.bairro}</p><p>${precTag(u)}</p><p class="mut">Marque a localização exata pelo GPS pra o entregador chegar direto na porta.</p><button class="sec" onclick="marcarGPS()">📍 Marcar localização exata (GPS)</button></div>`}
/* Admin: importar ruas e lotes */
function geoParse(txt){const L=txt.split(/\r?\n/).map(s=>s.trim()).filter(Boolean),ok=[],ruins=[];if(!L.length)return{ok,ruins};
const sep=L[0].includes(";")?";":L[0].includes("\t")?"\t":",",num=s=>parseFloat(String(s||"").replace(",","."));const MB={};Object.keys(BA).forEach(b=>MB[nz(b)]=b);
L.forEach((ln,i)=>{const c=ln.split(sep).map(s=>s.trim().replace(/^"|"$/g,""));if(i==0&&isNaN(num(c[4])))return;
const b=MB[nz(c[0])],la=num(c[4]),lg=num(c[5]);if(!b||!c[1]||isNaN(la)||isNaN(lg)||Math.abs(la)>90||Math.abs(lg)>180){ruins.push(i+1);return}
ok.push({b,r:c[1],q:c[2]||"",l:c[3]||"",lat:la,lng:lg,k:nz(b)+"|"+nz(c[1]),qn:nz(c[2]||""),ln:nz(c[3]||"")})});return{ok,ruins}}
function geoMerge(ok){db.geo=db.geo||[];const idx=new Map(db.geo.map((x,i)=>[x.k+"|"+x.qn+"|"+x.ln,i]));let n=0;ok.forEach(x=>{const k=x.k+"|"+x.qn+"|"+x.ln;if(idx.has(k))db.geo[idx.get(k)]=x;else{idx.set(k,db.geo.length);db.geo.push(x)}n++});save();return n}
function geoImport(){const r=geoParse(document.getElementById("geo_csv").value);if(!r.ok.length&&!r.ruins.length)return alert("Cole as linhas do CSV ou escolha um arquivo.");const n=geoMerge(r.ok);alert(n+" endereços importados."+(r.ruins.length?"\n"+r.ruins.length+" linhas ignoradas (bairro não reconhecido ou lat/lng inválidos). Linhas: "+r.ruins.slice(0,15).join(", ")+(r.ruins.length>15?"…":""):""));render()}
function geoFile(inp){const f=inp.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{document.getElementById("geo_csv").value=r.result};r.readAsText(f,"utf-8")}
function geoAdd(){const b=v("g_b"),r=v("g_r"),q=v("g_q"),l=v("g_l"),la=parseFloat(v("g_la").replace(",",".")),lg=parseFloat(v("g_lg").replace(",","."));if(!r||isNaN(la)||isNaN(lg))return alert("Informe a rua e a latitude/longitude.");geoMerge([{b,r,q,l,lat:la,lng:lg,k:nz(b)+"|"+nz(r),qn:nz(q),ln:nz(l)}]);render()}
function geoDel(i){db.geo.splice(i,1);save();render()}
function geoClear(){if(confirm("Apagar TODO o banco de ruas e lotes?")){db.geo=[];save();render()}}
function geoAdminView(){const g=db.geo||[];const por=Object.keys(BA).map(b=>{const x=g.filter(e=>e.b==b);return`<tr><td>${b}</td><td>${new Set(x.map(e=>e.r)).size}</td><td>${x.filter(e=>e.q||e.l).length}</td></tr>`}).join("");
const rec=g.map((x,i)=>({x,i})).slice(-30).reverse().map(({x,i})=>`<tr><td>${x.b}</td><td>${esc(x.r)}</td><td>${esc(x.q||"—")}</td><td>${esc(x.l||"—")}</td><td>${x.lat.toFixed(5)}, ${x.lng.toFixed(5)}</td><td><button class="sec" onclick="geoDel(${i})">Remover</button></td></tr>`).join("")||"<tr><td colspan=6>Banco vazio. Importe um CSV ou adicione um endereço.</td></tr>";
return`<div class="card"><h3>📍 Banco de ruas e lotes</h3><p class="mut">Cole ou envie um CSV com as colunas <b>bairro;rua;quadra;lote;lat;lng</b>. Linha só com rua (sem quadra/lote) vale como ponto da rua. Bairros precisam ser um dos cadastrados. Use ; (ponto e vírgula) se as coordenadas tiverem vírgula decimal.</p>
<textarea id="geo_csv" rows="6" style="font-size:.85rem" placeholder="bairro;rua;quadra;lote;lat;lng&#10;Centro;Rua Exemplo;;;-15,8031;-46,9262&#10;Centro;Rua Exemplo;12;5;-15,80335;-46,92580"></textarea>
<input type="file" id="geo_file" accept=".csv,.txt" onchange="geoFile(this)"><div class="row"><button onclick="geoImport()">Importar</button><button class="sec" onclick="geoClear()">Apagar tudo</button></div></div>
<div class="card"><h3>Adicionar um endereço</h3><select id="g_b">${Object.keys(BA).map(b=>`<option>${b}</option>`).join("")}</select><input id="g_r" placeholder="Rua"><div class="row"><input id="g_q" placeholder="Quadra" style="flex:1"><input id="g_l" placeholder="Lote" style="flex:1"></div><div class="row"><input id="g_la" placeholder="Latitude (-15.80…)" style="flex:1"><input id="g_lg" placeholder="Longitude (-46.92…)" style="flex:1"></div><button onclick="geoAdd()">Adicionar</button></div>
<div class="card wrap"><table><tr><th>Bairro</th><th>Ruas</th><th>Lotes</th></tr>${por}</table></div>
<div class="card wrap"><h3>Últimos cadastrados (${g.length} no total)</h3><table><tr><th>Bairro</th><th>Rua</th><th>Qd</th><th>Lt</th><th>Coordenadas</th><th></th></tr>${rec}</table></div>`}

/* Distância e taxa */
function km(a,b){const A=pos(a),B=pos(b),r=Math.PI/180;
const dx=(B[1]-A[1])*r*Math.cos(A[0]*r),dy=(B[0]-A[0])*r;return Math.max(.5,Math.sqrt(dx*dx+dy*dy)*6371*1.3)}
function taxa(d){const t=TAXA.base+TAXA.kmExtra*Math.max(0,d-TAXA.kmIncl);return Math.max(TAXA.minimo,Math.round(t*2)/2)}
function dir(a,b){const A=Array.isArray(a)?a:BA[a],B=Array.isArray(b)?b:BA[b],dy=B[0]-A[0],dx=B[1]-A[1];if(Math.abs(dx)<1e-4&&Math.abs(dy)<1e-4)return"no mesmo bairro";
return(dy>0?"Norte":"Sul")+(Math.abs(dx)>Math.abs(dy)*.4?(dx>0?"/Leste":"/Oeste"):"")}

/* Auth */
let authMode="login";
function authView(){return`<div class="card auth"><div class="authlogo">${LOGO}<h2>Bem-vindo ao CabEntrega</h2><p class="mut">Pedidos, entregas e vendas na nossa cidade.</p></div><div class="row"><button class="${authMode=="login"?"on":"sec"}" onclick="authMode='login';render()">Entrar</button><button class="${authMode=="reg"?"on":"sec"}" onclick="authMode='reg';render()">Criar conta</button></div><br>
${authMode=="reg"?`<label>Eu sou</label><select id="a_role" onchange="document.getElementById('catw').style.display=this.value=='comercio'?'block':'none'"><option value="cliente">Cliente</option><option value="entregador">Entregador</option><option value="comercio">Comércio</option></select>
<label>Nome (ou nome da empresa)</label><input id="a_nome">
<div id="catw" style="display:none"><label>Categoria da loja</label><select id="a_cat">${CATS.map(c=>`<option>${c}</option>`).join("")}</select></div><label>Bairro</label><select id="a_bairro" onchange="geoList()">${Object.keys(BA).map(b=>`<option>${b}</option>`).join("")}</select>
<label>Rua</label><input id="a_via" list="dl_ruas" autocomplete="off" placeholder="Digite o nome da rua"><datalist id="dl_ruas">${ruasOpts("Centro")}</datalist>
<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><div><label>Número</label><input id="a_num" inputmode="numeric"></div><div><label>Quadra</label><input id="a_qd"></div><div><label>Lote</label><input id="a_lt"></div></div>
<button type="button" class="sec" onclick="gpsReg()" style="width:100%">📍 Usar minha localização (GPS)</button><p class="mut" id="a_gps">Opcional, mas ajuda o entregador a chegar na porta.</p>${ONLINE()?`<label>CPF</label><input id="a_cpf" inputmode="numeric" maxlength="14" autocomplete="off" placeholder="Somente números"><p class="mut">Necessário para pagar ou receber via Pix.</p>`:""}`:""}
<label>E-mail</label><input id="a_email" type="email"><label>Senha</label><input id="a_senha" type="password">
<button style="width:100%" onclick="${authMode=="login"?"login()":"register()"}">${authMode=="login"?"Entrar":"Cadastrar"}</button>
${authMode=="login"?`<p style="text-align:center;margin:10px 0 0"><a href="#" onclick="resetSenha();return false" style="color:var(--pri2);font-weight:600">Esqueci minha senha</a></p>`:""}${ONLINE()?"":`<p class="mut">Contas de teste (senha 123): cliente@demo.com · comercio@demo.com · entregador@demo.com · admin@demo.com</p>`}</div>`}
const v=id=>document.getElementById(id).value.trim();
function loginLocal(){const u=db.users.find(u=>u.email===v("a_email").toLowerCase()&&u.senha===v("a_senha"));if(!u)return alert("E-mail ou senha incorretos.");setMe(u)}
function registerLocal(){const e=v("a_email").toLowerCase();if(!e||!v("a_senha")||!v("a_nome")||!v("a_via"))return alert("Preencha todos os campos, inclusive o endereço.");
if(!v("a_num")&&!(v("a_qd")&&v("a_lt")))return alert("Informe o número da casa ou a quadra e o lote.");
if(db.users.some(u=>u.email===e))return alert("E-mail já cadastrado.");
const u={id:uid(),role:v("a_role"),nome:v("a_nome"),email:e,senha:v("a_senha"),bairro:v("a_bairro"),saques:[]};{const via=v("a_via"),num=v("a_num"),qd=v("a_qd"),lt=v("a_lt");u.via=via;u.num=num;u.qd=qd;u.lt=lt;u.rua=via+(num?", "+num:"")+((qd||lt)?" (Qd "+(qd||"–")+" Lt "+(lt||"–")+")":"");if(regGps){u.lat=regGps.lat;u.lng=regGps.lng;u.gps=true;regGps=null}}if(u.role=="comercio"){u.cat=v("a_cat");u.emoji=EMO[u.cat];u.notas=[]}db.users.push(u);save();setMe(u)}
function setMe(u){me=u.id;try{localStorage.setItem("ec_me",me)}catch(e){}tab={cliente:"empresas",comercio:"pedidos",entregador:"entregas",admin:"visao"}[u.role];render()}
function logout(){if(typeof ONLINE=="function"&&ONLINE()){SBS=null;sbSave();setTimeout(syncLojas,50)}me=null;view="landing";cart={mid:null,items:{}};try{localStorage.removeItem("ec_me")}catch(e){}render()}

/* Render */
function tabs(list){return`<div class="tabs">${list.map(([k,n])=>`<button class="${tab==k?"on":"sec"}" onclick="tab='${k}';render()">${n}</button>`).join("")}</div>`}
function render(){const u=cur();const h=document.getElementById("hdr");
if(!u){h.innerHTML=`<button class="sec" onclick="goAuth('login')">Entrar</button>`;document.getElementById("app").innerHTML=view=="auth"?authView():view=="parceiro"?parceiroView():landing();document.body.classList.toggle("land",view!="auth");applyPre();return}
document.body.classList.remove("land");
h.innerHTML=`<small>${esc(u.nome)} · ${u.role}</small> <button class="sec" onclick="logout()">Sair</button>`;
const f={cliente:cliente,comercio:comercio,entregador:entregador,admin:admin}[u.role];document.getElementById("app").innerHTML=f(u)}

/* Valores */
function valores(){return`<div class="card"><h3>💰 Valores da entrega (taxa do motoboy por distância)</h3>
<p>Taxa base de <b>${R(TAXA.base)}</b> até ${TAXA.kmIncl} km, mais <b>${R(TAXA.kmExtra)}</b> por km adicional (mínimo ${R(TAXA.minimo)}).</p>
<div class="wrap"><table><tr><th>Distância</th><th>Taxa</th></tr>${[1,2,3,4,5,8].map(k=>`<tr><td>${k} km</td><td>${R(taxa(k))}</td></tr>`).join("")}</table></div>
<p class="mut">Comissão da plataforma: ${R(TAXA.comissao)} por entrega concluída, descontada do comércio. O entregador recebe 100% da taxa.</p></div>`}

/* CLIENTE */
function cliente(u){return tabs([["empresas","🍕 Empresas"],["carrinho","🛒 Carrinho"+(Object.keys(cart.items).length?" ("+Object.values(cart.items).reduce((a,b)=>a+b,0)+")":"")],["pedidos","📦 Meus pedidos"],["valores","💰 Valores"]])+
({empresas:()=>home(u),old:()=>`<p class="mut">📍 Entregando em: ${esc(u.rua)} – ${u.bairro}</p><div class="grid">${db.users.filter(x=>x.role=="comercio").map(m=>{const d=km(m,u);return`<div class="card"><h3>${esc(m.nome)}</h3><p class="mut">${m.bairro} · ${d.toFixed(1)} km · entrega ${R(taxa(d))}</p><button onclick="openMenu('${m.id}')">Ver cardápio</button></div>`}).join("")}</div>`,
cardapio:()=>{const m=U(cart.mid),its=db.menu.filter(i=>i.mid==m.id),cs=[...new Set(its.map(i=>i.cat||"Cardápio"))];return`<button class="sec" onclick="tab='empresas';render()">← Voltar</button><h2>${m.emoji} ${esc(m.nome)}</h2><p class="mut">⭐ ${nota(m)} · ${m.cat}${m.minimo?" · pedido mínimo "+R(m.minimo):""}</p>${cs.map(c=>`<h3 class="catt">${esc(c)}</h3>`+its.filter(i=>(i.cat||"Cardápio")==c).map(itemCard).join("")).join("")||"<p>Sem itens.</p>"}<button onclick="tab='carrinho';render()">Ir para o carrinho</button>`},
carrinho:()=>carrinhoView(u),pedidos:()=>pedidosCli(u),valores}[tab]||(()=>""))()}
function openMenu(id){if(!isOpen(U(id)))return alert("Loja fechada no momento. Horário: "+hor(U(id)));if(cart.mid!==id){cart={mid:id,items:{}}}tab="cardapio";render()}
let sel={};
const LN=k=>{const [id,a]=k.split("|"),x=db.menu.find(y=>y.id==id);if(!x)return null;const ad=(a?a.split(".").map(n=>(x.adds||[])[+n]).filter(Boolean):[]);return{x,ad,p:x.preco+ad.reduce((s,e)=>s+e.p,0),nome:x.nome+(ad.length?" (+ "+ad.map(e=>e.n).join(", ")+")":"")}};
function itemCard(i){const k=i.id+"|"+(sel[i.id]||[]).slice().sort().join(".");return`<div class="card"><div class="row"><div>${i.foto?`<img class="ph" src="${i.foto}" alt="">`:""}<b>${esc(i.nome)}</b><div class="mut">${esc(i.desc)}</div><span class="price">${R(i.preco)}</span></div><div><button class="sec" onclick="qty('${k}',-1)">−</button> <b>${cart.items[k]||0}</b> <button onclick="qty('${k}',1)">+</button></div></div>${(i.adds||[]).length?`<div class="adds">${i.adds.map((a,n)=>`<label class="chk"><input type="checkbox" ${(sel[i.id]||[]).includes(n)?"checked":""} onchange="togAdd('${i.id}',${n})"> ${esc(a.n)} +${R(a.p)}</label>`).join("")}</div>`:""}</div>`}
function togAdd(id,n){const s=sel[id]||[];sel[id]=s.includes(n)?s.filter(x=>x!=n):[...s,n];render()}
const vazio=(e,t,s)=>`<div class="card vz"><div class="vi">${e}</div><b>${t}</b><p class="mut">${s}</p></div>`;
function qty(id,d){const q=(cart.items[id]||0)+d;if(q<=0)delete cart.items[id];else cart.items[id]=q;render()}
function carrinhoView(u){const ids=Object.keys(cart.items).filter(k=>LN(k));if(!ids.length)return vazio("🛒","Seu carrinho está vazio","Escolha uma loja e adicione itens do cardápio.");
const m=U(cart.mid),sub=ids.reduce((s,i)=>s+LN(i).p*cart.items[i],0),mn=m.minimo||0,d=km(m,u),t=taxa(d),F=fretes(sub,d,u);
return`<div class="card"><h3>Pedido em ${esc(m.nome)}</h3>${ids.map(i=>{const l=LN(i);return`<div class="row"><span><button class="sec" onclick="qty('${i}',-1)">−</button> ${cart.items[i]}× ${esc(l.nome)} <button class="sec" onclick="qty('${i}',1)">+</button></span><span>${R(l.p*cart.items[i])}</span></div>`}).join("")}<hr>
<div class="row"><span>Subtotal</span><span>${R(sub)}</span></div>${F.desc?`<div class="row"><span>Cupom ${cupom}</span><span>−${R(F.desc)}</span></div>`:""}<div class="row"><span>Entrega (${d.toFixed(1)} km)</span><span>${F.frete?R(F.frete):"Grátis"+(F.why?" ("+F.why+")":"")}</span></div><div class="row"><b>Total</b><b class="price">${R(F.total)}</b></div><div class="row"><input id="cp" value="${esc(cupom)}" placeholder="Cupom: CABECEIRAS10 ou FRETEGRATIS" style="flex:1;margin:8px 0"><button class="sec" onclick="cupom=v('cp').toUpperCase();render()">Aplicar</button></div></div>
<div class="card"><h3>Pagamento</h3><select id="pay" onchange="pay=this.value;render()"><option value="pix" ${pay=="pix"?"selected":""}>Pix</option><option value="cartao" ${pay=="cartao"?"selected":""}>Cartão (simulado)</option><option value="dinheiro" ${pay=="dinheiro"?"selected":""}>Dinheiro na entrega</option></select>
${pay=="pix"?`<p class="mut">Ao confirmar, mostramos o <b>QR Code Pix</b> de <b>${R(F.total)}</b> para você pagar (ou copiar o código).</p>`:""}
${pay=="cartao"?`<input placeholder="Número do cartão (não é salvo)" inputmode="numeric"><div class="row"><input placeholder="Validade" style="width:48%"><input placeholder="CVV" style="width:48%"></div>`:""}
<label>Endereço de entrega</label><input value="${esc(u.rua)} – ${u.bairro}" readonly><p style="margin:0 0 10px">${precTag(u)} <button type="button" class="sec" onclick="marcarGPS()">📍 Marcar localização exata</button></p><label>Observações</label><input id="obs">${sub<mn?`<p class="mut">⚠️ Pedido mínimo de ${R(mn)}. Faltam ${R(mn-sub)}.</p>`:""}${m.cat=="Bebidas"?`<label class="chk"><input type="checkbox" id="idade"> Declaro ter 18 anos ou mais</label><br><br>`:""}
<button class="ok" style="width:100%" ${sub<mn?"disabled":""} onclick="${pay=="pix"?"pixPay":"checkout"}(${sub},${t},${d},${F.frete},${F.desc})">${pay=="dinheiro"?"Confirmar pedido":pay=="pix"?"Gerar QR Code Pix":"Confirmar pagamento e pedir"}</button></div>`}
function checkout(sub,t,d,fr,ds,tx,obs0){if(ONLINE())return alert("Os pedidos online serão ativados em breve. Por enquanto você já pode ver as lojas e os cardápios.");if(!isOpen(U(cart.mid)))return alert("A loja fechou. Tente mais tarde.");const ci=document.getElementById("idade");if(!tx&&ci&&!ci.checked)return alert("Confirme que você tem 18 anos ou mais para comprar bebidas.");const u=cur();const o={id:uid(),cid:u.id,mid:cart.mid,eid:null,itens:Object.keys(cart.items).filter(k=>LN(k)).map(k=>{const l=LN(k);return{k,n:l.nome,q:cart.items[k],p:l.p}}),sub,taxa:t,frete:fr,desc:ds,km:d,pay,pago:pay!="dinheiro",status:"novo",obs:obs0!==undefined?obs0:document.getElementById("obs").value,chat:[],t:Date.now()};if(tx)o.pixTx=tx;
db.orders.push(o);save();cart={mid:null,items:{}};cupom="";tab="pedidos";render();alert("Pedido enviado! "+(o.pixTx?"Pix informado. Ref. "+o.pixTx+".":o.pago?"Pagamento aprovado (simulação).":"Pague ao entregador."))}
const ST={cancelado:"Cancelado ❌",novo:"Aguardando loja",preparando:"Em preparo",pronto:"Pronto – aguardando entregador",caminho:"Saiu para entrega 🛵",entregue:"Entregue ✅"};
/* ===== REEMBOLSO (simulado; ver GATEWAY em refPagar) ===== */
const REEMB={dias:7,entregadorPerde:false};
const RST={pedido:"⏳ Reembolso solicitado",aprovado:"✅ Reembolso aprovado – aguardando pagamento",recusado:"⛔ Reembolso recusado",reembolsado:"💸 Reembolsado"};
const isRef=o=>!!o.refund&&(o.refund.status=="aprovado"||o.refund.status=="reembolsado");
const refForma=o=>o.pago?"Estorno no mesmo meio ("+o.pay+")":"Devolução manual (pago em dinheiro na entrega)";
function refPode(o){if(o.refund)return false;if(!["preparando","pronto","caminho","entregue"].includes(o.status))return false;return Date.now()-o.t<=REEMB.dias*864e5}
const refBox=(o,acts)=>`<div class="card" style="background:#fff8e1"><b>${RST[o.refund.status]}</b> · ${R(o.refund.valor)}<br><span class="mut">${esc(o.refund.forma)}${o.refund.auto?"":" · Motivo: "+esc(o.refund.motivo)}${o.refund.resp?"<br>Resposta: "+esc(o.refund.resp):""}</span>${acts||""}</div>`;
const refCli=o=>o.refund?refBox(o,o.refund.status=="aprovado"?'<br><span class="mut">Estamos devolvendo o valor pra você.</span>':""):refPode(o)?`<button class="sec" onclick="refPedir('${o.id}')">💸 Solicitar reembolso</button>`:"";
const refLoja=o=>o.refund?refBox(o,o.refund.status=="pedido"?`<div class="row"><button class="ok" onclick="refDecide('${o.id}',true,'loja')">Aprovar</button><button class="sec" onclick="refDecide('${o.id}',false,'loja')">Recusar</button></div>`:""):"";
function refPedir(id){const o=db.orders.find(x=>x.id==id);if(!o||!refPode(o))return alert("Este pedido não pode mais ter reembolso solicitado.");const m=(prompt("Conte o motivo do reembolso (ex.: pedido não chegou, item errado, qualidade):")||"").trim();if(m.length<5)return alert("Descreva o motivo com pelo menos 5 letras.");o.refund={status:"pedido",motivo:m,valor:tot(o),forma:refForma(o),t:Date.now()};save();render();alert("Reembolso solicitado. A loja vai analisar.")}
function refDecide(id,ok,por){const o=db.orders.find(x=>x.id==id);if(!o||!o.refund||o.refund.status!="pedido")return;let r="";if(!ok){r=(prompt("Motivo da recusa (o cliente vai ver):")||"").trim();if(r.length<3)return alert("Informe o motivo da recusa.")}o.refund.status=ok?"aprovado":"recusado";o.refund.resp=r;o.refund.por=por;o.refund.tDec=Date.now();save();render()}
function refPagar(id){const o=db.orders.find(x=>x.id==id);if(!o||!o.refund||o.refund.status!="aprovado")return;if(!confirm("Efetuar o reembolso de "+R(o.refund.valor)+" ("+o.refund.forma+")?"))return;
/* GATEWAY: aqui o servidor deve chamar a API de estorno/devolução Pix com o ID da transação original (o.pixTx) e só marcar "reembolsado" quando o webhook confirmar. */
o.refund.status="reembolsado";o.refund.tPago=Date.now();save();render()}
function pedidosCli(u){const l=db.orders.filter(o=>o.cid==u.id).reverse();return l.length?l.map(o=>`<div class="card"><div class="row"><b>${esc(U(o.mid).nome)}</b><span class="tag">${ST[o.status]}</span></div><div class="mut">${o.itens.map(i=>i.q+"× "+esc(i.n)).join(", ")}</div>${steps(o)}${o.status=="entregue"?(o.nota?`<div>Sua nota: ${"⭐".repeat(o.nota)}</div>`:`<div>Avalie: ${[1,2,3,4,5].map(n=>`<button class="sec" onclick="rate('${o.id}',${n})">${n}⭐</button>`).join(" ")}</div>`):`<div class="mut">Chega em ~${Math.round(15+o.km*4)} min</div>`}<div>Total ${R(tot(o))}${o.desc?" (cupom −"+R(o.desc)+")":""} · ${o.pago?"Pago via "+o.pay:"Pagar na entrega"}${o.eid?`<br><span class="mut">Entregador: ${esc(U(o.eid).nome)}</span>`:""}</div>${refCli(o)}${o.status=="novo"?`<button class="sec" onclick="if(confirm('Cancelar este pedido?'))setSt('${o.id}','cancelado')">Cancelar pedido</button>`:""}${o.status=="entregue"&&o.itens[0]&&o.itens[0].k?`<button onclick="reorder('${o.id}')">🔁 Pedir de novo</button>`:""}</div>`).join(""):vazio("🧾","Nenhum pedido ainda","Faça seu primeiro pedido e acompanhe tudo por aqui.")}

/* CHAT */
function chatBox(o,role){return`<div class="chat" id="ch${o.id}">${o.chat.map(m=>`<p class="${m.f==role?"me":""}"><b>${m.f=="comercio"?"Comércio":"Entregador"}:</b> ${esc(m.t)}</p>`).join("")||'<span class="mut">Sem mensagens.</span>'}</div><div class="row"><input id="ci${o.id}" placeholder="Mensagem…" style="flex:1;margin:0"><button onclick="sendChat('${o.id}','${role}')">Enviar</button></div>`}
function sendChat(id,role){const i=document.getElementById("ci"+id),t=i.value.trim();if(!t)return;db.orders.find(o=>o.id==id).chat.push({f:role,t});save();render()}

/* COMÉRCIO */
function comercio(u){return tabs([["pedidos","📋 Pedidos"],["cardapio","🍽️ Cardápio"],["carteira","💳 Recebimentos"],["loja","🏪 Minha loja"],["valores","💰 Valores"]])+({
pedidos:()=>{const l=db.orders.filter(o=>o.mid==u.id).reverse();return l.length?l.map(o=>{const c=U(o.cid);return`<div class="card"><div class="row"><b>Pedido #${o.id.slice(0,4)}</b><span class="tag">${ST[o.status]}</span></div>
<div>${o.itens.map(i=>i.q+"× "+esc(i.n)).join(", ")}</div><div class="mut">Cliente: ${esc(c.nome)} – ${esc(c.rua)}, ${c.bairro}${o.obs?" · Obs: "+esc(o.obs):""}</div>
<div>Produtos ${R(o.sub)} · ${o.pago?"✅ pago online":"💵 cobrar na entrega"} ${o.eid?"· 🛵 "+esc(U(o.eid).nome):""}</div>
${refLoja(o)}${o.status=="novo"?`<button onclick="setSt('${o.id}','preparando')">Aceitar e preparar</button>`:""}${o.status=="preparando"?`<button class="ok" onclick="setSt('${o.id}','pronto')">Marcar como pronto</button>`:""}
${o.eid?`<br><button class="sec" onclick="open['${o.id}']=!open['${o.id}'];render()">💬 Falar com entregador</button>${open[o.id]?chatBox(o,"comercio"):""}`:""}</div>`}).join(""):vazio("📋","Nenhum pedido recebido","Quando um cliente pedir, ele aparece aqui.")},
cardapio:()=>`<div class="card"><h3>Adicionar item</h3><label>Nome</label><input id="n"><label>Descrição</label><input id="d"><label>Categoria do item (ex.: Pizzas, Bebidas)</label><input id="ic" list="dl"><datalist id="dl">${[...new Set(db.menu.filter(i=>i.mid==u.id).map(i=>i.cat).filter(Boolean))].map(c=>`<option>${esc(c)}</option>`).join("")}</datalist><label>Preço (R$)</label><input id="p" type="number" step="0.5"><label>Adicionais (opcional) – nome:preço, separados por vírgula</label><input id="ad" placeholder="Borda catupiry:6, Bacon:4"><label>Foto (opcional)</label><input id="foto" type="file" accept="image/*"><button onclick="addItem()">Adicionar</button></div>
${db.menu.filter(i=>i.mid==u.id).map(i=>`<div class="card row"><span><b>${esc(i.nome)}</b> – ${R(i.preco)}<br><span class="mut">${esc(i.cat||"Cardápio")} · ${esc(i.desc)}${(i.adds||[]).length?" · "+i.adds.length+" adicionais":""}</span></span><button class="sec" onclick="delItem('${i.id}')">Remover</button></div>`).join("")}`,
carteira:()=>carteira(u),loja:()=>lojaView(u),valores}[tab]||(()=>""))()}
function setSt(id,s){const o=db.orders.find(o=>o.id==id);o.status=s;if(s=="cancelado"&&o.pago&&!o.refund)o.refund={status:"aprovado",auto:1,motivo:"Pedido cancelado",valor:tot(o),forma:refForma(o),t:Date.now(),por:"sistema"};save();render()}
function img(f,cb){if(!f)return cb("");const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{const k=Math.min(1,240/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=i.width*k;c.height=i.height*k;c.getContext("2d").drawImage(i,0,0,c.width,c.height);cb(c.toDataURL("image/jpeg",.7))};i.onerror=()=>cb("");i.src=r.result};r.readAsDataURL(f)}
function parseAdds(){return v("ad").split(",").map(s=>s.split(":")).filter(a=>a[0].trim()&&parseFloat(a[1])>=0).map(a=>({n:a[0].trim(),p:parseFloat(a[1])}))}
function addItemLocal(){const p=parseFloat(v("p"));if(!v("n")||!p)return alert("Informe nome e preço.");const adds=parseAdds(),cat=v("ic")||"Cardápio";img(document.getElementById("foto").files[0],f=>{db.menu.push({id:uid(),mid:me,nome:v("n"),desc:v("d"),preco:p,foto:f,cat,adds});save();render()})}
function delItemLocal(id){db.menu=db.menu.filter(i=>i.id!=id);save();render()}

/* CARTEIRA (comércio e entregador) */
function ganhos(u){const l=db.orders.filter(o=>o.status=="entregue"&&(u.role=="comercio"?o.mid==u.id&&!isRef(o):o.eid==u.id&&!(isRef(o)&&REEMB.entregadorPerde)));
const bruto=l.reduce((s,o)=>s+(u.role=="comercio"?o.sub:o.taxa),0),taxaP=u.role=="comercio"?TAXA.comissao*l.length:0;
const liq=bruto-taxaP,sac=(u.saques||[]).reduce((s,x)=>s+x.v,0);return{n:l.length,bruto,liq,sac,saldo:liq-sac,taxaP}}
function carteira(u){return ONLINE()?carteiraOn(u):carteiraLocal(u)}
function carteiraLocal(u){const g=ganhos(u);return`<div class="card"><h3>Carteira</h3><div class="grid"><div><span class="mut">Vendas/corridas</span><br><b>${g.n}</b></div><div><span class="mut">Bruto</span><br><b>${R(g.bruto)}</b></div><div><span class="mut">Líquido${g.taxaP?" (−"+R(g.taxaP)+" comissão":""}${g.taxaP?")":""}</span><br><b>${R(g.liq)}</b></div><div><span class="mut">Saldo disponível</span><br><b class="price">${R(g.saldo)}</b></div></div></div>
<div class="card"><h3>Receber por Pix</h3><label>Chave Pix</label><input id="pix" value="${esc(u.pix||"")}" placeholder="CPF, e-mail, telefone ou chave aleatória"><label>Valor (R$)</label><input id="sv" type="number" step="1" value="${Math.floor(g.saldo)}"><button class="ok" onclick="sacar(${g.saldo})">Solicitar repasse</button>
${(u.saques||[]).slice().reverse().map(s=>`<div class="row mut"><span>${new Date(s.t).toLocaleString("pt-BR")} → ${esc(s.pix)}</span><span>${R(s.v)}</span></div>`).join("")}</div>`}
function sacar(s){const u=cur(),val=parseFloat(v("sv"));if(!v("pix"))return alert("Informe a chave Pix.");if(!val||val>s+.001)return alert("Valor inválido ou maior que o saldo.");
u.pix=v("pix");u.saques.push({v:val,pix:u.pix,t:Date.now()});save();render();alert("Repasse de "+R(val)+" enviado (simulação).")}

/* ENTREGADOR */
function entregador(u){return tabs([["entregas","📍 Entregas disponíveis"],["rota","🧭 Rota ativa"],["ganhos","💳 Meus ganhos"],["valores","💰 Valores"]])+({
entregas:()=>{const tg=`<div class="card row"><b>${u.online?"🟢 Você está online":"⚪ Você está offline"}</b><button class="${u.online?"sec":"ok"}" onclick="online()">${u.online?"Ficar offline":"Ficar online"}</button></div>`;if(!u.online)return tg+vazio("😴","Você está offline","Fique online para ver e aceitar entregas.");const l=db.orders.filter(o=>o.status=="pronto"&&!o.eid);const mine=db.orders.some(o=>o.eid==u.id&&o.status=="caminho");return tg+(mine?`<div class="card">Você tem uma entrega ativa. Veja em <b>Rota ativa</b>.</div>`:"")+(l.length?l.map(o=>{const m=U(o.mid),c=U(o.cid);return`<div class="card"><div class="row"><b>${esc(m.nome)}</b><span class="price">Você recebe ${R(o.taxa)}</span></div><div class="mut">Retirar: ${esc(m.rua)}, ${m.bairro}<br>Entregar: ${c.bairro} · ${o.km.toFixed(1)} km ${o.pago?"":"· 💵 receber "+R(tot(o))}</div><button class="ok" ${mine?"disabled":""} onclick="aceitar('${o.id}')">Aceitar entrega</button></div>`}).join(""):`${vazio("🛵","Nenhuma entrega pronta","Avisamos com um som quando chegar uma nova. A tela atualiza sozinha.")}`)},
rota:()=>{const o=db.orders.find(o=>o.eid==u.id&&o.status=="caminho");if(!o)return`<div class="card">Nenhuma entrega ativa.</div>`;const m=U(o.mid),c=U(o.cid);
const pts=[u,m,c].map(p=>pos(p)),la=pts.map(p=>p[0]),lo=pts.map(p=>p[1]),mnA=Math.min(...la)-.004,mxA=Math.max(...la)+.004,mnO=Math.min(...lo)-.004,mxO=Math.max(...lo)+.004;
const X=p=>20+(p[1]-mnO)/(mxO-mnO)*360,Y=p=>180-(p[0]-mnA)/(mxA-mnA)*160;
const path=pts.map(p=>X(p)+","+Y(p)).join(" "),dm=km(u,m),dc=o.km;
return`<div class="card"><h3>Rota da entrega #${o.id.slice(0,4)}</h3><svg viewBox="0 0 400 200" style="width:100%;background:var(--ch);border-radius:12px"><polyline points="${path}" fill="none" stroke="var(--pri)" stroke-width="4" stroke-dasharray="8 5"/>
${[["Você",pts[0],"#1971c2"],["Loja",pts[1],"#e8590c"],["Cliente",pts[2],"#2f9e44"]].map(([n,p,c])=>`<circle cx="${X(p)}" cy="${Y(p)}" r="9" fill="${c}"/><text x="${X(p)+12}" y="${Y(p)+4}" font-size="13" fill="currentColor">${n}</text>`).join("")}</svg>
<div class="navs"><div><b>🏪 ${esc(m.nome)}</b> ${precTag(m)}</div><div class="navrow">${navLinks(m)}</div></div><div class="navs"><div><b>🏠 ${esc(c.nome)}</b> ${precTag(c)}</div><div class="navrow">${navLinks(c)}</div></div>
<ol><li>Siga ${dir(pts[0],pts[1])} até <b>${esc(m.nome)}</b> – ${esc(m.rua)}, ${m.bairro} (${dm.toFixed(1)} km)</li><li>Retire o pedido #${o.id.slice(0,4)} e confira os itens</li><li>Siga ${dir(pts[1],pts[2])} até <b>${esc(c.rua)}, ${c.bairro}</b> (${dc.toFixed(1)} km)</li><li>${o.pago?"Entregue ao cliente":"Receba "+R(tot(o))+" em dinheiro"} e finalize</li></ol>
<p class="mut">Tempo estimado: ~${Math.round((dm+dc)*3+5)} min · Cliente: ${esc(U(o.cid).nome)}</p><button class="ok" onclick="setSt('${o.id}','entregue')">✅ Confirmar entrega</button></div>
<div class="card"><h3>💬 Chat com ${esc(m.nome)}</h3>${chatBox(o,"entregador")}</div>`},
ganhos:()=>carteira(u),valores}[tab]||(()=>""))()}
function aceitar(id){const o=db.orders.find(o=>o.id==id);o.eid=me;o.status="caminho";o.chat.push({f:"entregador",t:"Olá! Aceitei o pedido e estou a caminho da loja."});save();tab="rota";render()}

/* LOJA E ADMIN */
function lojaView(u){return`${localCard(u)}<div class="card"><h3>Minha loja</h3><label>Categoria</label><select id="lc">${CATS.map(c=>`<option ${u.cat==c?"selected":""}>${c}</option>`).join("")}</select><div class="row"><div style="flex:1"><label>Abre às (h)</label><input id="lo" type="number" min="0" max="23" value="${u.abre??0}"></div><div style="flex:1"><label>Fecha às (h; 24 = meia-noite)</label><input id="lf" type="number" min="1" max="24" value="${u.fecha??24}"></div></div><label>Pedido mínimo (R$)</label><input id="lm" type="number" min="0" step="1" value="${u.minimo||0}"><label><input type="checkbox" id="lp" ${u.pausa?"checked":""} style="width:auto"> Pausar loja (não receber pedidos)</label><br><br><button onclick="saveLoja()">Salvar</button> <span class="tag">${isOpen(u)?"🟢 Aberta agora":"🔒 Fechada"}</span></div>`}
function saveLojaLocal(){const u=cur();u.cat=v("lc");u.emoji=EMO[u.cat]||"🏪";u.abre=+v("lo");u.fecha=+v("lf");u.minimo=parseFloat(v("lm"))||0;u.pausa=document.getElementById("lp").checked;save();render()}
function toggLocal(id){U(id).pausa=!U(id).pausa;save();render()}
function cupomActLocal(i){db.cupons[i].ativo=!db.cupons[i].ativo;save();render()}
function addCupomLocal(){const c=v("cc").toUpperCase();if(!c||db.cupons.some(x=>x.cod==c))return alert("Informe um código novo.");db.cupons.push({cod:c,tipo:v("ct"),val:parseFloat(v("cv"))||0,ativo:true});save();render()}
function admin(u){const T=(h,rows)=>`<div class="card wrap"><table><tr>${h.map(x=>`<th>${x}</th>`).join("")}</tr>${rows}</table></div>`;
return tabs([["visao","📊 Visão geral"],["pedidos","📦 Pedidos"],["lojas","🏪 Lojas"],["reembolsos","↩️ Reembolsos"+(db.orders.some(o=>o.refund&&(o.refund.status=="pedido"||o.refund.status=="aprovado"))?" 🔴":"")],["repasses","💸 Repasses"],["enderecos","📍 Endereços"],["cupons","🎟️ Cupons"]])+({
visao:()=>{const e=db.orders.filter(o=>o.status=="entregue"&&!isRef(o)),gmv=e.reduce((s,o)=>s+tot(o),0),com=e.reduce((s,o)=>s+TAXA.comissao,0),sb=e.reduce((s,o)=>s+(o.taxa-(o.frete??o.taxa))+(o.desc||0),0);
return`<div class="grid">${[["Pedidos",db.orders.length],["Entregues",e.length],["Vendas (GMV)",R(gmv)],["Comissões",R(com)],["Cupons e frete subsidiados",R(sb)],["Resultado líquido",R(com-sb)],["Reembolsado",R(db.orders.filter(o=>o.refund&&o.refund.status=="reembolsado").reduce((t,o)=>t+o.refund.valor,0))]].map(([a,b])=>`<div class="card"><span class="mut">${a}</span><br><b class="price" style="font-size:1.4rem">${b}</b></div>`).join("")}</div>`},
pedidos:()=>T(["#","Loja","Cliente","Entregador","Status","Total","Pix",""],db.orders.slice().reverse().map(o=>`<tr><td>${o.id.slice(0,4)}</td><td>${esc(U(o.mid).nome)}</td><td>${esc(U(o.cid).nome)}</td><td>${o.eid?esc(U(o.eid).nome):"—"}</td><td>${ST[o.status]}</td><td>${R(tot(o))}</td><td>${o.pixTx||"—"}</td><td>${o.status!="entregue"&&o.status!="cancelado"?`<button class="sec" onclick="setSt('${o.id}','cancelado')">Cancelar</button>`:""}</td></tr>`).join("")||"<tr><td colspan=8>Sem pedidos.</td></tr>"),
lojas:()=>T(["Loja","Categoria","Nota","Horário","Status",""],db.users.filter(x=>x.role=="comercio").map(m=>`<tr><td>${esc(m.nome)}</td><td>${m.cat}</td><td>${nota(m)}</td><td>${hor(m)}</td><td>${isOpen(m)?"🟢 Aberta":"🔒 Fechada"}</td><td><button class="sec" onclick="togg('${m.id}')">${m.pausa?"Reativar":"Pausar"}</button></td></tr>`).join("")),
reembolsos:()=>T(["Data","Pedido","Loja","Cliente","Valor","Forma","Motivo","Status",""],db.orders.filter(o=>o.refund).sort((a,b)=>b.refund.t-a.refund.t).map(o=>`<tr><td>${new Date(o.refund.t).toLocaleString("pt-BR")}</td><td>${o.id.slice(0,4)}</td><td>${esc(U(o.mid).nome)}</td><td>${esc(U(o.cid).nome)}</td><td>${R(o.refund.valor)}</td><td>${esc(o.refund.forma)}</td><td>${esc(o.refund.motivo)}${o.refund.resp?" · "+esc(o.refund.resp):""}</td><td>${RST[o.refund.status]}</td><td>${o.refund.status=="pedido"?`<button class="ok" onclick="refDecide('${o.id}',true,'admin')">Aprovar</button> <button class="sec" onclick="refDecide('${o.id}',false,'admin')">Recusar</button>`:o.refund.status=="aprovado"?`<button class="ok" onclick="refPagar('${o.id}')">Efetuar reembolso</button>`:""}</td></tr>`).join("")||"<tr><td colspan=9>Nenhum reembolso.</td></tr>"),
repasses:()=>{const r=[];db.users.forEach(x=>(x.saques||[]).forEach(s=>r.push({...s,n:x.nome,r:x.role})));r.sort((a,b)=>b.t-a.t);return T(["Data","Quem","Perfil","Pix","Valor"],r.map(s=>`<tr><td>${new Date(s.t).toLocaleString("pt-BR")}</td><td>${esc(s.n)}</td><td>${s.r}</td><td>${esc(s.pix)}</td><td>${R(s.v)}</td></tr>`).join("")||"<tr><td colspan=5>Nenhum repasse solicitado.</td></tr>")},
enderecos:geoAdminView,
cupons:()=>`<div class="card"><h3>Novo cupom</h3><input id="cc" placeholder="CÓDIGO"><select id="ct"><option value="pct">% de desconto nos produtos</option><option value="frete">Frete grátis</option></select><input id="cv" type="number" placeholder="Valor (%)"><button onclick="addCupom()">Criar</button></div>`+T(["Código","Tipo","Valor","Status",""],db.cupons.map((c,i)=>`<tr><td>${esc(c.cod)}</td><td>${c.tipo=="pct"?"% off":"Frete grátis"}</td><td>${c.tipo=="pct"?c.val+"%":"—"}</td><td>${c.ativo?"Ativo":"Inativo"}</td><td><button class="sec" onclick="cupomAct(${i})">${c.ativo?"Desativar":"Ativar"}</button> <button class="sec" onclick="cupomDel(${i})">Remover</button></td></tr>`).join(""))}[tab]||(()=>""))()}

/* BOT – Bruninho (assistente do CabEntrega) */
const BRU="bruninho-mochila-busto.webp";
let botInit=0,botNome="",botUlt="",botFalhas=0,botQ=Promise.resolve();
const nz=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9$\s]/g," ").replace(/\s+/g," ").trim();
const pick=a=>a[Math.floor(Math.random()*a.length)];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const saud=()=>{const h=new Date().getHours();return h<5?"Boa noite":h<12?"Bom dia":h<18?"Boa tarde":"Boa noite"};
const botEu=()=>{try{return cur()}catch(e){return null}};
const botPapel=()=>{const u=botEu();return u?u.role:""};
const botTratar=()=>botNome?", "+botNome:"";
const botLojas=()=>{try{return db.users.filter(x=>x.role=="comercio")}catch(e){return[]}};
const botBairros=()=>Object.keys(BA).join(", ");

const BOT_STOP=new Set("para como qual quais quero queria tem ter tudo isso essa esse esta voce voces vende vendem mais menos algum alguma onde quanto custa preco valor loja lojas pedir pedido comprar procuro busco busca sobre uma uns umas das dos nas nos com sem por que the".split(" "));

/* Busca lojas e pratos no cardápio real do site */
function botBusca(txt){
  const toks=nz(txt).split(" ").filter(w=>w.length>=4&&!BOT_STOP.has(w)).map(w=>w.replace(/s$/,""));
  if(!toks.length)return null;
  let db_;try{db_=db}catch(e){return null}
  const achados=[];
  db_.menu.forEach(i=>{const lj=db_.users.find(u=>u.id==i.mid);if(!lj)return;const alvo=nz(i.nome+" "+(i.desc||"")+" "+(i.cat||"")+" "+(lj.cat||""));if(toks.some(t=>alvo.includes(t)))achados.push({i,lj})});
  const lojas=db_.users.filter(u=>u.role=="comercio"&&toks.some(t=>nz(u.nome+" "+(u.cat||"")).includes(t)));
  if(!achados.length&&!lojas.length)return null;
  const linhas=[];
  achados.slice(0,4).forEach(({i,lj})=>linhas.push("• "+i.nome+" – "+R(i.preco)+" ("+lj.nome+(isOpen(lj)?"":", fechada agora")+")"));
  if(!linhas.length)lojas.slice(0,4).forEach(l=>linhas.push("• "+l.nome+" ("+(l.cat||"Loja")+")"+(isOpen(l)?" – aberta agora 🟢":" – fechada agora 🔒")));
  return["Achei isso pra você 😋\n"+linhas.join("\n"),"É só entrar na aba Empresas, abrir a loja e adicionar ao carrinho. Quer que eu explique o passo a passo do pedido?"];
}

const INT=[
/* id, regex (texto sem acento), resposta (string | array | função), chips */
["nome",/(meu nome e|me chamo|pode me chamar de|meu nome eh)\s+([a-z]+)/,t=>{const m=t.match(/(?:meu nome e|me chamo|pode me chamar de|meu nome eh)\s+([a-z]+)/);botNome=m?m[1].charAt(0).toUpperCase()+m[1].slice(1):"";return["Prazer, "+botNome+"! 🤝 Anota aí: qualquer dúvida sobre o CabEntrega, é só chamar o Bruninho.","Quer que eu te mostre como fazer seu primeiro pedido?"]},["Como faço um pedido?","Taxa de entrega","Cupons"]],
["quem",/(quem e voce|quem eh voce|seu nome|como voce se chama|voce e (um )?(robo|bot|ia|humano|real|gente|pessoa)|e voce quem|o que voce faz|voce trabalha|pra que serve voce)/,()=>["Eu sou o Bruninho, o entregador mascote do CabEntrega! 🛵🎒 Sou um assistente virtual, então não durmo nunca e não cobro taxa de resposta 😄","Conheço o site de cabo a rabo: pedidos, pagamento, taxas, cupons, como ser entregador ou vender com a gente. É só perguntar!"],["Como faço um pedido?","Quero ser entregador","Quero vender"]],
["estado",/(tudo bem|tudo bom|como vai|como voce esta|como vc esta|como vc ta|tudo certo|ta bem|esta bem|td bem)/,()=>[pick(["Tudo ótimo por aqui! 😄 Mochila arrumada, moto abastecida e pronto pra te ajudar.","Tudo joia! 🛵 Hoje o dia tá cheio de entrega, mas sempre tenho tempo pra você."])+" E você, como está?"],["Como faço um pedido?","O que pedir hoje?","Cupons"]],
["obrigado",/(obrigad|valeu|vlw|agradeco|brigad|show de bola|ajudou|perfeito|top demais|muito bom|massa demais)/,()=>[pick(["Imagina"+botTratar()+"! Foi um prazer ajudar 😊","Tamo junto"+botTratar()+"! 🤜🤛","De nada"+botTratar()+"! Pra isso eu tô aqui 🛵"])+" Se pintar mais alguma dúvida, é só chamar."],["Como faço um pedido?","Cupons"]],
["tchau",/(tchau|ate mais|ate logo|falou|fui|flw|ate amanha|bom descanso|boa noite pra voce)/,()=>[pick(["Até mais"+botTratar()+"! Bom apetite e boas entregas! 🍕🛵","Falou"+botTratar()+"! Quando bater a fome, o Bruninho tá por aqui 😄"])],[]],
["elogio",/(voce e (legal|top|demais|bom|otimo|fera|inteligente|esperto|simpatico)|gostei de voce|te amo|amei voce|voce e demais|adorei)/,()=>["Ai, você vai me fazer corar debaixo do capacete! 😳🛵 Obrigado pelo carinho"+botTratar()+"! Bora matar essa fome? Posso te ajudar com algum pedido?"],["O que pedir hoje?","Como faço um pedido?"]],
["piada",/(piada|conta uma|me faca rir|algo engracado|faz rir|brincadeira)/,()=>[pick(["Por que o motoboy nunca perde o jogo? Porque ele sempre chega no tempo certo e ainda entrega o resultado! 😂🛵","O que a pizza disse pro entregador? \"Vai com calma, que eu tô quente!\" 🍕🔥","Qual é o esporte favorito do entregador? Corrida… de endereço! 😆"]),"Agora me diz: bateu a fome ou ainda é só risada?"],["O que pedir hoje?","Como faço um pedido?"]],
["humor_neg",/(idiota|burro|inutil|lixo|droga|porcaria|odeio|pessimo|horrivel)/,()=>["Poxa"+botTratar()+", sinto muito que eu não tenha ajudado direito 😔 Me conta com calma o que você precisa que eu tento de novo, ok?"],["Como faço um pedido?","Falar com a loja ou entregador","Taxa de entrega"]],
["pedido",/(fazer (um )?pedido|fazer pedido|como (faz|faco|fazer|que faz|que faco|posso|eu faco|eu posso|se faz|funciona).*(pedir|pedido|comprar|compra)|como (pedir|comprar)|quero (pedir|comprar|fazer)|queria (pedir|comprar|fazer)|quero fazer um pedido|passo a passo|primeiro pedido|como usar|como utilizar|como funciona o (site|app|cabentrega)|nao sei (pedir|usar)|como peco|como que peco|onde peco|pedir comida|como realizar|realizar (um )?pedido)/,()=>{const p=botPapel(),logado=p=="cliente";const l=[logado?"Você já está logado, então é só seguir:":"Pedir é facinho! 🛵 Olha o passo a passo:"];let n=1;if(!logado)l.push((n++)+"️⃣ Digite sua rua e bairro na página inicial e clique em Ver lojas (ou crie sua conta como Cliente).");l.push((n++)+"️⃣ Na aba Empresas, escolha uma loja. Dá pra filtrar por categoria ou buscar pelo prato.");l.push((n++)+"️⃣ Abra o cardápio, toque nos itens (com adicionais, se tiver) e vá em Ir para o carrinho.");l.push((n++)+"️⃣ Aplique um cupom se tiver, escolha Pix, cartão ou dinheiro e confirme.");l.push((n++)+"️⃣ Acompanhe em Meus pedidos até chegar na sua porta 🎉");return[l.join("\n"),"Dica: no seu 1º pedido a entrega é grátis! Quer saber sobre pagamento ou cupons?"]},["Formas de pagamento","Cupons","Taxa de entrega","Tempo de entrega"]],
["cadastro",/(cadastr|criar (minha )?conta|abrir conta|registr|inscrev|como entro|como me cadastro|nao tenho conta|sem conta)/,()=>["Pra criar sua conta é rapidinho: clique em Entrar no topo do site, depois em Criar conta. Escolha se você é Cliente, Entregador ou Comércio e informe seu endereço (rua, número e bairro) 📍","Pronto, já dá pra usar! Quer saber como fazer o primeiro pedido?"],["Como faço um pedido?","Quero ser entregador","Quero vender"]],
["senha",/(senha|esqueci|nao consigo entrar|nao consigo logar|login|logar|recuperar conta)/,()=>["Sem estresse"+botTratar()+"! Na tela de Entrar, clique em \"Esqueci minha senha\", informe seu e-mail cadastrado e crie uma nova senha 🔑","Se o problema for outro (e-mail não reconhecido, por exemplo), confira se digitou certinho ou crie uma conta nova."],["Criar conta","Como faço um pedido?"]],
["taxa",/(taxa|frete|quanto (custa|cobra|e|fica|paga).*(entrega|entregar)|valor (da|de) entrega|custo (da|de) entrega|preco (da|de) entrega|entrega (custa|e paga|cobra)|quanto e a entrega|cobram entrega|entrega gratis|motoboy cobra)/,()=>["A taxa é calculada pela distância entre a loja e você, sem surpresa: "+R(TAXA.base)+" até "+TAXA.kmIncl+" km + "+R(TAXA.kmExtra)+" por km extra. Exemplos: 3 km = "+R(taxa(3))+" · 5 km = "+R(taxa(5))+".","O valor exato aparece em cada loja e no carrinho antes de você confirmar. E o 1º pedido tem frete grátis! 🎉"],["Cupons","Tempo de entrega","Como faço um pedido?"]],
["cupom",/(cupom|cupon|desconto|promo|oferta|codigo|barato|economizar|gratis)/,()=>{let c=[];try{c=(db.cupons||[]).filter(x=>x.ativo)}catch(e){}const ls=c.map(x=>"• "+x.cod+(x.tipo=="pct"?" – "+x.val+"% de desconto nos produtos":" – frete grátis")).join("\n");return[(ls?"Cupons ativos agora 🎟️\n"+ls:"No momento não tem cupom ativo, mas fica de olho que sempre rola novidade!"),"Digite o código no campo de cupom do carrinho e clique em Aplicar. E lembra: no seu 1º pedido o frete já sai de graça!"]},["Taxa de entrega","Formas de pagamento","Como faço um pedido?"]],
["pagamento",/(pix|cartao|credito|debito|dinheiro|troco|pagar|pagamento|forma de pag|formas de pag|como pago|aceita|maquininha|qr code|qrcode)/,()=>["Você escolhe no carrinho, na hora de fechar o pedido 💳\n• Pix: gera um QR Code (ou código copia e cola) com o valor certinho\n• Cartão: simulado por enquanto, os dados não são salvos\n• Dinheiro: paga ao entregador na entrega","Se for pagar em dinheiro, o entregador recebe o valor total do pedido na porta. Ficou com alguma dúvida?"],["Cupons","Taxa de entrega","Como faço um pedido?"]],
["horario",/(horario|hora que (abre|fecha)|abre|fecha|aberto|aberta|fechado|fechada|funciona ate|funcionamento|que horas)/,()=>{let a=[];try{a=botLojas().filter(isOpen).slice(0,4).map(l=>"• "+l.nome+" ("+hor(l)+")")}catch(e){}return["Cada loja define o próprio horário. Lojas fechadas aparecem com 🔒 e só aceitam pedido quando reabrirem."+(a.length?"\nAbertas agora:\n"+a.join("\n"):"\nNo momento não achei loja aberta, mas veja o horário de cada uma na página de Empresas."),"Na lista de lojas você vê o horário de funcionamento de todas."]},["O que pedir hoje?","Como faço um pedido?"]],
["tempo",/(tempo|demora|demorar|demorando|quanto tempo|quando chega|prazo|chega rapido|previsao|minutos|atras|atrasado|atrasou)/,()=>["O tempo estimado aparece em cada loja e no seu pedido. Em geral fica entre 15 e 25 minutos mais uns 4 minutos por km de distância ⏱️","Você acompanha cada etapa em Meus pedidos: aguardando loja, em preparo, pronto, a caminho e entregue. Se demorar demais, você pode falar com a loja ou com o entregador pelo chat do pedido."],["Acompanhar pedido","Falar com a loja ou entregador"]],
["acompanhar",/(acompanh|rastrear|rastreio|onde (esta|ta|fica) (meu|o) pedido|status|meus pedidos|cade (meu|o) pedido|ver (meu )?pedido)/,()=>{let extra="";try{const u=botEu();if(u&&u.role=="cliente"){const ps=db.orders.filter(o=>o.cid==u.id&&o.status!="entregue"&&o.status!="cancelado");if(ps.length){const o=ps[ps.length-1];extra="\nSeu pedido mais recente em "+U(o.mid).nome+" está: "+ST[o.status]+"."}}}catch(e){}return["Na aba Meus pedidos você vê tudo em tempo real: Aguardando loja → Em preparo → Pronto → Saiu para entrega → Entregue ✅"+extra,"Quando o pedido chega, dá pra avaliar a loja com estrelas ⭐ e até pedir de novo com um clique."]},["Cancelar pedido","Falar com a loja ou entregador","Tempo de entrega"]],
["cancelar",/(cancel|desist|errei o pedido|pedi errado|nao quero mais|desfazer pedido|arrependi)/,()=>["Dá pra cancelar na aba Meus pedidos, mas só enquanto o status estiver em Aguardando loja. Depois que a loja aceita e começa a preparar, não dá mais pra cancelar pelo site.","Se já passou dessa etapa, ou se o pedido teve problema, use o botão Solicitar reembolso em Meus pedidos (até "+REEMB.dias+" dias). A loja analisa e, se aprovado, o valor volta pra você 🙏"],["Falar com a loja ou entregador","Acompanhar pedido"]],
["avaliar",/(avali|\bnotas?\b|estrela|feedback|elogiar|reclamar da loja)/,()=>["Depois que o pedido é entregue, aparece na aba Meus pedidos a opção de dar de 1 a 5 estrelas ⭐ pra loja. A nota ajuda outros clientes a escolher bem!"],["Pedir de novo","Como faço um pedido?"]],
["repetir",/(pedir de novo|repetir|de novo o pedido|mesmo pedido|refazer|ultimo pedido)/,()=>["Gostou e quer repetir? 😋 Em Meus pedidos, nos pedidos já entregues, tem o botão \"Pedir de novo\" que já monta o carrinho pra você."],["Como faço um pedido?","Formas de pagamento"]],
["favoritos",/(favorit|coracao|salvar loja|guardar loja)/,()=>["Toque no coração ♡ no canto do cartão da loja pra favoritá-la. As favoritas sobem pro topo da lista pra você achar rapidinho!"],["Como faço um pedido?"]],
["bebida",/(alcool|alcoolica|\bidade\b|maior de idade|18 anos|menor de idade|\bmenor\b)/,()=>["Nas lojas de bebidas, antes de finalizar o pedido, você precisa declarar que tem 18 anos ou mais. Venda de bebida alcoólica é só pra maiores de idade, tá? 🍺🔞"],["Como faço um pedido?","O que pedir hoje?"]],
["minimo",/(minimo|pedido minimo|valor minimo|compra minima)/,()=>["Algumas lojas têm pedido mínimo. Quando é o caso, aparece no topo do cardápio e no carrinho, com o quanto falta pra completar. Se não atingir, o botão de confirmar fica bloqueado até você adicionar mais itens."],["Como faço um pedido?","Taxa de entrega"]],
["bairros",/(bairro|cidade|regiao|onde (voces )?(atend|entreg)|atendem|atende|cobertura|area de entrega|entregam em|zona rural|cabeceiras|outras cidades|minha cidade)/,()=>["Hoje o CabEntrega atende Cabeceiras, Goiás 📍 Bairros: "+botBairros()+". Em breve, mais cidades!","Na página inicial é só digitar sua rua e escolher o bairro pra ver as lojas perto de você."],["Taxa de entrega","Como faço um pedido?"]],
["sugestao",/(o que pedir|o que comer|to com fome|estou com fome|bateu fome|fome|sugest|recomend|indica|me ajuda a escolher|nao sei o que|o que tem de bom|o que tem|quais lojas|que lojas|lojas abertas|melhor loja|melhores lojas|lojas disponiveis)/,()=>{let l=[];try{l=botLojas().filter(isOpen)}catch(e){}const ls=l.slice(0,5).map(x=>"• "+(x.emoji||"🏪")+" "+x.nome+" ("+(x.cat||"Loja")+", nota "+nota(x)+")").join("\n");return[ls?"Bateu a fome? 🤤 Olha o que está aberto agora:\n"+ls:"Pelo horário, as lojas estão fechadas agora, mas dá uma olhada na aba Empresas e veja quando cada uma abre.","Quer pizza, lanche, bebida ou mercado? Me fala que eu procuro no cardápio pra você!"]},["Pizza","Lanches","Bebidas","Mercado"]],
["entregador",/(entregador|motoboy|motoqueiro|trabalhar|trabalhe conosco|vaga|quero entregar|ser entregador|como entregar|ganhar dinheiro|quanto ganha|ganha o entregador|entrar pro time|\bmoto\b)/,()=>["Quer rodar com o time do CabEntrega? 🛵 É assim:\n1️⃣ Crie sua conta como Entregador\n2️⃣ Na aba Entregas disponíveis, clique em Ficar online\n3️⃣ Aceite um pedido que a loja marcou como pronto\n4️⃣ Siga a Rota ativa: loja → cliente, e confirme a entrega\n5️⃣ O saldo cai em Meus ganhos e você saca via Pix","E o melhor: o entregador recebe 100% da taxa de entrega, sem desconto da plataforma! 💪"],["Meus ganhos e saque","Rota do entregador","Taxa de entrega"]],
["comercio",/(vender|quero vender|parceir|cadastrar (meu )?(comercio|loja|negocio|restaurante)|abrir (minha )?loja|meu comercio|minha loja|sou comerciante|comerciante|lojista|dono de|quero anunciar|anunciar|colocar (meu|minha))/,()=>["Quer vender com a gente? 🏪 Veja como é simples:\n1️⃣ Crie sua conta como Comércio e escolha a categoria\n2️⃣ Monte seu cardápio na aba Cardápio (nome, descrição, categoria, preço e adicionais)\n3️⃣ Quando chegar pedido, clique em Aceitar e preparar e depois em Marcar como pronto\n4️⃣ Um entregador pega e leva ao cliente\n5️⃣ Você recebe pela aba Recebimentos, via Pix","A plataforma cobra só "+R(TAXA.comissao)+" por entrega concluída. Em Minha loja você define horário, pedido mínimo e pode pausar quando quiser."],["Como montar o cardápio","Receber pagamentos","Quero ser entregador"]],
["cardapio",/(cardapio|\bmenu\b|adicionar (item|produto|prato)|remover (item|produto)|produto|adicional|montar (o )?cardapio|editar (o )?cardapio|preco do item)/,()=>["Se você é comerciante, é na aba Cardápio: preencha nome, descrição, categoria, preço e, se quiser, adicionais no formato nome:preço (ex.: Borda catupiry:6, Bacon:4). Pra tirar um item, é só clicar em Remover.","Se você é cliente, é só abrir a loja pra ver o cardápio completo 😋"],["Quero vender","Como faço um pedido?"]],
["carteira",/(receber|sacar|saque|repasse|ganhos|carteira|saldo|recebimento|recebo|meu dinheiro|pix.*(receber|chave)|chave pix)/,()=>["Pra receber 💸 vá na aba Recebimentos (comerciante) ou Meus ganhos (entregador). Lá você vê bruto, líquido e saldo, informa sua chave Pix (CPF, e-mail, telefone ou aleatória), o valor e solicita o repasse.","No comércio, a comissão de "+R(TAXA.comissao)+" por entrega concluída já é descontada do líquido."],["Quero ser entregador","Quero vender"]],
["rota",/(rota|mapa|caminho|gps|localizacao|como chegar|endereco da loja|endereco exato|quadra|lote|navegar|como o entregador acha)/,()=>["Entregadores veem a Rota ativa depois de aceitar uma entrega 🧭 Ela mostra o mapa, o passo a passo e botões pra abrir o Google Maps ou o Waze direto na loja e na casa do cliente. Pra chegar na porta, o cliente informa rua, número, quadra e lote no cadastro e pode marcar a localização exata pelo GPS (no carrinho ou no cadastro)."],["Quero ser entregador","Meus ganhos e saque"]],
["chat",/(chat|falar com (a )?(loja|entregador|comerciante|cliente)|mensagem|conversar com (a )?(loja|entregador)|contato com (a )?(loja|entregador)|falar com a loja)/,()=>["Cada pedido tem um chat próprio 💬 Assim que o entregador aceita a entrega, ele e a loja conversam por ali (botão Falar com entregador). Útil pra tirar dúvida de endereço, item ou atraso."],["Acompanhar pedido","Tempo de entrega"]],
["suporte",/(suporte|atendente|atendimento|pessoa de verdade|humano|ajuda humana|reclamacao|reclamar|problema|erro|bug|travou|nao funciona|nao carrega|nao consigo|deu errado|pedido errado|veio errado|veio faltando|nao chegou|nao recebi|cobrado errado|estorno|reembolso|devolver)/,()=>["Poxa"+botTratar()+", sinto muito por esse perrengue 😔 Vamos resolver!","Se o problema é com um pedido (item errado, falta de algo, atraso), fale com a loja ou o entregador pelo chat do pedido — é o jeito mais rápido. Se for erro no site, tenta recarregar a página e entrar de novo. Me conta mais o que aconteceu que eu tento te orientar."],["Falar com a loja ou entregador","Acompanhar pedido","Cancelar pedido"]],
["docs",/(privacidade|termos|lgpd|dados pessoais|politica|seguranca dos dados|meus dados)/,()=>["Lá no rodapé do site tem a Política de privacidade e os Termos de uso 📄 É só clicar pra ler. Resumindo: seus dados servem só pra operar o serviço e não são vendidos."],["Como faço um pedido?"]],
["ajuda",/^(me ajuda|ajuda|ajudar|ajuda ai|preciso de ajuda|socorro|help|duvida|tenho uma duvida|tenho duvida|tenho uma pergunta|posso perguntar|queria saber|quero saber)\s*$/,()=>["Claro"+botTratar()+", pode mandar! 😄 Eu ajudo com:\n• Como fazer um pedido\n• Taxa de entrega e tempo\n• Pagamento (Pix, cartão, dinheiro) e cupons\n• Acompanhar ou cancelar pedido\n• Ser entregador ou vender no CabEntrega","Qual dessas é a sua dúvida?"],["Como faço um pedido?","Taxa de entrega","Quero ser entregador","Quero vender"]],
["sim",/^(sim|s|claro|quero|pode|pode ser|bora|vamos|manda|manda ai|ok pode|uhum|aham|isso|isso mesmo|quero sim|por favor)$/,()=>null,[]],
["nao",/^(nao|n|nao obrigado|nao quero|agora nao|deixa|deixa pra la|so isso|era so isso)$/,()=>["Tranquilo"+botTratar()+"! Se precisar de qualquer coisa, é só chamar o Bruninho 🛵"],[]],
["ok",/^(ok|okay|entendi|certo|beleza|blz|ta|ta bom|tendi|uhum entendi|hm|hmm|ah ta|sei)$/,()=>["Show! 👍 Mais alguma dúvida que eu possa ajudar?"],["Como faço um pedido?","Cupons","Taxa de entrega"]]
];

/* o que acontece quando a pessoa responde "sim" */
const BOT_SEGUE={pedido:"pagamento",pagamento:"cupom",cupom:"taxa",taxa:"cupom",tempo:"acompanhar",entregador:"carteira",comercio:"cardapio",cardapio:"comercio",sugestao:"pedido",cadastro:"pedido",estado:"sugestao",elogio:"sugestao",piada:"sugestao",obrigado:"pedido",nome:"pedido",bairros:"pedido",busca:"pedido"};
const BOT_PRIO=["nome","quem","sim","nao","ok","ajuda","pedido","cadastro","senha","suporte","entregador","comercio","carteira","cardapio","rota","chat","cancelar","repetir","acompanhar","avaliar","favoritos","bebida","minimo","taxa","cupom","pagamento","horario","tempo","bairros","sugestao","docs","estado","obrigado","tchau","elogio","piada","humor_neg"];

const botSaud=/\b(oi+e*|oie|ola|opa|eae|e ai|salve|fala (ai|bruninho)|hey|hello|ola ola|bom dia|boa tarde|boa noite|bruninho|oii+)\b/;
const BOT_PEDIR=[/\b(como|quero|queria|posso|preciso|faco|fazer|faz|passo|sei|onde|ensina|explica|ajuda)\b/,/\b(pedir|pedido|pedidos|comprar|compra|peco|pedi)\b/];
function botEscolher(t){
  const cand=[];
  INT.forEach(([id,re,fn,ch])=>{const m=t.match(new RegExp(re.source,re.flags.includes("g")?re.flags:re.flags+"g"));if(m){cand.push({id,fn,ch,score:m.reduce((s,x)=>s+x.length,0)*10-BOT_PRIO.indexOf(id)})}});
  if(!cand.some(c=>c.id=="pedido")&&BOT_PEDIR.every(r=>r.test(t))&&!/(cancel|acompanh|demor|atras|chegou|errado|status|repet|de novo)/.test(t)){const p=INT.find(x=>x[0]=="pedido");cand.push({id:"pedido",fn:p[2],ch:p[3],score:35})}
  cand.sort((a,b)=>b.score-a.score);return cand[0]||null;
}
function botResposta(txt){
  const t=nz(txt);const ehSaud=botSaud.test(t);
  const mt=t.match(/\b(bom dia|boa tarde|boa noite)\b/);
  let ola;
  if(mt){ola=pick(["Opa, "+mt[1]+botTratar()+"!","E aí, "+mt[1]+botTratar()+"!","Fala"+botTratar()+", "+mt[1]+"!"])+" 😄"}
  else if(ehSaud)ola=pick(["Opa"+botTratar()+"! Tudo bem? 😄","E aí"+botTratar()+"! Que bom te ver por aqui 🛵","Oi"+botTratar()+"! Bruninho na área 🎒"]);
  let ch=null,corpo=null,id=null;
  const c=botEscolher(t);
  if(c){id=c.id;
    if(id=="sim"){const prox=BOT_SEGUE[botUlt];const alvo=INT.find(x=>x[0]==prox);if(alvo){id=prox;corpo=alvo[2](t);ch=alvo[3]}else{corpo=["Boa! Então me diz: você quer saber sobre pedido, taxa, pagamento, ser entregador ou vender com a gente?"];ch=["Como faço um pedido?","Taxa de entrega","Quero ser entregador","Quero vender"]}}
    else{corpo=c.fn(t);ch=c.ch}
  }
  if(!corpo){const b=botBusca(txt);if(b&&!ehSaud){id="busca";corpo=b;ch=["Como faço um pedido?","Taxa de entrega","Formas de pagamento"]}}
  if(!corpo&&ehSaud){const p=botEu();corpo=[ (p&&(p.role=="cliente"||p.role=="entregador")?"Tudo certo por aí, "+p.nome.split(" ")[0]+"? ":"")+"Eu sou o Bruninho e posso te ajudar com pedidos, taxas, pagamento, cupons, e também com como ser entregador ou vender no CabEntrega. Por onde quer começar?"];ch=["Como faço um pedido?","O que pedir hoje?","Cupons","Quero ser entregador"];id="saudacao"}
  if(!corpo&&/(pizza|lanche|bebida|mercado|acai|sobremesa|doce|refri|suco|hamburguer|burger|pastel|ofertas?)/.test(t)){id="busca";corpo=["Hmm, não achei nada disso no cardápio agora 😕 Pode ser que a loja esteja fechada ou ainda não tenha chegado no CabEntrega. Em breve vem mais loja por aí!","Dá uma olhada na aba Empresas pra ver o que está disponível. Quer uma sugestão do que tem aberto?"];ch=["O que pedir hoje?","Como faço um pedido?"]}
  if(!corpo){botFalhas++;id="";corpo=botFalhas>1?["Hmm, ainda não entendi bem 😅 Tenta me perguntar de outro jeito, por exemplo: \"como faço um pedido?\", \"quanto é a taxa?\" ou \"quero ser entregador\".","Se for algo do seu pedido, o chat com a loja ou o entregador resolve na hora."]:[pick(["Eita"+botTratar()+", essa eu não peguei direito 🤔","Opa, não entendi essa. Pode reformular pra mim?"])+" Eu ajudo com pedido, taxa, pagamento, cupom, entregas, cardápio e cadastro de lojas e entregadores."];ch=["Como faço um pedido?","Taxa de entrega","Formas de pagamento","Quero ser entregador"]}
  else botFalhas=0;
  if(ola&&id!="saudacao")corpo=[ola].concat(corpo);
  else if(ola&&id=="saudacao")corpo=[ola].concat(corpo);
  botUlt=id||botUlt;
  return{msgs:corpo,chips:ch||[]};
}

function botToggle(){const b=document.getElementById("botbox");b.style.display=b.style.display=="block"?"none":"block";if(!botInit){botInit=1;const u=botEu();const nm=u&&(u.role=="cliente"||u.role=="entregador")?", "+u.nome.split(" ")[0]:"";botSay(["Opa"+nm+", "+saud().toLowerCase()+"! Eu sou o Bruninho, entregador do CabEntrega 🛵",pick(["Pode me perguntar o que quiser sobre o site: como fazer um pedido, taxas, pagamento, cupons, ser entregador ou vender com a gente.","Posso te explicar desde o primeiro pedido até como receber pelo Pix. Bora?"])],["Como faço um pedido?","Taxa de entrega","Formas de pagamento","Quero ser entregador"])}}
function botAdd(t,u){const m=document.getElementById("botmsgs"),p=document.createElement("p");p.textContent=t;if(u){p.className="u";m.appendChild(p)}else{const r=document.createElement("div");r.className="br";r.innerHTML=`<img src="${BRU}" alt="" width="32" height="32">`;r.appendChild(p);m.appendChild(r)}m.scrollTop=m.scrollHeight;return p}
function botChips(a){const c=document.getElementById("chips");c.innerHTML="";(a||[]).slice(0,4).forEach(t=>{const b=document.createElement("button");b.className="sec";b.textContent=t;b.addEventListener("click",()=>botAsk(t));c.appendChild(b)})}
function botSay(msgs,chips){botChips([]);botQ=botQ.then(async()=>{const m=document.getElementById("botmsgs");for(const t of msgs){const r=document.createElement("div");r.className="br";r.innerHTML=`<img src="${BRU}" alt="" width="32" height="32"><p class="ty"><i></i><i></i><i></i></p>`;m.appendChild(r);m.scrollTop=m.scrollHeight;await wait(Math.min(1500,450+t.length*9));r.remove();botAdd(t);await wait(150)}botChips(chips)})}
function botAsk(t){t=String(t).trim();if(!t)return;botAdd(t,1);const r=botResposta(t);botSay(r.msgs,r.chips)}
function botSend(){const i=document.getElementById("botin");if(i.value.trim()){botAsk(i.value.trim());i.value=""}}
document.getElementById("botin").addEventListener("keydown",e=>{if(e.key==="Enter")botSend()});

const MOTO=`<svg class="moto" viewBox="0 0 200 150" role="img" aria-label="Motoboy entregando"><ellipse cx="100" cy="144" rx="84" ry="5" fill="#000" opacity=".12"/><g stroke="#1b1b1b" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"><path d="M4 66h16M0 86h18M6 106h12"/></g><rect x="24" y="82" width="46" height="6" rx="3" fill="#1b1b1b"/><rect x="22" y="38" width="50" height="46" rx="8" fill="#ffd23f"/><rect x="22" y="38" width="50" height="12" rx="6" fill="#f2b705"/><text x="47" y="76" text-anchor="middle" font-family="Sora,Inter,sans-serif" font-weight="800" font-size="24" fill="#1b1b1b">C</text><circle cx="50" cy="118" r="24" fill="#1b1b1b"/><g class="wh"><circle cx="50" cy="118" r="12" fill="#cbd5e1"/><path d="M50 107v22M39 118h22" stroke="#1b1b1b" stroke-width="2"/></g><circle cx="50" cy="118" r="3.5" fill="#1b1b1b"/><circle cx="160" cy="118" r="24" fill="#1b1b1b"/><g class="wh"><circle cx="160" cy="118" r="12" fill="#cbd5e1"/><path d="M160 107v22M149 118h22" stroke="#1b1b1b" stroke-width="2"/></g><circle cx="160" cy="118" r="3.5" fill="#1b1b1b"/><path d="M132 82L160 118" stroke="#1b1b1b" stroke-width="5" stroke-linecap="round"/><path d="M130 84L126 68" stroke="#6b7280" stroke-width="4" stroke-linecap="round"/><path d="M126 68l14-4" stroke="#1b1b1b" stroke-width="5" stroke-linecap="round"/><path d="M136 96Q160 82 184 96" stroke="#ffd23f" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M52 106L64 90H128L140 98L132 108H62Z" fill="#ffd23f"/><path d="M62 84Q86 76 112 84L110 92H62Z" fill="#1b1b1b"/><circle cx="92" cy="108" r="9" fill="#4b5563"/><path d="M52 114L96 116" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/><circle cx="141" cy="86" r="5" fill="#fff" stroke="#f2b705" stroke-width="2"/><path d="M90 84L112 98L108 112" stroke="#2b3445" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="102" y="108" width="16" height="7" rx="3" fill="#1b1b1b"/><path d="M84 84L98 48Q108 42 114 50L110 86Z" fill="#1b1b1b"/><path d="M90 70L106 74" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/><path d="M108 54L124 62L134 68" stroke="#1b1b1b" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="112" cy="36" r="14" fill="#ffd23f"/><rect x="112" y="30" width="16" height="10" rx="5" fill="#1b1b1b"/><path d="M116 33h8" stroke="#fff" stroke-opacity=".6" stroke-width="2" stroke-linecap="round"/></svg>`;
/* EXTRAS */
function online(){const u=cur();u.online=!u.online;save();render()}
function reorder(id){const o=db.orders.find(x=>x.id==id);if(!isOpen(U(o.mid)))return alert("A loja está fechada agora.");cart={mid:o.mid,items:{}};o.itens.forEach(i=>{if(i.k&&LN(i.k))cart.items[i.k]=i.q});tab="carrinho";render()}
let lastAv=0;
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=880;g.gain.setValueAtTime(.2,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.6);o.start();o.stop(a.currentTime+.6)}catch(e){}}
function chk(){const u=cur();if(u&&u.role=="entregador"&&u.online){const n=db.orders.filter(o=>o.status=="pronto"&&!o.eid).length;if(n>lastAv)beep();lastAv=n}}
function resetSenhaLocal(){const e=(prompt("Digite seu e-mail cadastrado:")||"").trim().toLowerCase();if(!e)return;const u=db.users.find(x=>x.email==e);if(!u)return alert("Se o e-mail existir, você receberá as instruções. (simulação)");const s=prompt("Crie uma nova senha (mín. 3 caracteres):");if(s&&s.length>=3){u.senha=s;save();alert("Senha alterada! (Simulação: em produção enviaríamos um link por e-mail.)")}}
const DOCS={priv:["Política de Privacidade (modelo)","Coletamos nome, e-mail, endereço de entrega e dados de pedidos para operar o serviço, calcular taxas por distância, processar pagamentos e permitir o contato entre cliente, comércio e entregador. Os dados não são vendidos. Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento, conforme a LGPD (Lei 13.709/2018). Usamos cookies necessários ao funcionamento do site e, com seu consentimento, para melhorar a experiência. Este texto é um modelo: antes de publicar, revise-o com um advogado e informe o contato do encarregado de dados (DPO)."],termos:["Termos de Uso (modelo)","O CabEntrega conecta clientes, comércios e entregadores de Cabeceiras (GO). Cada comércio é responsável pelos produtos, preços e prazos de preparo. O entregador atua como prestador autônomo, e a taxa de entrega é calculada pela distância. A venda de bebidas alcoólicas é proibida para menores de 18 anos. Pedidos podem ser cancelados pelo cliente enquanto a loja não os aceitar. Este texto é um modelo: antes de publicar, revise-o com um advogado."]};
function showDoc(k){const d=DOCS[k],m=document.createElement("div");m.className="modal";m.onclick=e=>{if(e.target===m)m.remove()};m.innerHTML=`<div class="mbox"><h2>${d[0]}</h2><p>${d[1]}</p><button onclick="this.closest('.modal').remove()">Fechar</button></div>`;document.body.appendChild(m)}
/* LANDING (visitante) */
let view="landing",pre=null;
function goAuth(m,role){authMode=m;view="auth";if(role)pre={...(pre||{}),role};render();scrollTo(0,0)}
function goHome(){view="landing";render();scrollTo(0,0)}
function goParceiro(){me=null;view="parceiro";render();scrollTo(0,0)}
function parceiroView(){
const ic=p=>`<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const vant=[
[ic('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),"Divulgação","Divulgamos seus produtos na vitrine do CabEntrega para toda a cidade."],
[ic('<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M17 8v6M14 11h6"/>'),"Novos clientes","Atraímos novos clientes em Cabeceiras e região, ampliando sua atuação."],
[ic('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>'),"Sua loja digitalizada","Cardápio online, pedidos no painel e horário de funcionamento, sem mensalidade."],
[ic('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'),"Avaliações","Clientes avaliam sua loja e as melhores notas ganham destaque na lista."]];
const pre=[
[ic('<path d="M8 3h8l1 5H7z"/><path d="M7 8h10v13H7z"/>'),"Produtos","Ter produtos para vender: comida, bebidas, mercado, sobremesas e muito mais."],
[ic('<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-3-8h-3M14 6h3l2 5"/>'),"Entrega","Você não precisa de moto: os entregadores parceiros do CabEntrega fazem a entrega."],
[ic('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>'),"Pagamento","Receber pelos pedidos e pedir repasses (saques) via Pix direto no painel."],
[ic('<path d="M7 3h10v18H7z"/><path d="M10 8h4M10 12h4M10 16h2"/>'),"CNPJ ou MEI","Ter CNPJ ou MEI ativo e atividade compatível com a venda dos seus produtos."],
[ic('<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M8.5 16.5a5 5 0 0 1 7 0"/><circle cx="12" cy="20" r="1" fill="currentColor"/>'),"Internet","Ter celular ou computador com internet para acompanhar os pedidos."],
[ic('<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'),"Endereço","Ter loja ou ponto de preparo em Cabeceiras ou região atendida."]];
const pas=[["Cadastro","Crie sua conta de comércio e preencha os dados da sua loja."],["Cardápio","Cadastre seus produtos, preços, fotos e horário de funcionamento."],["Primeiro pedido","Receba os pedidos no painel e prepare tudo para a retirada."],["Receba","Entregador leva ao cliente e você pede o repasse via Pix."]];
return`<section class="pt-hero"><div class="ct pt-grid"><div><h1>Quer aumentar suas vendas e ganhar uma renda extra?</h1><p>É só se cadastrar para dar o primeiro passo na nossa parceria com o CabEntrega!</p><button class="dk" onclick="goAuth('reg','comercio')">Cadastrar minha loja</button></div><div class="pt-art" aria-hidden="true">🏪<span>🍕</span><span>🍺</span><span>🛵</span></div></div></section>
<section class="ct center"><h2 class="st" id="vantagens">Vantagens para sua loja</h2><div class="pt-4">${vant.map(v=>`<div class="pt-i"><div class="pt-ic">${v[0]}</div><b>${v[1]}</b><p>${v[2]}</p></div>`).join("")}</div></section>
<section class="band" id="como"><div class="ct pt-how"><div class="pt-art2" aria-hidden="true">🛵</div><div><h2>Como funciona o CabEntrega?</h2><p>Somos um serviço da nossa cidade que conecta sua loja aos moradores de Cabeceiras. O cliente pede pelo site, você prepara e um entregador parceiro leva até a porta.</p><p>Comissão simples: <b>${R(TAXA.comissao)}</b> por entrega concluída. Sem mensalidade e sem taxa de adesão. O entregador recebe 100% da taxa de entrega.</p></div></div></section>
<section class="ct center"><h2 class="st" id="passos">Passos para começar</h2><div class="pt-4">${pas.map((p,i)=>`<div class="pt-i"><div class="pt-ic pt-n"><em>${i+1}</em></div><b>${p[0]}</b><p>${p[1]}</p></div>`).join("")}</div></section>
<section class="ct"><div class="pt-box"><h2 class="center" id="req">O que é necessário para se cadastrar</h2><div class="pt-req">${pre.map(v=>`<div class="pt-r"><div class="pt-rc">${v[0]}</div><div><b>${v[1]}</b><p>${v[2]}</p></div></div>`).join("")}</div><div class="center"><button class="dk" onclick="goAuth('reg','comercio')">Cadastrar minha loja</button></div></div></section>`}
function heroGo(){pre={role:"cliente",bairro:v("h_bairro"),rua:v("h_rua")};goAuth("reg")}
function applyPre(){if(view!="auth"||!pre)return;const set=(i,x)=>{const e=document.getElementById(i);if(e&&x)e.value=x};set("a_role",pre.role);set("a_bairro",pre.bairro);set("a_via",pre.rua);const r=document.getElementById("a_role");if(r)r.dispatchEvent(new Event("change"));geoList();pre=null}
function ck(x){try{localStorage.setItem("ec_ck",x)}catch(e){}document.body.classList.remove("ck")}
try{if(!localStorage.getItem("ec_ck"))document.body.classList.add("ck")}catch(e){document.body.classList.add("ck")}
function landing(){const cats=[["🏷️","Ofertas"],["🍕","Pizza"],["🍔","Lanches"],["🍺","Bebidas"],["🛒","Mercado"],["🍰","Sobremesas"],["🍧","Açaí"],["🥤","Refri e suco"]];
return`<section class="hero2"><img class="herochar" src="bruninho-mochila-busto.webp" alt="Bruninho, entregador do CabEntrega, com a mochila de entregas" width="490" height="520"><div class="ct"><div class="hrow"><div class="herolm" aria-hidden="true"><img class="bru-moto" src="bruninho-motinha.webp?v=3" alt="" width="832" height="900"><i class="sl s1"></i><i class="sl s2"></i><i class="sl s3"></i><i class="road"></i></div><div class="ht"><h1>Seu pedido chega rapidinho em Cabeceiras</h1><p>Lanches, pizzas, bebidas e mercado, entregues na sua porta.</p><img class="herochar-m" src="bruninho-mochila-busto.webp" alt="" aria-hidden="true" width="490" height="520"></div></div>
<div class="addr"><span>📍</span><input id="h_rua" placeholder="Digite sua rua e número"><select id="h_bairro">${Object.keys(BA).map(b=>`<option>${b}</option>`).join("")}</select><button onclick="heroGo()">Ver lojas</button></div></div></section>
<section class="ct"><div class="tiles">${cats.map(([e,n])=>`<button class="tile" onclick="goAuth('reg','cliente')"><span>${e}</span>${n}</button>`).join("")}</div></section>
<div class="ylw"><section class="ct center"><h2 class="st">Como funciona o CabEntrega?</h2><div class="how">${[[MOTO,"Chamou, chegou","Seu pedido em poucos minutos, na porta de casa."],["🏪","Lojas da cidade","Pizzarias, lanchonetes, adegas e mercados de Cabeceiras."],["💰","Taxa justa","A entrega é calculada pela distância, sem surpresas."]].map(([e,t,d])=>`<div class="hcard"><div class="hi${e[0]=='<'?" mt":""}">${e}</div><h3>${t}</h3><p class="mut">${d}</p></div>`).join("")}</div></section>
<section class="ct center"><h2 class="st">Onde você pode nos encontrar?</h2><p class="mut">Atendemos os bairros de Cabeceiras, Goiás. Em breve, mais cidades.</p><div class="chips2">${Object.keys(BA).map(b=>`<span class="tag">📍 ${b}</span>`).join("")}</div></section></div>
<section class="band"><div class="ct bandg"><div class="bandt"><h2>Quer vender ou entregar com a gente?</h2><p>Cadastre seu comércio ou entre para o time de entregadores do CabEntrega.</p><div class="ctas"><button class="dk" onclick="goAuth('reg','comercio')">🏪 Cadastrar meu comércio</button><button class="dk" onclick="goAuth('reg','entregador')">🛵 Quero ser entregador</button></div></div><figure class="frame"><img src="bruninho-celular-busto.webp" alt="Bruninho mostrando o app do CabEntrega no celular" loading="lazy" width="515" height="520"></figure></div></section>`}

/* ===== Pix: BR Code + QR Code (sem bibliotecas externas) ===== */
const PIX={chave:"+5561996646404",chaveExibir:"61996646404",nome:"CABENTREGA",cidade:"CABECEIRAS"};
const tlv=(i,v)=>i+String(v.length).padStart(2,"0")+v;
function crc16(s){let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=c&0x8000?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,"0")}
function pixPayload(valor,txid){const p=tlv("00","01")+tlv("01","11")+tlv("26",tlv("00","br.gov.bcb.pix")+tlv("01",PIX.chave))+tlv("52","0000")+tlv("53","986")+tlv("54",Number(valor).toFixed(2))+tlv("58","BR")+tlv("59",PIX.nome)+tlv("60",PIX.cidade)+tlv("62",tlv("05",txid))+"6304";return p+crc16(p)}
function qrSvg(text){
const bytes=Array.from(new TextEncoder().encode(text));
const EC=[10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26],NB=[1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16];
const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const a=Math.floor(v/7)+2;r-=(25*a-10)*a-55;if(v>=7)r-=36}return r};
let ver=1,dcw=0;
for(;ver<=20;ver++){dcw=Math.floor(raw(ver)/8)-EC[ver-1]*NB[ver-1];if(4+(ver<10?8:16)+bytes.length*8<=dcw*8)break}
if(ver>20)return"";
const bits=[],put=(v,n)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1)};
put(4,4);put(bytes.length,ver<10?8:16);bytes.forEach(b=>put(b,8));put(0,Math.min(4,dcw*8-bits.length));while(bits.length%8)bits.push(0);
for(let p=0xEC;bits.length<dcw*8;p^=0xEC^0x11)put(p,8);
const data=[];for(let i=0;i<bits.length;i+=8)data.push(parseInt(bits.slice(i,i+8).join(""),2));
const exp=[],log=[];let x=1;for(let i=0;i<255;i++){exp[i]=x;log[x]=i;x<<=1;if(x&256)x^=0x11D}
const mul=(a,b)=>a&&b?exp[(log[a]+log[b])%255]:0;
const rs=(d,n)=>{let g=[1];for(let i=0;i<n;i++){const ng=new Array(g.length+1).fill(0);for(let j=0;j<g.length;j++){ng[j]^=g[j];ng[j+1]^=mul(g[j],exp[i])}g=ng}
const r=new Array(n).fill(0);d.forEach(b=>{const f=b^r.shift();r.push(0);for(let j=0;j<n;j++)r[j]^=mul(g[j+1],f)});return r};
const nb=NB[ver-1],ec=EC[ver-1],rawCw=Math.floor(raw(ver)/8),ns=nb-rawCw%nb,sl=Math.floor(rawCw/nb),blocks=[];
for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+sl-ec+(i<ns?0:1));k+=d.length;const e=rs(d,ec);if(i<ns)d.push(0);blocks.push(d.concat(e))}
const cw=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!=sl-ec||j>=ns)cw.push(b[i])});
const n=ver*4+17,M=[],F=[];for(let i=0;i<n;i++){M.push(new Array(n).fill(0));F.push(new Array(n).fill(false))}
const set=(a,b,v)=>{M[b][a]=v?1:0;F[b][a]=true};
for(let i=0;i<n;i++){set(6,i,i%2==0);set(i,6,i%2==0)}
const finder=(cx,cy)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),a=cx+dx,b=cy+dy;if(a>=0&&a<n&&b>=0&&b<n)set(a,b,d!=2&&d!=4)}};
finder(3,3);finder(n-4,3);finder(3,n-4);
const na=ver==1?0:Math.floor(ver/7)+2,step=ver==1?0:Math.ceil((ver*4+4)/(na*2-2))*2,pos=[];
if(na){pos.push(6);for(let p=n-7;pos.length<na;p-=step)pos.splice(1,0,p)}
pos.forEach((a,i)=>pos.forEach((b,j)=>{if((i==0&&j==0)||(i==0&&j==na-1)||(i==na-1&&j==0))return;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!=1)}));
const fmt=m=>{let r=m;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((m<<10)|r)^0x5412,g=i=>((b>>>i)&1)==1;
for(let i=0;i<=5;i++)set(8,i,g(i));set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));for(let i=9;i<15;i++)set(14-i,8,g(i));
for(let i=0;i<8;i++)set(n-1-i,8,g(i));for(let i=8;i<15;i++)set(8,n-15+i,g(i));set(n-8,8,true);set(8,n-8,true)};
fmt(0);
if(ver>=7){let r=ver;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(ver<<12)|r;for(let i=0;i<18;i++){const v=((b>>>i)&1)==1,a=n-11+i%3,c=Math.floor(i/3);set(a,c,v);set(c,a,v)}}
let k=0;const tb=cw.length*8;
for(let right=n-1;right>=1;right-=2){if(right==6)right=5;for(let v=0;v<n;v++)for(let j=0;j<2;j++){const a=right-j,up=((right+1)&2)==0,b=up?n-1-v:v;if(!F[b][a]&&k<tb){M[b][a]=(cw[k>>3]>>>(7-(k&7)))&1;k++}}}
const mk=[(a,b)=>(a+b)%2==0,(a,b)=>b%2==0,(a,b)=>a%3==0,(a,b)=>(a+b)%3==0,(a,b)=>(Math.floor(a/3)+Math.floor(b/2))%2==0,(a,b)=>a*b%2+a*b%3==0,(a,b)=>(a*b%2+a*b%3)%2==0,(a,b)=>((a+b)%2+a*b%3)%2==0];
const apply=m=>{for(let b=0;b<n;b++)for(let a=0;a<n;a++)if(!F[b][a]&&mk[m](a,b))M[b][a]^=1};
const pen=()=>{let p=0;
for(let t=0;t<2;t++)for(let a=0;a<n;a++){let run=1;for(let b=1;b<n;b++){const c=t?M[b][a]:M[a][b],d=t?M[b-1][a]:M[a][b-1];if(c==d){run++;if(run==5)p+=3;else if(run>5)p++}else run=1}}
for(let b=0;b<n-1;b++)for(let a=0;a<n-1;a++){const c=M[b][a];if(c==M[b][a+1]&&c==M[b+1][a]&&c==M[b+1][a+1])p+=3}
const p1=[1,0,1,1,1,0,1,0,0,0,0],p2=[0,0,0,0,1,0,1,1,1,0,1];
for(let t=0;t<2;t++)for(let a=0;a<n;a++)for(let b=0;b<=n-11;b++){let m1=1,m2=1;for(let i=0;i<11;i++){const c=t?M[b+i][a]:M[a][b+i];if(c!=p1[i])m1=0;if(c!=p2[i])m2=0}p+=(m1+m2)*40}
let dk=0;M.forEach(r=>r.forEach(c=>dk+=c));return p+Math.floor(Math.abs(dk*20-n*n*10)/(n*n))*10};
let best=0,bp=1e9;for(let m=0;m<8;m++){apply(m);fmt(m);const p=pen();if(p<bp){bp=p;best=m}apply(m)}
apply(best);fmt(best);
const q=4,s=n+2*q;let d="";for(let b=0;b<n;b++)for(let a=0;a<n;a++)if(M[b][a])d+=`M${a+q} ${b+q}h1v1h-1z`;
return`<svg viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="QR Code Pix"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`}
let pixP=null;
function pixPay(sub,t,d,fr,ds){if(ONLINE())return alert("Os pedidos online serão ativados em breve. Por enquanto você já pode ver as lojas e os cardápios.");
if(!isOpen(U(cart.mid)))return alert("A loja fechou. Tente mais tarde.");
const ci=document.getElementById("idade");if(ci&&!ci.checked)return alert("Confirme que você tem 18 anos ou mais para comprar bebidas.");
const vt=Math.round((sub-ds+fr)*100)/100,tx=("CAB"+uid()+uid()).toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,25),code=pixPayload(vt,tx);
pixP={sub,t,d,fr,ds,tx,code,obs:document.getElementById("obs").value};
const m=document.createElement("div");m.className="modal";m.id="pixm";
m.innerHTML=`<div class="mbox pixbox"><h2>Pague com Pix</h2><div class="pixqr">${qrSvg(code)}</div><p class="price big">${R(vt)}</p><p class="mut">No app do seu banco, escolha <b>Pix → Ler QR Code</b>, ou use o código copia e cola abaixo.</p><input readonly id="pixc" value="${code}" onclick="this.select()"><button onclick="pixCopy('code',this)">📋 Copiar código Pix</button><button class="sec" onclick="pixCopy('key',this)">Copiar chave (${PIX.chaveExibir})</button><p class="mut" style="font-size:.76rem">Favorecido: CabEntrega · Ref. ${tx}</p><button class="ok" style="width:100%" onclick="pixDone()">Já paguei — enviar pedido</button><button class="sec" style="width:100%" onclick="document.getElementById('pixm').remove()">Cancelar</button></div>`;
document.body.appendChild(m)}
function pixCopy(w,btn){const t=w=="key"?PIX.chaveExibir:pixP.code,old=btn.textContent;
const ok=()=>{btn.textContent="Copiado ✓";setTimeout(()=>btn.textContent=old,1800)};
const fb=()=>{const i=document.getElementById("pixc"),v=i.value;i.value=t;i.select();i.setSelectionRange(0,99999);try{document.execCommand("copy");ok()}catch(e){alert("Copie manualmente: "+t)}i.value=v};
if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(ok,fb);else fb()}
function pixDone(){const p=pixP;if(!p)return;const m=document.getElementById("pixm");if(m)m.remove();checkout(p.sub,p.t,p.d,p.fr,p.ds,p.tx,p.obs)}

/* ===== MODO ONLINE: carteira e repasses reais (Supabase + Worker) =====
   Preencha CFG para ligar. Com CFG vazio o site segue no modo demonstração (localStorage). */
const CFG={SUPABASE_URL:"https://eeqfxiojvszqpyjtcecq.supabase.co",ANON_KEY:"sb_publishable_m7xccb2z5QfG87FK3SgR1g_tQh4Ud5p",WORKER:"https://cabentrega-api.cabentrega.workers.dev"};   // ANON_KEY = chave "anon" (pública). NUNCA coloque a service_role aqui.
const ONLINE=()=>!!(CFG.SUPABASE_URL&&CFG.ANON_KEY&&CFG.WORKER);
let SBS=null;try{SBS=JSON.parse(localStorage.getItem("ec_sb")||"null")}catch(e){}
const sbH=t=>{const h={apikey:CFG.ANON_KEY,"content-type":"application/json"};if(t)h.authorization="Bearer "+t;return h};
const sbSave=()=>{try{SBS?localStorage.setItem("ec_sb",JSON.stringify(SBS)):localStorage.removeItem("ec_sb")}catch(e){}};
function sbSess(d){SBS={token:d.access_token,refresh:d.refresh_token,uid:d.user.id,email:(d.user&&d.user.email)||"",exp:Date.now()+d.expires_in*1000};sbSave()}
async function sbLogin(){const r=await fetch(CFG.SUPABASE_URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:sbH(),body:JSON.stringify({email:v("sb_e"),password:document.getElementById("sb_s").value})});
  const d=await r.json().catch(()=>({}));if(!r.ok)return alert("Não foi possível entrar: "+(d.error_description||d.msg||"verifique e-mail e senha"));sbSess(d);loadCart()}
function sbOut(){SBS=null;sbSave();loadCart()}
async function sbTok(){if(!SBS)return null;
  if(Date.now()>SBS.exp-6e4){const r=await fetch(CFG.SUPABASE_URL+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:sbH(),body:JSON.stringify({refresh_token:SBS.refresh})});
    if(!r.ok){SBS=null;sbSave();return null}sbSess(await r.json())}
  return SBS.token}
async function sbq(path,opt){const t=await sbTok();if(!t)throw new Error("Sessão expirada. Entre novamente.");
  const r=await fetch(CFG.SUPABASE_URL+"/rest/v1/"+path,{...(opt||{}),headers:{...sbH(t),...((opt&&opt.headers)||{})}});
  const d=await r.json().catch(()=>null);if(!r.ok)throw new Error((d&&d.message)||"Erro ao falar com o servidor.");return d}
const SQST={pendente:"⏳ Pendente",processando:"🔄 Processando",pago:"✅ Pago",falhou:"❌ Falhou (valor devolvido ao saldo)",recusado:"⛔ Recusado"};
function carteiraOn(u){setTimeout(loadCart,0);return`<div id="cart_on"><div class="card mut">Carregando carteira…</div></div>`}
async function loadCart(){const el=document.getElementById("cart_on");if(!el)return;
  if(!SBS||!(await sbTok())){el.innerHTML=`<div class="card"><h3>Entrar na conta online</h3><p class="mut">Use o e-mail e a senha da sua conta cadastrada no sistema para ver seu saldo real e sacar.</p><label>E-mail</label><input id="sb_e" type="email"><label>Senha</label><input id="sb_s" type="password"><button class="ok" onclick="sbLogin()">Entrar</button></div>`;return}
  try{const [s,pp,sq]=await Promise.all([
      sbq("rpc/saldo",{method:"POST",body:JSON.stringify({u:SBS.uid})}),
      sbq("profile_private?id=eq."+SBS.uid+"&select=pix"),
      sbq("saques?uid=eq."+SBS.uid+"&select=*&order=created_at.desc&limit=20")]);
    const pix=(pp[0]&&pp[0].pix)||"";
    el.innerHTML=`<div class="card"><h3>Carteira</h3><div class="grid">
<div><span class="mut">Disponível para saque</span><br><b class="price">${R(s.disponivel)}</b></div>
<div><span class="mut">Retido (libera até 24h após a entrega)</span><br><b>${R(s.retido)}</b></div>
<div><span class="mut">Comissão descontada</span><br><b>${R(s.comissao)}</b></div>
<div><span class="mut">Já sacado</span><br><b>${R(s.sacado)}</b></div></div></div>
<div class="card"><h3>Chave Pix para receber</h3><input id="pix" value="${esc(pix)}" placeholder="CPF (só números), e-mail, +55DDDNÚMERO ou chave aleatória"><button class="sec" onclick="salvarPix()">Salvar chave</button>
<p class="mut">Ao trocar a chave, os saques ficam bloqueados por 24h (proteção contra fraude).</p>
<label>Valor do saque (R$)</label><input id="sv" type="number" step="0.01" min="0" value="${Math.floor(Math.max(0,s.disponivel))}">
<button class="ok" id="btnSaque" onclick="sacarOn()">Solicitar repasse</button>
<p class="mut">Sua conta precisa estar verificada pelo administrador. Valor mínimo, máximo e limite diário são definidos pela plataforma.</p></div>
<div class="card"><h3>Histórico de repasses</h3>${sq.length?sq.map(x=>`<div class="row mut"><span>${new Date(x.created_at).toLocaleString("pt-BR")} · ${SQST[x.status]||x.status}${x.status=="falhou"&&x.erro?" · "+esc(x.erro.slice(0,80)):""}</span><span>${R(x.valor)}</span></div>`).join(""):'<span class="mut">Nenhum repasse ainda.</span>'}
<br><button class="sec" onclick="loadCart()">Atualizar</button> <button class="sec" onclick="sbOut()">Sair da conta online</button></div>`
  }catch(e){el.innerHTML=`<div class="card"><b>Erro:</b> ${esc(e.message)}<br><br><button class="sec" onclick="loadCart()">Tentar de novo</button> <button class="sec" onclick="sbOut()">Sair da conta online</button></div>`}}
async function salvarPix(){const k=v("pix").replace(/\s/g,"");if(!k)return alert("Informe a chave Pix.");
  try{const r=await sbq("profile_private?id=eq."+SBS.uid,{method:"PATCH",body:JSON.stringify({pix:k}),headers:{prefer:"return=representation"}});
    if(!r.length)await sbq("profile_private",{method:"POST",body:JSON.stringify({id:SBS.uid,pix:k}),headers:{prefer:"return=representation"}});
    alert("Chave Pix salva.");loadCart()}catch(e){alert(/pix_valido/.test(e.message)?"Chave Pix inválida. CPF/CNPJ só com números; telefone no formato +5562999999999.":e.message)}}
async function sacarOn(){const val=parseFloat(document.getElementById("sv").value),pix=document.getElementById("pix").value.trim();
  if(!(val>0))return alert("Informe o valor.");if(!pix)return alert("Salve sua chave Pix primeiro.");
  if(!confirm("Enviar "+R(val)+" para a chave Pix salva ("+pix+")?"))return;
  const b=document.getElementById("btnSaque");b.disabled=true;
  try{const t=await sbTok();const r=await fetch(CFG.WORKER+"/saque",{method:"POST",headers:{authorization:"Bearer "+t,"content-type":"application/json"},body:JSON.stringify({valor:val})});
    const d=await r.json().catch(()=>({}));alert(r.ok?"Repasse solicitado! Acompanhe o status no histórico.":(d.erro||"Falha ao solicitar o repasse."))}
  catch(e){alert("Sem conexão com o servidor.")}
  loadCart()}


/* ===== CADASTRO E LOGIN ONLINE (Supabase Auth) ===== */
function cpfOk(c){if(!/^\d{11}$/.test(c)||/^(\d)\1{10}$/.test(c))return false;let t=0;for(let i=0;i<9;i++)t+=c[i]*(10-i);let d=(t*10)%11%10;if(d!=c[9])return false;t=0;for(let i=0;i<10;i++)t+=c[i]*(11-i);d=(t*10)%11%10;return d==c[10]}
const sbErr=d=>{const m=[d&&d.error_code,d&&d.msg,d&&d.error_description,d&&d.message].filter(Boolean).join(" ");
  if(/invalid_credentials|Invalid login/i.test(m))return"E-mail ou senha incorretos.";
  if(/email_not_confirmed/i.test(m))return"Confirme seu e-mail antes de entrar (veja a caixa de entrada e o spam).";
  if(/user_already_exists|already registered/i.test(m))return"Este e-mail já está cadastrado. Tente entrar.";
  if(/weak_password|at least/i.test(m))return"Senha fraca: use pelo menos 6 caracteres.";
  if(/rate.?limit/i.test(m))return"Muitas tentativas. Aguarde alguns minutos e tente de novo.";
  if(/validation_failed|invalid.*email/i.test(m))return"E-mail inválido.";
  return m||"tente novamente."};
let authBusy=false;
function perfilLocal(p,email){
  const u={id:p.id,role:p.role,nome:p.nome,email:email||"",senha:"",bairro:p.bairro||"Centro",saques:[],verificado:!!p.verificado};
  u.via=p.via||"";u.num=p.num||"";u.qd=p.qd||"";u.lt=p.lt||"";
  u.rua=u.via+(u.num?", "+u.num:"")+((u.qd||u.lt)?" (Qd "+(u.qd||"–")+" Lt "+(u.lt||"–")+")":"");
  if(p.lat!=null&&p.lng!=null){u.lat=p.lat;u.lng=p.lng;u.gps=true}
  if(p.role=="comercio"){u.cat=p.cat||"Lanches";u.emoji=p.emoji||EMO[u.cat];u.notas=[];
    ["abre","fecha","minimo","pausa"].forEach(k=>{if(p[k]!=null)u[k]=p[k]})}
  return u}
async function entrarOn(){
  const t=await sbTok();if(!t)return alert("Sessão inválida. Entre novamente.");
  let p;try{p=(await sbq("profiles?id=eq."+SBS.uid+"&select=*"))[0]}catch(e){return alert("Não foi possível carregar seu perfil: "+e.message)}
  if(!p){SBS=null;sbSave();return alert("Perfil não encontrado. Fale com o suporte.")}
  const u=perfilLocal(p,SBS.email),old=db.users.find(x=>x.id==u.id);
  if(old){const k={notas:old.notas,saques:old.saques};Object.assign(old,u);if(k.notas)old.notas=k.notas;if(k.saques)old.saques=k.saques;save();setMe(old)}
  else{db.users.push(u);save();setMe(u)}
  syncLojas();
  if(u.role=="comercio"&&!u.verificado)setTimeout(()=>alert("Sua loja foi cadastrada e está aguardando a verificação do CabEntrega. Quando for aprovada, ela passa a aparecer para os clientes."),400);
  if(u.role=="entregador"&&!u.verificado)setTimeout(()=>alert("Seu cadastro de entregador está aguardando a verificação do CabEntrega."),400)}
async function loginOn(){
  if(authBusy)return;
  const e=v("a_email").toLowerCase(),s=document.getElementById("a_senha").value;
  if(!e||!s)return alert("Informe e-mail e senha.");
  authBusy=true;
  try{const r=await fetch(CFG.SUPABASE_URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:sbH(),body:JSON.stringify({email:e,password:s})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)return alert("Não foi possível entrar: "+sbErr(d));
    sbSess(d);await entrarOn()}
  catch(x){alert("Sem conexão com o servidor.")}
  finally{authBusy=false}}
async function registerOn(){
  if(authBusy)return;
  const e=v("a_email").toLowerCase(),s=document.getElementById("a_senha").value;
  if(!e||!s||!v("a_nome")||!v("a_via"))return alert("Preencha todos os campos, inclusive o endereço.");
  if(!v("a_num")&&!(v("a_qd")&&v("a_lt")))return alert("Informe o número da casa ou a quadra e o lote.");
  if(s.length<6)return alert("A senha precisa ter pelo menos 6 caracteres.");
  const cpf=v("a_cpf").replace(/\D/g,"");if(!cpfOk(cpf))return alert("CPF inválido. Confira os 11 números.");
  const role=v("a_role"),meta={role,nome:v("a_nome"),bairro:v("a_bairro"),via:v("a_via"),num:v("a_num"),qd:v("a_qd"),lt:v("a_lt"),cpf};
  if(role=="comercio"){meta.cat=v("a_cat");meta.emoji=EMO[meta.cat]}
  if(regGps){meta.lat=regGps.lat;meta.lng=regGps.lng}
  authBusy=true;
  try{const r=await fetch(CFG.SUPABASE_URL+"/auth/v1/signup",{method:"POST",headers:sbH(),body:JSON.stringify({email:e,password:s,data:meta})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)return alert("Não foi possível cadastrar: "+sbErr(d));
    regGps=null;
    if(d.access_token){sbSess(d);await entrarOn()}
    else{alert("Cadastro enviado! Confirme seu e-mail pelo link que enviamos (veja também o spam) e depois entre. Se não chegar nenhum e-mail, talvez este endereço já tenha conta: tente entrar.");authMode="login";render()}}
  catch(x){alert("Sem conexão com o servidor.")}
  finally{authBusy=false}}
function login(){return ONLINE()?loginOn():loginLocal()}
function register(){return ONLINE()?registerOn():registerLocal()}
function resetSenha(){if(ONLINE())return alert("A recuperação de senha por e-mail será ativada em breve. Por enquanto, fale com o suporte do CabEntrega.");return resetSenhaLocal()}


/* ===== LOJAS E CARDÁPIOS ONLINE (Supabase) ===== */
const isUuid=x=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x||"");
function limparDemo(){
  db.users=db.users.filter(u=>isUuid(u.id));
  db.menu=db.menu.filter(i=>isUuid(i.id)&&isUuid(i.mid));
  db.orders=db.orders.filter(o=>isUuid(o.mid)&&isUuid(o.cid));
  db.cupons=[];
  save()}
const menuLocal=m=>({id:m.id,mid:m.mid,nome:m.nome,desc:m.descr||"",preco:Number(m.preco),foto:m.foto||"",cat:m.cat||"Cardápio",adds:Array.isArray(m.adds)?m.adds:[]});
let lastSync=0;
async function syncLojas(){
  if(!ONLINE())return;
  lastSync=Date.now();
  syncCupons();
  try{
    const t=await sbTok().catch(()=>null),h=sbH(t);
    const [rp,rm]=await Promise.all([
      fetch(CFG.SUPABASE_URL+"/rest/v1/profiles?role=eq.comercio&select=*",{headers:h}),
      fetch(CFG.SUPABASE_URL+"/rest/v1/menu?select=*&order=nome",{headers:h})]);
    if(!rp.ok||!rm.ok)return;
    const ps=await rp.json(),ms=await rm.json();
    if(!Array.isArray(ps)||!Array.isArray(ms))return;
    const c=cur(),adm=!!(c&&c.role=="admin"),meu=SBS?SBS.uid:null;
    const vis=ps.filter(p=>p.verificado||p.id==meu||adm);
    const antes=JSON.stringify([db.users,db.menu]);
    const novos=vis.map(p=>{const o=db.users.find(x=>x.id==p.id),u=perfilLocal(p,o&&o.email);if(o&&o.notas)u.notas=o.notas;return u});
    db.users=db.users.filter(u=>u.role!="comercio").concat(novos);
    const ids=new Set(vis.map(p=>p.id));
    db.menu=ms.filter(m=>ids.has(m.mid)).map(menuLocal);
    if(JSON.stringify([db.users,db.menu])!==antes){save();const a=document.activeElement;if(!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render()}
  }catch(e){}}
async function addItemOn(){
  if(!SBS)return alert("Sessão expirada. Entre novamente.");
  const nome=v("n"),desc=v("d"),p=parseFloat(v("p")),cat=v("ic")||"Cardápio",adds=parseAdds();
  if(!nome||!p)return alert("Informe nome e preço.");
  if(p<=0||p>=10000)return alert("Preço inválido (use um valor entre R$ 0,01 e R$ 9.999,99).");
  if(nome.length>120||desc.length>300||cat.length>60||adds.length>20)return alert("Algum texto ficou grande demais. Encurte o nome, a descrição ou a categoria.");
  img(document.getElementById("foto").files[0],async f=>{
    try{
      const d=await sbq("menu",{method:"POST",headers:{prefer:"return=representation"},body:JSON.stringify({mid:SBS.uid,nome,descr:desc||null,preco:p,cat,adds,foto:f||null})});
      const m=d&&d[0];if(!m)throw new Error("o servidor não confirmou o item");
      db.menu.push(menuLocal(m));save();render()
    }catch(e){alert("Não foi possível salvar o item: "+e.message)}})}
async function delItemOn(id){
  if(!isUuid(id)){db.menu=db.menu.filter(i=>i.id!=id);save();return render()}
  try{await sbq("menu?id=eq."+id,{method:"DELETE"});db.menu=db.menu.filter(i=>i.id!=id);save();render()}
  catch(e){alert("Não foi possível remover o item: "+e.message)}}
async function saveLojaOn(){
  const u=cur();if(!u||!SBS||u.id!=SBS.uid)return alert("Sessão expirada. Entre novamente.");
  const cat=v("lc"),abre=+v("lo"),fecha=+v("lf"),minimo=parseFloat(v("lm"))||0,pausa=document.getElementById("lp").checked;
  if(!CATS.includes(cat))return alert("Escolha uma categoria válida.");
  if(!(abre>=0&&abre<=24&&fecha>=0&&fecha<=24))return alert("Horário inválido (use horas de 0 a 24).");
  if(minimo<0||minimo>=10000)return alert("Pedido mínimo inválido.");
  const emoji=EMO[cat]||"🏪";
  try{const d=await sbq("profiles?id=eq."+SBS.uid,{method:"PATCH",headers:{prefer:"return=representation"},body:JSON.stringify({cat,emoji,abre,fecha,minimo,pausa})});
    if(!d||!d.length)throw new Error("o servidor não confirmou a alteração");
    Object.assign(u,{cat,emoji,abre,fecha,minimo,pausa});save();render()}
  catch(e){alert("Não foi possível salvar: "+e.message)}}
async function toggOn(id){
  const u=U(id);if(!u)return;const n=!u.pausa;
  try{const d=await sbq("profiles?id=eq."+id,{method:"PATCH",headers:{prefer:"return=representation"},body:JSON.stringify({pausa:n})});
    if(!d||!d.length)throw new Error("sem permissão ou loja não encontrada");
    u.pausa=n;save();render()}
  catch(e){alert("Não foi possível alterar: "+e.message)}}
function addItem(){return ONLINE()?addItemOn():addItemLocal()}
function delItem(id){return ONLINE()?delItemOn(id):delItemLocal(id)}
function saveLoja(){return ONLINE()?saveLojaOn():saveLojaLocal()}
function togg(id){return ONLINE()?toggOn(id):toggLocal(id)}
/* ===== CUPONS ONLINE ===== */
const PROMO_CORES=["#7048e8","#0ca678","#1c7ed6","#d6336c","#f08c00"];
function promosCupons(){return(db.cupons||[]).filter(c=>c.ativo).map((c,i)=>`<div class="promo" style="background:${PROMO_CORES[i%PROMO_CORES.length]}">🎟️ ${esc(c.cod)}<small>${c.tipo=="pct"?Number(c.val)+"% off nos produtos":"Frete grátis"} (cupom no carrinho)</small></div>`).join("")}
async function syncCupons(){
  if(!ONLINE())return;
  try{
    const t=await sbTok().catch(()=>null),c=cur(),adm=!!(c&&c.role=="admin"&&t);
    const r=await fetch(CFG.SUPABASE_URL+"/rest/v1/"+(adm?"cupons?select=*&order=cod":"cupons_publicos?select=*&order=cod"),{headers:sbH(t)});
    if(!r.ok)return;
    const rows=await r.json();if(!Array.isArray(rows))return;
    const antes=JSON.stringify(db.cupons);
    db.cupons=rows.map(x=>({cod:x.cod,tipo:x.tipo,val:Number(x.val),ativo:adm?!!x.ativo:true}));
    if(JSON.stringify(db.cupons)!==antes){save();const a=document.activeElement;if(!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render()}
  }catch(e){}}
async function addCupomOn(){
  if(!SBS)return alert("Sessão expirada. Entre novamente.");
  const cod=v("cc").toUpperCase().replace(/\s+/g,""),tipo=v("ct"),val=tipo=="frete"?0:parseFloat(v("cv"));
  if(!/^[A-Z0-9_-]{3,20}$/.test(cod))return alert("O código deve ter de 3 a 20 letras, números, hífen ou sublinhado (sem espaços ou acentos).");
  if(tipo=="pct"&&!(val>0&&val<=100))return alert("Informe o desconto em % (de 1 a 100).");
  if(db.cupons.some(x=>x.cod==cod))return alert("Já existe um cupom com esse código.");
  try{const d=await sbq("cupons",{method:"POST",headers:{prefer:"return=representation"},body:JSON.stringify({cod,tipo,val,ativo:true})});
    if(!d||!d.length)throw new Error("o servidor não confirmou");
    db.cupons.push({cod,tipo,val,ativo:true});save();render()}
  catch(e){alert("Não foi possível criar o cupom: "+e.message)}}
async function cupomActOn(i){
  const c=db.cupons[i];if(!c)return;const n=!c.ativo;
  try{const d=await sbq("cupons?cod=eq."+encodeURIComponent(c.cod),{method:"PATCH",headers:{prefer:"return=representation"},body:JSON.stringify({ativo:n})});
    if(!d||!d.length)throw new Error("sem permissão ou cupom não encontrado");
    c.ativo=n;save();render()}
  catch(e){alert("Não foi possível alterar o cupom: "+e.message)}}
async function cupomDelOn(i){
  const c=db.cupons[i];if(!c)return;
  try{await sbq("cupons?cod=eq."+encodeURIComponent(c.cod),{method:"DELETE"});db.cupons.splice(i,1);save();render()}
  catch(e){alert("Não foi possível remover o cupom: "+e.message)}}
function cupomDelLocal(i){db.cupons.splice(i,1);save();render()}
function addCupom(){return ONLINE()?addCupomOn():addCupomLocal()}
function cupomAct(i){return ONLINE()?cupomActOn(i):cupomActLocal(i)}
function cupomDel(i){return ONLINE()?cupomDelOn(i):cupomDelLocal(i)}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&ONLINE()){if(Date.now()-lastSync>60000)syncLojas();else syncCupons()}});
setInterval(()=>{if(!document.hidden&&ONLINE())syncCupons()},60000);

load();
if(ONLINE()&&me&&!SBS){me=null;try{localStorage.removeItem("ec_me")}catch(e){}}
if(ONLINE())limparDemo();
render();
syncLojas();
setInterval(()=>{try{const n=localStorage.getItem("ec_db");if(n&&n!==JSON.stringify(db)){db=JSON.parse(n);fixB();if(!document.activeElement||!/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))render()}chk()}catch(e){}},4000);
