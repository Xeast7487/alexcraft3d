const fs=require('node:fs')
module.exports=async db=>{
 await db.exec(`create table ac3d_commandes(id bigint primary key, suivi_token text,titre text,statut text,notes text);
 create table ac3d_items(id bigint primary key,commande_id bigint,nom_piece text,statut text,en_impression bool,progression int,temps_restant int);
 insert into ac3d_commandes values (1,'12345678901234567890','Test','test','notes');
 insert into ac3d_items values (2,1,'test','test',false,0,0);`)
 for(const t of ['clients','api_keys','devis','fournitures','paiements'])await db.exec('create table ac3d_'+t+' (id bigint);insert into ac3d_'+t+' values (1)')
}
