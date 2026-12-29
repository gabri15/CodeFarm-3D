const assert=require('node:assert/strict');
const {Farm,parse,execute}=require('./src/logic.js');
const codes=['for i in range(4):\n    recolectar()\n    mover(Este)','for i in range(8):\n    sembrar("zanahoria")\n    mover(Este)\nesperar(4)\nfor i in range(8):\n    recolectar()\n    mover(Este)','for fila in range(8):\n    for columna in range(8):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\n    mover(Sur)'];
codes.forEach((code,i)=>{const f=new Farm(i);[...execute(parse(code),f)];assert.equal(f.complete,true);console.log('Misión',i+1,': OK')});
assert.throws(()=>[...execute(parse('mover(Abajo)'),new Farm())],/Nombre desconocido/);
assert.throws(()=>[...execute(parse('while True:\n    pass'),new Farm())],/Límite/);
console.log('Validación de errores y límite: OK');
const {Research,missionNeeds}=require('./src/progression.js');
let research=new Research();
assert.throws(()=>research.validate(parse('for i in range(4):\n    recolectar()')),/Tecnología bloqueada/);
assert.throws(()=>research.validate(parse('if True:\n    recolectar()')),/bloqueada/);
assert.throws(()=>research.validate(parse('sembrar("maiz")')),/bloqueada/);
assert.equal(research.buy('loops'),false);
research.add(8);assert.equal(research.buy('loops'),true);assert.equal(research.buy('planting'),true);
assert.equal(research.points,3);assert.equal(research.buy('conditional'),false);
research.add(50);assert.equal(research.buy('conditional'),true);
for(const ids of missionNeeds)for(const id of ids)research.grant(id);
const extraCodes=[
'for i in range(8):\n    sembrar("lechuga")\n    regar()\n    mover(Este)\nesperar(4)\nfor i in range(8):\n    recolectar()\n    mover(Este)',
'recogidos = 0\nwhile recogidos < 12:\n    if puede_recolectar():\n        recolectar()\n        recogidos += 1\n    mover(Este)\n    if pos_x() == 0:\n        mover(Sur)',
'def trabajar_fila():\n    for i in range(8):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\nfor fila in range(8):\n    trabajar_fila()\n    mover(Sur)'
];
extraCodes.forEach((code,i)=>{const f=new Farm(i+3);[...execute(research.validate(parse(code)),f)];assert.equal(f.complete,true);console.log('Misión',i+4,': OK')});
const restored=new Research(research.json());assert.equal(restored.points,research.points);assert.equal(restored.owned.size,research.owned.size);console.log('Desbloqueos, requisitos y guardado: OK');

// Regresiones del intérprete
const run=(code,level=0)=>{const f=new Farm(level),env=Object.create(null);[...execute(parse(code),f,env)];return {f,env}};
assert.equal(run('x = puede_recolectar() and recolectar()',2).f.fails,0);
assert.equal(run('x = True or recolectar()',2).f.fails,0);
assert.equal(run('x = True and recolectar()').f.harvested,1);
assert.equal(run('x = False or recolectar()').f.harvested,1);
assert.equal(run('x = False and recolectar() or recolectar()').f.harvested,1);
assert.equal(run('x = False and (recolectar() or no_existe)').f.harvested,0);
assert.throws(()=>run('x = False and (True'),/Falta \)/);
console.log('Cortocircuito de and/or: OK');
for(const [expr,value] of [['not 3 > 5',true],['not 1 == 2',true],['not False and False',false],['not True or True',true],['not not True',true],['not (3 > 5)',true]])assert.equal(run('x = '+expr).env.x,value,expr);
console.log('Precedencia de not: OK');
assert.equal(run('print("casilla #1") # comentario').f.last,'casilla #1');
assert.equal(run("print('a # b')").f.last,'a # b');
assert.equal(run('# solo comentario\nx = 1 # "texto"').env.x,1);
console.log('Almohadillas en textos: OK');

// Partidas guardadas dañadas
const {sanitizeSave}=require('./src/progression.js');
const blank={level:0,unlocked:0,completed:[],codes:{},research:null};
for(const raw of [null,undefined,5,'x',[],{completed:5},{completed:{},codes:null},{level:'a',unlocked:{},research:[]}])assert.deepEqual(sanitizeSave(raw,6),blank);
const good={level:2,unlocked:3,completed:[0,1],codes:{0:'pass'},research:{owned:['core','loops'],points:7}};
assert.deepEqual(sanitizeSave(good,6),good);
assert.deepEqual(sanitizeSave({...good,completed:5},6),{...good,completed:[]});
assert.equal(sanitizeSave({level:99},6).level,5);
assert.deepEqual(new Research({owned:5,points:'x'}).json(),{owned:['core'],points:0});
assert.deepEqual(new Research({owned:['constructor','loops']}).json().owned,['core','loops']);
console.log('Partidas guardadas dañadas: OK');
