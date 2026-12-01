import assert from 'node:assert/strict';import vm from 'node:vm';import {readFile} from 'node:fs/promises';
const kanban=await readFile('app/kanban.js','utf8'),upgrade=await readFile('app/upgrade.js','utf8'),seller=await readFile('app/sellers.js','utf8'),day=await readFile('app/day-focus.js','utf8');
const ctx=vm.createContext({Date,labels:{arrival:'Chegada',contractPortal:'Contrato lançado',contractSigned:'Assinatura',implementation:'Implantação',activationDate:'Ativação'},dateFields:['arrival','contractPortal','contractSigned','implementation','activationDate','followupDate'],matchesSearch:(c,q)=>c.fantasy.toLowerCase().includes(q.toLowerCase()),normalizeSearch:s=>String(s||'').toLowerCase()});
vm.runInContext(day.slice(0,day.indexOf('function dayFocusModel'))+upgrade.split('\n').find(l=>l.startsWith('function automaticStage('))+upgrade.split('\n').find(l=>l.startsWith('function clientDateMessage('))+seller.split('\n')[0]+kanban.slice(0,kanban.indexOf('let kanbanQuery')),ctx);
const run=s=>JSON.parse(JSON.stringify(vm.runInContext(s,ctx)));
assert.deepEqual(run('kanbanStages.map((_,i)=>kanbanStage([{},{contractPortal:"2026-11-01"},{contractSigned:"2026-11-02"},{implementationConfirmed:true},{activationStatus:"Ativada"}][i]))'),[0,1,2,3,4]);
ctx.client={id:'a',fantasy:'Teste',arrival:'2026-11-01',seller:'Ana'};
assert.ok(run('kanbanTransition(client,3,{},"2026-11-11")').error);
assert.ok(run('kanbanTransition(client,2,{contractPortal:"2026-11-10",contractSigned:"2026-11-09"},"2026-11-11")').error);
assert.ok(run('kanbanTransition(client,1,{contractPortal:"2026-11-31"},"2026-11-11")').error);
assert.ok(run('kanbanTransition(client,1,{contractPortal:"2026-11-12"},"2026-11-11")').error);
assert.ok(run('kanbanTransition(client,0,{},"2026-11-11")').error);
ctx.ready={...ctx.client,contractPortal:'2026-11-02',contractSigned:'2026-11-03',implementation:'2026-11-04',activationDate:'2026-11-06',activationSeller:'Vendedor original'};
assert.ok(run('kanbanTransition(ready,4,{activationTicket:""},"2026-11-11")').error);
assert.equal(run('kanbanTransition(ready,4,{activationTicket:"123",activationDate:"2026-11-08"},"2026-11-11")').data.activationDate,'2026-11-08');
for(const date of ['','2026-11-03','2026-11-12','2026-11-31']){
 ctx.activationDate=date;
 assert.ok(run('kanbanTransition(ready,4,{activationTicket:"123",activationDate},"2026-11-11")').error);
}
const moved=run('kanbanTransition(ready,4,{activationTicket:"123"},"2026-11-11")');
assert.equal(moved.data.activationDate,'2026-11-11');assert.equal(moved.data.activationStatus,'Ativada');assert.equal(moved.data.activationSeller,'Vendedor original');assert.equal(moved.data.postActivation,true);assert.equal(ctx.ready.activationDate,'2026-11-06');
assert.ok(run('kanbanTransition({...ready,activationStatus:"Ativada"},3,{},"2026-11-11")').error);
ctx.data={clients:[{id:'a',fantasy:'A',arrival:'2026-11-01',responsible:'Ana'},{id:'b',fantasy:'B',implementationConfirmed:true,responsible:'Júlio'},{id:'c',fantasy:'C',activationStatus:'Ativada',activationDate:'2026-10-10',responsible:'Ana'},{id:'d',fantasy:'D',activationStatus:'Ativada',activationDate:'2026-11-10',responsible:'Ana'}]};
assert.deepEqual(run('kanbanRows(data,{month:"2026-11"},"Ana").map(c=>c.id)'),['a','d','b']);
assert.deepEqual(run('kanbanRows(data,{owner:"__mine__",month:"2026-11"},"Ana").map(c=>c.id)'),['a','d']);
assert.equal(run('kanbanElapsed(data.clients[1],"2026-11-11")'),'Data não informada');
console.log('Kanban: etapas, ordenação, filtros, datas, avanço confirmado, vendedor preservado e ausência de mutação na validação OK.');
