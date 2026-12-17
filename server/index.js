import { createServer } from 'node:http'
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

const root = dirname(fileURLToPath(import.meta.url))
const dbPath = join(root, 'data', 'store.json')
const port = Number(process.env.API_PORT || 4000)
const demo = {
  profile: { id:'usr_1048', name:'Olivia Martin', email:'olivia@atlasandco.com', phone:'+1 (512) 555-0148', company:'Atlas & Co.', role:'Operations manager', address:'600 Congress Ave, Austin, TX 78701', initials:'OM', notifications:{deliveryUpdates:true,invoiceAlerts:true,serviceNews:false} },
  shipments: [{id:'ord_8241',reference:'CAA-8241',recipient:'Noah Williams',address:'1201 South Congress Ave',city:'Austin, TX 78704',status:'Out for delivery',service:'Same day',date:'Dec 14, 2026',eta:'Today, 10:30–11:30 AM',progress:78,packages:2,weight:'8.4 kg',price:48.5,driver:'Marcus T.',timeline:[]},{id:'ord_8238',reference:'CAA-8238',recipient:'Sophia Chen',address:'88 Rainey Street',city:'Austin, TX 78701',status:'In transit',service:'Express',date:'Dec 14, 2026',eta:'Today, 12:00–1:00 PM',progress:54,packages:1,weight:'2.1 kg',price:32,driver:'Elena R.',timeline:[]},{id:'ord_8229',reference:'CAA-8229',recipient:'Liam Davis',address:'4100 Guadalupe Street',city:'Austin, TX 78751',status:'Booked',service:'Scheduled',date:'Dec 14, 2026',eta:'Tomorrow, 9:00–11:00 AM',progress:18,packages:3,weight:'12.8 kg',price:54.75,timeline:[]}],
  invoices:[{id:'inv_1078',number:'INV-2026-1078',issueDate:'Nov 30, 2026',dueDate:'Dec 14, 2026',amount:1284.5,status:'Overdue',orderReference:'CAA-8128'},{id:'inv_1062',number:'INV-2026-1062',issueDate:'Nov 18, 2026',dueDate:'Dec 2, 2026',amount:926.25,status:'Paid',orderReference:'CAA-8044'},{id:'inv_1041',number:'INV-2026-1041',issueDate:'Nov 2, 2026',dueDate:'Nov 16, 2026',amount:1102.75,status:'Paid',orderReference:'CAA-7921'}],
  tickets:[{id:'tkt_318',reference:'CAA-S-0318',subject:'Update delivery instructions',category:'Delivery issue',status:'Open',updatedAt:'Today, 8:42 AM',orderReference:'CAA-8238',priority:'High',description:'Please ask the driver to use the side entrance.'},{id:'tkt_302',reference:'CAA-S-0302',subject:'Copy of proof of delivery',category:'Documentation',status:'Waiting on you',updatedAt:'Dec 12, 3:16 PM',orderReference:'CAA-8196',priority:'Normal',description:'Could you share the signed delivery receipt?'},{id:'tkt_288',reference:'CAA-S-0288',subject:'Invoice account details',category:'Billing',status:'Resolved',updatedAt:'Dec 8, 11:30 AM',priority:'Normal',description:'Please update the billing contact on our account.'}]
}
async function load(){try{return JSON.parse(await readFile(dbPath,'utf8'))}catch{await mkdir(dirname(dbPath),{recursive:true});await save(demo);return structuredClone(demo)}}
async function save(data){await mkdir(dirname(dbPath),{recursive:true});const temp=`${dbPath}.${randomUUID()}.tmp`;await writeFile(temp,JSON.stringify(data,null,2));await rename(temp,dbPath)}
const server=createServer(async(req,res)=>{res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Access-Control-Allow-Origin','http://127.0.0.1:3000');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');if(req.method==='OPTIONS'){res.writeHead(204).end();return}
 try{const url=new URL(req.url,'http://localhost');const db=await load();let out
 if(req.method==='GET'&&url.pathname==='/api/health')out={status:'ok',database:'json-file',demoMode:true}
 else if(req.method==='GET'&&url.pathname==='/api/profile')out=db.profile
 else if(req.method==='GET'&&url.pathname==='/api/portal')out={profile:db.profile,shipments:db.shipments,invoices:db.invoices,tickets:db.tickets}
 else if(req.method==='GET'&&url.pathname==='/api/shipments'){const q=(url.searchParams.get('q')||'').toLowerCase();out=db.shipments.filter(x=>`${x.reference} ${x.recipient} ${x.status}`.toLowerCase().includes(q))}
 else if(req.method==='GET'&&url.pathname==='/api/invoices')out=db.invoices
 else if(req.method==='GET'&&url.pathname==='/api/tickets')out=db.tickets
 else if(req.method==='POST'&&url.pathname==='/api/tickets'){let raw='';for await(const chunk of req)raw+=chunk;if(raw.length>20000)throw Object.assign(new Error('Request too large'),{status:413});const body=JSON.parse(raw);if(typeof body.subject!=='string'||body.subject.trim().length<4||typeof body.description!=='string'||body.description.trim().length<10)throw Object.assign(new Error('Subject (4+ characters) and message (10+ characters) are required.'),{status:400});const ticket={id:`tkt_${Date.now()}`,reference:`CAA-S-${String(Date.now()).slice(-5)}`,subject:body.subject.trim(),description:body.description.trim(),category:body.category||'General',priority:['Normal','High','Urgent'].includes(body.priority)?body.priority:'Normal',status:'Open',updatedAt:'Just now'};db.tickets.unshift(ticket);await save(db);res.writeHead(201);out=ticket}
 else{res.writeHead(404);out={error:'Endpoint not found'}}res.end(JSON.stringify(out))
 }catch(error){res.writeHead(error.status||400);res.end(JSON.stringify({error:error.message||'Request failed'}))}})
server.listen(port,'127.0.0.1',()=>console.log(`CAA demo API listening on http://127.0.0.1:${port}`))
