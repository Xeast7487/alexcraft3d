// Run with @electric-sql/pglite installed outside the deployment.
const {PGlite}=require('@electric-sql/pglite'),assert=require('node:assert/strict'),fs=require('node:fs'),{randomUUID}=require('node:crypto')
;(async()=>{
 const db=new PGlite()
 await db.exec('create role anon;create role authenticated');await require('./legacy.cjs')(db)
 const dir='supabase/migrations/'
 for(const f of fs.readdirSync(dir).filter(x=>x.startsWith('20261227000')).sort())await db.exec(fs.readFileSync(dir+f,'utf8'))
 const key=randomUUID(),a=randomUUID(),b=randomUUID()
 await db.query("insert into ac3d_shop_private.credentials(digest) values(encode(sha256(convert_to($1,'UTF8')),'hex'))",[key])
 await db.exec(`update ac3d_livraison set city='Québec',rates='[{"prefix":"*","cents":1200},{"prefix":"H2X","cents":850}]';
 insert into ac3d_catalogue(id,name,category,description,cents,colors,stock,photo,published,fulfilment)
 select id::uuid,'Test','Test','Test',1800,array['Noir','Bleu'],n,'data:image/webp;base64,AA',true,mode
 from (values ('${a}',1,'hybrid'),('${b}',1,'stock')) t(id,n,mode);set role anon`)
 const rpc=async(op,payload)=>(await db.query('select public.ac3d_shop_orders($1,$2) as result',[op,JSON.stringify(payload)])).rows[0].result
 const stock=async id=>(await db.query('select stock from ac3d_catalogue where id=$1',[id])).rows[0].stock
 for(const t of ['clients','api_keys','devis','fournitures','paiements','commandes','items']){
  assert.equal((await db.query('select * from ac3d_'+t)).rows.length,0)
  assert.equal((await db.query('delete from ac3d_'+t+' returning id')).rows.length,0)
  await assert.rejects(db.query('insert into ac3d_'+t+'(id) values(4)'))
 }
 assert.equal((await db.query("select ac3d_tracking('12345678901234567890') as doc")).rows[0].doc.items.length,1)
 await assert.rejects(db.query("select ac3d_assistant('status','{}')"))
 await assert.rejects(rpc('list',{}))
 await assert.rejects(db.query('select * from ac3d_shop_private.orders'))
 await db.query("select set_config('request.headers',$1,false)",[JSON.stringify({'x-shop-key':key})])
 assert.equal((await db.query('select * from ac3d_commandes')).rows.length,1)
 await db.query('insert into ac3d_devis(id) values(7)')
 const line={id:a,qty:2,c:'Noir',mode:'hybrid',cents:1800},other={...line,id:b,mode:'stock',qty:1}
 const order={id:randomUUID(),buyer:'Test',email:'test@example.org',postal:'H2X1A1',fee:850,lines:[line,other],source:'mock'}
 for(const change of [{fee:0},{lines:[{...line,cents:1}]},{lines:[{...line,c:'Rouge'}]},{lines:[line,other,other]}])
   await assert.rejects(rpc('place',{...order,...change}),/changed/)
 assert.equal(await stock(a),1);assert.equal(await stock(b),1)
 const twins=await Promise.all([rpc('place',order),rpc('place',order)])
 assert.deepEqual(twins[0],twins[1]);assert.equal(await stock(a),0);assert.equal(await stock(b),0)
 await assert.rejects(rpc('place',{...order,buyer:'Other'}),/duplicate/)
 const rows=await rpc('list',{offset:0})
 assert.equal(rows.length,1);assert.equal(rows[0].subtotal,5400);assert.equal(rows[0].lines.find(l=>l.id===a).taken,1)
 const cancel={id:order.id,previous:'received',state:'cancelled'}
 await rpc('change',cancel);await rpc('change',cancel)
 assert.equal(await stock(a),1);assert.equal(await stock(b),1)
 const pickup={...order,postal:'',city:'Québec',fee:0,lines:[other]}
 const race=await Promise.allSettled([1,2].map(()=>rpc('place',{...pickup,id:randomUUID()})))
 assert.equal(race.filter(v=>v.status==='fulfilled').length,1)
 assert.equal(await stock(b),0)
 const winner=(await rpc('list',{offset:0})).find(x=>x.state==='received')
 for(const [previous,state] of [['received','confirmed'],['confirmed','ready'],['ready','delivered']])
   await rpc('change',{id:winner.id,previous,state})
 await assert.rejects(rpc('change',{...cancel,id:winner.id,previous:'delivered'}),/changed/)
 assert.equal(await stock(b),0)
 await db.query("update ac3d_catalogue set fulfilment='demand' where id=$1",[b])
 const demand={...pickup,id:randomUUID(),lines:[{...other,mode:'demand',qty:5}]}
 await rpc('place',demand)
 await rpc('change',{...cancel,id:demand.id})
 assert.equal(await stock(b),0)
 const body=(await db.query("select prosrc from pg_proc where oid='public.ac3d_assistant(text,jsonb)'::regprocedure")).rows[0].prosrc
 assert.match(body,/update ac3d_shop_private[.]assistant set[^;]*where singleton is true/i)
 const ai=async(op,payload={})=>(await db.query('select ac3d_assistant($1,$2) as v',[op,JSON.stringify(payload)])).rows[0].v
 assert.equal((await ai('reserve')).error,'off')
 const status=await ai('save',{enabled:true,cipher:'fixture',limit:1})
 assert(!status.cipher&&status.enabled)
 assert.equal((await ai('save',{enabled:false,limit:1})).configured,true)
 assert.equal((await ai('save',{enabled:true,limit:1})).enabled,true)
 assert.equal((await ai('reserve',{source:'x'.repeat(64)})).cipher,'fixture')
 assert.equal((await ai('reserve',{source:'y'.repeat(64)})).error,'limit')
 assert.equal((await ai('save',{remove:true,enabled:false,limit:50})).configured,false)
 console.log('SQL OK');await db.close()
})().catch(e=>{console.error(e.message,e.where,e.stack?.slice(0,250));process.exitCode=1})
