import fs from 'node:fs';
fs.mkdirSync('out',{recursive:true});
const r=[];
for (const line of fs.readFileSync('liste.txt','utf8').trim().split('\n')) {
  const [k,u]=line.split(' '); const f=k+'__'+u.split('/').pop();
  try{const x=await fetch(u);const b=Buffer.from(await x.arrayBuffer());fs.writeFileSync('out/'+f,b);r.push({k,u,f,st:x.status,n:b.length});}catch(e){r.push({k,u,err:String(e)})}
}
fs.writeFileSync('out/rapor.json',JSON.stringify(r,null,1));console.log(JSON.stringify(r));
