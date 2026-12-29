const assert=require('node:assert/strict');
const {Farm,parse,execute}=require('./dist/logic.js');
const codes=['for i in range(4):\n    recolectar()\n    mover(Este)','for i in range(8):\n    sembrar("zanahoria")\n    mover(Este)\nesperar(4)\nfor i in range(8):\n    recolectar()\n    mover(Este)','for fila in range(8):\n    for columna in range(8):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\n    mover(Sur)'];
codes.forEach((code,i)=>{const f=new Farm(i);[...execute(parse(code),f)];assert.equal(f.complete,true);console.log('Misión',i+1,': OK')});
assert.throws(()=>[...execute(parse('mover(Abajo)'),new Farm())],/Nombre desconocido/);
assert.throws(()=>[...execute(parse('while True:\n    pass'),new Farm())],/Límite/);
console.log('Validación de errores y límite: OK');
const {Research,missionNeeds}=require('./dist/progression.js');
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
