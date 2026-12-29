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
const blank={level:0,unlocked:0,completed:[],codes:{},research:null,paint:0};
for(const raw of [null,undefined,5,'x',[],{completed:5},{completed:{},codes:null},{level:'a',unlocked:{},research:[]}])assert.deepEqual(sanitizeSave(raw,6),blank);
const good={level:2,unlocked:3,completed:[0,1],codes:{0:'pass'},research:{owned:['core','loops'],points:7},paint:2};
assert.deepEqual(sanitizeSave(good,6),good);
assert.deepEqual(sanitizeSave({...good,completed:5},6),{...good,completed:[]});
assert.equal(sanitizeSave({level:99},6).level,5);
assert.deepEqual(new Research({owned:5,points:'x'}).json(),{owned:['core'],points:0});
assert.deepEqual(new Research({owned:['constructor','loops']}).json().owned,['core','loops']);
console.log('Partidas guardadas dañadas: OK');

// Campaña ampliada: soluciones de las misiones 7 a 12, siguiendo sus pistas
const {missions}=require('./src/logic.js');
const {techs,branches,byId}=require('./src/progression.js');
const cosechar='def cosechar_fila():\n    for i in range(8):\n        recolectar()\n        mover(Este)\n';
const start=i=>missions[i].code;
const advanced=[
start(6).replace('        # Añade aquí un elif para la zanahoria\n','        elif cultivo() == "zanahoria":\n            recolectar()\n'),
'plan = ["maiz", "zanahoria", "lechuga", "maiz", "zanahoria", "lechuga"]\nfor semilla in plan:\n    sembrar(semilla)\n    mover(Este)\nfor i in range(2):\n    mover(Este)\nfor i in range(6):\n    recolectar()\n    mover(Este)',
start(8)+'plantar_fila("zanahoria")\n'+cosechar+'cosechar_fila()\nmover(Norte)\ncosechar_fila()',
start(9).replace('    # Abona aquí la planta','    abonar()')+'for i in range(8):\n    recolectar()\n    mover(Este)',
start(10).replace('    pass','    ir_a(punto[0], punto[1])\n    recolectar()'),
start(11)+'for semilla in plan:\n    plantar_fila(semilla)\nir_a(0, 0)\nfor fila in range(4):\n    for i in range(8):\n        recolectar()\n        mover(Este)\n    mover(Sur)'
];
assert.equal(missions.length,12);assert.equal(missionNeeds.length,12);
{
 // Cada misión debe poder resolverse solo con las tecnologías que exige y sin repetir misiones para ganar puntos.
 const r=new Research();
 const solutions=[codes[0],codes[1],codes[2],...extraCodes,...advanced];
 const buyWithNeeds=id=>{if(r.has(id))return;byId[id].requires.forEach(buyWithNeeds);assert.equal(r.buy(id),true,'Faltan puntos para '+id+' (hay '+r.points+')')};
 solutions.forEach((code,i)=>{
  if(i===0)code='recolectar()\nmover(Este)\nrecolectar()\nmover(Este)\nrecolectar()\nmover(Este)\nrecolectar()';
  missionNeeds[i].forEach(buyWithNeeds);
  const f=new Farm(i,r.owned);[...execute(r.validate(parse(code)),f)];
  assert.equal(f.complete,true,'Misión '+(i+1)+': '+f.progress+'/'+f.mission.target+' '+f.failure);
  // El código inicial no debe completar la misión por sí solo.
  const s=new Farm(i,r.owned);try{[...execute(r.validate(parse(missions[i].code)),s)]}catch(e){assert.match(e.message,/Límite/)}assert.equal(s.complete,false,'Misión '+(i+1)+' se completa sin cambios');
  r.add(f.harvested+4);console.log('Misión',i+1,'con sus tecnologías: OK ('+f.ticks+' ciclos, '+r.points+' PI)');
 });
}
{
 let f=run('for i in range(8):\n    recolectar()\n    mover(Este)\nmover(Sur)',6).f;assert.match(f.failure,/lechuga/);assert.equal(f.complete,false);
 f=new Farm(10);[...execute(parse('esperar(25)\nesperar(25)\n'+advanced[4]),f)];assert.match(f.failure,/45 ciclos/);assert.equal(f.complete,false);
 f=new Farm(10);[...execute(parse(advanced[4]+'\nfor i in range(3):\n    esperar(25)'),f)];assert.equal(f.complete,true);
 f=new Farm(4);[...execute(parse('x = 0\nwhile False:\n    pass'),f)];assert.equal(f.extraReady,false);
 console.log('Condiciones de fallo de las misiones: OK');
}

// Lenguaje ampliado
const env=(code)=>run(code,1).env;
assert.equal(env('x = 2\nif x == 1:\n    y = 1\nelif x == 2:\n    y = 2\nelse:\n    y = 3').y,2);
assert.equal(env('if False:\n    y = 1\nelif False:\n    y = 2\nelse :\n    y = 3').y,3);
assert.equal(env('def f(a, b):\n    return a * b\nx = f(3, 4) + 1').x,13);
assert.equal(env('def f(n):\n    for i in range(9):\n        if i == n:\n            return i\nx = f(5)').x,5);
assert.equal(env('x = 1\ndef f():\n    x = 5\nf()').x,1);
assert.equal(env('x = 1\ndef f():\n    global x\n    x += 5\nf()').x,6);
assert.deepEqual(env('a = [1, 2]\na.append(3)\na[0] = 9\nx = len(a) + a[-1]\ny = 9 in a\nz = 1 not in a'),Object.assign(Object.create(null),{a:[9,2,3],x:6,y:true,z:true}));
assert.deepEqual(env('a = [\n    "x",\n    "y"\n]').a,['x','y']);
assert.equal(env('x = 3 > 2 > 1').x,true);assert.equal(env('x = -2 ** 2').x,-4);assert.equal(env('x = -7 // 2').x,-4);assert.equal(env('x = -7 % 3').x,2);
assert.equal(env('t = 0\nfor i in range(5):\n    if i == 1:\n        continue\n    if i == 4:\n        break\n    t += i').t,5);
for(const [code,message] of [['x = 1 / 0',/División entre cero/],['x += 1',/Nombre desconocido: x/],['recolectar(9)',/necesita 0/],['x = [1][3]',/fuera de la lista/],['return 3',/dentro de una función/],['break',/dentro de un bucle/],['x = 1\ndef f():\n    x += 1\nf()',/global x/],['if x = 3:\n    pass',/==/],['for i in range(3)\n    pass',/Falta :/],['import os',/no está disponible/],['mover(Este',/Falta \)/],['print("a)',/comillas/],['else:\n    pass',/necesita un if/],['x = recolectar',/paréntesis/],['def f():\n    f()\nf()',/anidadas/],['mover()',/necesita 1/],['sembrar("calabaza")',/Calabazas/],['x = 1 + "a"',/No se puede usar/],['x = [].foo()',/Método desconocido/]])assert.throws(()=>env(code),e=>message.test(e.message)&&/^Línea \d+: /.test(e.message),code);
console.log('Lenguaje ampliado y mensajes de error: OK');

// Bloqueos del árbol
const basic=new Research({owned:['loops','conditional','variables','functions']});
for(const [code,name] of [['if True:\n    pass\nelif True:\n    pass','múltiples'],['def f(a):\n    pass','parámetros'],['x = [1]','Listas'],['x = 5 % 2','Cálculo'],['ir_a(1, 1)','GPS'],['abonar()','Abono'],['x = ciclo()','Inventario'],['x = explorar(Sur)','Radar']])assert.throws(()=>basic.validate(parse(code)),new RegExp('Línea \\d+: Tecnología bloqueada: .*'+name),code);
basic.validate(parse('def ciclo():\n    pass\nciclo()'));basic.validate(parse('constructor()'));
assert.equal(techs.length,24);
const seen=new Set();for(const t of techs){assert.ok(t.lesson&&t.desc&&t.syntax,t.id);assert.ok(t.requires.every(id=>seen.has(id)||byId[id].branch!==t.branch),t.id);seen.add(t.id);if(t.example){const all=new Research();techs.forEach(x=>all.grant(x.id));[...execute(all.validate(parse(t.example)),new Farm(0,all.owned))]}}
const lessons=new Research({points:99});assert.equal((lessons.buy('loops'),lessons.lesson('loops').opensBranch),true);lessons.buy('conditional');assert.equal(lessons.lesson('conditional').opensBranch,false);techs.forEach(t=>lessons.grant(t.id));assert.equal(lessons.lesson('gps').completesBranch,true);
assert.equal(sanitizeSave({level:5,unlocked:5,completed:[0,1,2,3,4,5]},12).unlocked,6);
{const f=new Farm(9,new Set(['pumpkin','seeds']));[...execute(parse('sembrar("Calabaza")\nabonar()\nesperar(6)\nrecolectar()'),f)];assert.equal(f.byType.calabaza,2)}
console.log('Árbol ampliado, explicaciones y mejoras: OK');

// Autocompletado
const {suggest,reference}=require('./src/autocomplete.js');
const names=(text,owned,options)=>{const caret=text.indexOf('|');return suggest(text.replace('|',''),caret,new Set(['core',...owned]),options).items.map(i=>i.name)};
const complete=(text,owned,name)=>{const caret=text.indexOf('|'),code=text.replace('|',''),r=suggest(code,caret,new Set(['core',...owned])),i=r.items.find(x=>x.name===name);return code.slice(0,r.from)+i.insert+code.slice(caret+(i.over||0))};
assert.deepEqual(names('rec|',[]),['recolectar']);
assert.deepEqual(names('fo|',[]),[]);assert.deepEqual(names('fo|',['loops']),['for']);
assert.deepEqual(names('x = fo|',['loops','variables']),[]);
assert.deepEqual(names('mover(|',[]),['Norte','Sur','Este','Oeste']);assert.deepEqual(names('mover(s|)',[]),['Sur']);
assert.deepEqual(names('sembrar("|',['planting']),['maiz','zanahoria','lechuga']);assert.ok(names('sembrar(|)',['planting','pumpkin']).includes('calabaza'));
assert.deepEqual(names('# rec|',[]),[]);assert.deepEqual(names('print("rec|',['diagnostics']),[]);assert.deepEqual(names('def rec|',['functions']),[]);assert.deepEqual(names('|',[]),[]);
assert.ok(names('|',[],{all:true}).includes('mover'));
assert.deepEqual(names('plan.a|',['lists']),['append']);
assert.ok(names('def trabajar():\n    pass\ntra|',['functions']).includes('trabajar'));assert.ok(names('contador = 0\ncon|',['variables']).includes('contador'));
assert.equal(names('p|',['sensors','loops','conditional'],{recommended:['pos_y']})[0],'pos_y');
assert.equal(complete('mo|',[],'mover'),'mover(|)');
for(const text of ['mover(E|)','mover(E|'])assert.equal(complete(text,[],'Este'),'mover(Este)|');
for(const text of ['sembrar(m|)','sembrar("m|")','sembrar("m|"','sembrar("m|'])assert.equal(complete(text,['planting'],'maiz'),'sembrar("maiz")|',text);
assert.equal(complete('if cultivo() == "m|":',['conditional','soil','planting'],'maiz'),'if cultivo() == "maiz"|:');
assert.ok(reference.every(r=>byId[r.tech]));
{const known=new Set(reference.map(r=>r.name));for(const name of Object.keys(require('./src/progression.js').commands))if(!['move','harvest','plant','wait','can_harvest'].includes(name))assert.ok(known.has(name),name)}
console.log('Autocompletado: OK');
