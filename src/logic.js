(function(root){
const N=8, directions={Norte:[0,-1],Sur:[0,1],Este:[1,0],Oeste:[-1,0],North:[0,-1],South:[0,1],East:[1,0],West:[-1,0]};
const missions=[
{title:'La primera cosecha',topic:'Secuencias',desc:'Aprende a controlar a NEO. Recoge los cuatro cultivos maduros de la fila inicial, moviéndote hacia el este.',target:4,label:'Cultivos recogidos',code:'# Recoge el maíz de la primera fila\nrecolectar()\nmover(Este)\n# Continúa desde aquí...\n',hint:'En (0, 0) hay maíz maduro. Alterna recolectar() y mover(Este) hasta recoger cuatro cultivos.',commands:['mover(Este)','recolectar()']},
{title:'Siembra inteligente',topic:'Bucles for',desc:'Siembra ocho zanahorias en la primera fila. Espera a que crezcan y vuelve a recogerlas. Utiliza un bucle para evitar repetir código.',target:8,label:'Zanahorias recogidas',code:'# Siembra una fila de zanahorias\nfor i in range(8):\n    sembrar("zanahoria")\n    mover(Este)\n# Espera y vuelve a recolectar\n',hint:'El terreno se conecta por los bordes. Al salir por el este de la última casilla vuelves a la primera. Un cultivo tarda cuatro ciclos en madurar; usa esperar(4) antes de un segundo bucle.',commands:['sembrar("zanahoria")','mover(Este)','esperar(4)','recolectar()','for i in range(8):']},
{title:'Granja autónoma',topic:'Condicionales y bucles',desc:'Recorre toda la parcela y recoge al menos 16 cultivos maduros sin intentar recoger los que no estén listos.',target:16,label:'Cultivos recogidos',code:'# Examina cada casilla de la granja\nfor fila in range(8):\n    for columna in range(8):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\n    # Desplázate a la siguiente fila\n',hint:'Añade mover(Sur) con cuatro espacios de indentación tras el bucle interior. Así recorrerás las 64 casillas sin visitar la misma fila repetidamente.',commands:['puede_recolectar()','mover(Sur)','mover(Este)','recolectar()','if puede_recolectar():']},
{title:'Invernadero eficiente',topic:'Riego de precisión',desc:'Planta y recoge ocho lechugas; usa regar() al menos cuatro veces sobre cultivos en crecimiento.',target:8,label:'Lechugas recogidas',type:'lechuga',extra:'Riegos',code:'# Planta y riega cada lechuga\nfor i in range(8):\n    sembrar("lechuga")\n    # Riega el cultivo\n    mover(Este)\n# Recoge la fila madura\n',hint:'Después de sembrar añade regar(). Después de recorrer la fila, repite recolectar() y mover(Este) ocho veces.',commands:['sembrar("lechuga")','regar()','mover(Este)','recolectar()']},
{title:'Patrulla autónoma',topic:'Variables y while',desc:'Recoge doce cultivos en una patrulla usando un contador y un bucle while. Practica la lógica de parada.',target:12,label:'Cultivos recogidos',extra:'while + variable',code:'# Cuenta los cultivos recogidos\nrecogidos = 0\nwhile recogidos < 12:\n    if puede_recolectar():\n        recolectar()\n        recogidos += 1\n    mover(Este)\n    # Cambia de fila cada vuelta\n',hint:'Usa if pos_x() == 0: después de mover(Este), y dentro ejecuta mover(Sur). Así no te quedarás en la primera fila.',commands:['pos_x()','mover(Sur)','recogidos += 1','while recogidos < 12:']},
{title:'Rutinas de producción',topic:'Funciones propias',desc:'Crea una función para trabajar una fila completa y reutilízala. Recolecta 24 cultivos ejecutando al menos una rutina propia.',target:24,label:'Cultivos recogidos',extra:'Rutina propia',code:'# Crea una rutina reutilizable\ndef trabajar_fila():\n    for i in range(8):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\n# Llama a la rutina y cambia de fila\n',hint:'Usa for fila in range(8): y dentro llama trabajar_fila() y mover(Sur).',commands:['trabajar_fila()','mover(Sur)','for fila in range(8):','def trabajar_fila():']}

];
class Farm {
 constructor(level=0){this.reset(level)}
 reset(level){this.level=level;this.x=0;this.z=0;this.ticks=0;this.harvested=0;this.planted=0;this.fails=0;this.watered=0;this.byType={maiz:0,zanahoria:0,lechuga:0};this.used=new Set();this.last='';this.direction='Este';this.cells=Array.from({length:64},(_,i)=>{let x=i%8,z=Math.floor(i/8);if(level===0&&z===0&&x<4)return {type:'maiz',age:4};if(level===0&&z>1&&(x+z*2)%7===0)return {type:'lechuga',age:0};if((level===2||level>=4)&&(x*3+z*5)%4!==0)return {type:['maiz','zanahoria','lechuga'][(x+z)%3],age:(x+z)%4===0?0:4};return null})}
 get cell(){return this.cells[this.z*8+this.x]}
 tick(n=1){for(let i=0;i<n;i++){this.ticks++;for(const c of this.cells)if(c)c.age=Math.min(4,c.age+1)}}
 ready(){return !!this.cell&&this.cell.age>=4}
 call(name,args){let result=null;let action=true;switch(name){
 case 'mover':case 'move':{const d=directions[args[0]];if(!d)throw Error('Dirección desconocida. Usa Norte, Sur, Este u Oeste.');this.x=(this.x+d[0]+8)%8;this.z=(this.z+d[1]+8)%8;this.direction=args[0];this.last='Movimiento '+args[0];this.tick();break}
 case 'recolectar':case 'harvest':if(this.ready()){this.last='Recogido: '+this.cell.type;this.byType[this.cell.type]++;this.cells[this.z*8+this.x]=null;this.harvested++;result=true}else{this.last='No hay un cultivo maduro aquí';this.fails++;result=false}this.tick();break;
 case 'sembrar':case 'plant':{let t=String(args[0]||'zanahoria').toLowerCase().replace('í','i');if(!['maiz','zanahoria','lechuga'].includes(t))throw Error('Cultivo desconocido: '+t);if(!this.cell){this.cells[this.z*8+this.x]={type:t,age:0};this.planted++;this.last='Sembrado: '+t;result=true}else{this.last='La casilla ya está ocupada';result=false}this.tick();break}
 case 'esperar':case 'wait':{const n=args[0]??1;if(!Number.isInteger(n)||n<1||n>25)throw Error('esperar() acepta de 1 a 25 ciclos.');this.tick(n);this.last='Espera: '+n+' ciclos';break}
 case 'puede_recolectar':case 'can_harvest':result=this.ready();action=false;break;
 case 'regar':if(this.cell&&this.cell.age<4){this.cell.age=Math.min(4,this.cell.age+2);this.watered++;this.last='Riego aplicado';result=true}else{this.last='No hay un cultivo que necesite riego';result=false}this.tick();break;
 case 'cultivo':result=this.cell?.type||'vacio';action=false;break;case 'madurez':result=this.cell?.age||0;action=false;break;
 case 'pos_x':result=this.x;action=false;break;case 'pos_y':result=this.z;action=false;break;case 'print':this.last=args.map(String).join(' ');break;
 default:throw Error('Comando desconocido: '+name);
 }return {result,action}}
 get progress(){let m=missions[this.level];return m.type?this.byType[m.type]:this.level===1?this.byType.zanahoria:this.harvested}
 get extraReady(){return this.level===3?this.watered>=4:this.level===4?this.used.has('while')&&this.used.has('assign'):this.level===5?this.used.has('function-call'):true}
 get complete(){return this.progress>=missions[this.level].target&&(this.level!==2||this.fails===0)&&this.extraReady}
}
// Elimina el comentario final respetando los # que estén dentro de un texto.
function stripComment(s){return s.match(/^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[^#])*/)[0]}
function parse(code){
 const rows=code.split(/\r?\n/).map((s,i)=>({s:s.replace(/\t/g,'    '),line:i+1})).map(r=>({...r,s:stripComment(r.s)})).filter(r=>r.s.trim()).map(r=>({...r,indent:r.s.match(/^ */)[0].length,s:r.s.trim()}));
 let p=0;function block(indent){const out=[];while(p<rows.length){const r=rows[p];if(r.indent<indent)break;if(r.indent>indent)throw Error('Línea '+r.line+': indentación inesperada');if(/^else\s*:/.test(r.s))break;p++;let m;let node={line:r.line};
 if((m=r.s.match(/^for\s+([A-Za-z_]\w*)\s+in\s+range\((.*)\)\s*:$/)))Object.assign(node,{kind:'for',var:m[1],expr:m[2]});
 else if((m=r.s.match(/^def\s+([A-Za-z_]\w*)\s*\(\s*\)\s*:$/)))Object.assign(node,{kind:'def',name:m[1]});
 else if((m=r.s.match(/^(if|while)\s+(.+)\s*:$/)))Object.assign(node,{kind:m[1],expr:m[2]});
 else if(r.s==='pass'||r.s==='break'||r.s==='continue')node.kind=r.s;
 else if((m=r.s.match(/^([A-Za-z_]\w*)\s*(\+=|-=|=(?!=))\s*(.+)$/)))Object.assign(node,{kind:'assign',var:m[1],op:m[2],expr:m[3]});
 else Object.assign(node,{kind:'expr',expr:r.s});
 if(['for','if','while','def'].includes(node.kind)){if(p>=rows.length||rows[p].indent<=indent)throw Error('Línea '+r.line+': falta un bloque indentado');node.body=block(rows[p].indent);if(node.kind==='if'&&p<rows.length&&rows[p].indent===indent&&rows[p].s==='else:'){p++;if(p>=rows.length||rows[p].indent<=indent)throw Error('Falta el bloque de else');node.other=block(rows[p].indent)}}
 out.push(node)}return out}
 const result=block(0);if(p<rows.length)throw Error('Línea '+rows[p].line+': bloque inesperado');return result;
}
function tokens(s){let out=[],i=0;while(i<s.length){if(/\s/.test(s[i])){i++;continue}let m=s.slice(i).match(/^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\d+(?:\.\d+)?|[A-Za-z_]\w*|==|!=|<=|>=|\/\/|[()+,*/%<>-])/);if(!m)throw Error('Símbolo no admitido: '+s[i]);out.push(m[0]);i+=m[0].length}return out}
function evaluate(expr,env,farm){let ts=tokens(expr),i=0,acted=false,skip=0;const prec={or:1,and:2,'==':3,'!=':3,'<':3,'>':3,'<=':3,'>=':3,'+':4,'-':4,'*':5,'/':5,'//':5,'%':5};
 // Con skip>0 se analiza la expresión sin ejecutarla (cortocircuito de and/or).
 function primary(){let t=ts[i++];if(t===undefined)throw Error('Expresión incompleta');if(t==='not')return !expression(prec['==']);if(t==='-')return -primary();if(t==='('){let v=expression(0);if(ts[i++]!==')')throw Error('Falta )');return v}
 if(/^\d/.test(t))return Number(t);if(/^['"]/.test(t))return t.slice(1,-1);if(t==='True')return true;if(t==='False')return false;if(t==='None')return null;if(ts[i]==='('){i++;let args=[];if(ts[i]!==')'){do{args.push(expression(0));if(ts[i]!==',')break;i++}while(true)}if(ts[i++]!==')')throw Error('Falta ) en '+t);if(t==='range')throw Error('range solo se usa con for');if(skip)return null;const r=farm.call(t,args);acted ||= r.action;return r.result}if(skip)return null;if(Object.hasOwn(env,t))return env[t];if(Object.hasOwn(directions,t))return t;throw Error('Nombre desconocido: '+t)}
 function expression(min){let a=primary();while(i<ts.length&&prec[ts[i]]>=min){let op=ts[i++],short=(op==='and'&&!a)||(op==='or'&&!!a);if(short)skip++;let b=expression(prec[op]+1);if(short)skip--;switch(op){case '+':a+=b;break;case '-':a-=b;break;case '*':a*=b;break;case '/':a/=b;break;case '//':a=Math.floor(a/b);break;case '%':a=((a%b)+b)%b;break;case '==':a=a===b;break;case '!=':a=a!==b;break;case '<':a=a<b;break;case '>':a=a>b;break;case '<=':a=a<=b;break;case '>=':a=a>=b;break;case 'and':a=a&&b;break;case 'or':a=a||b;break}}return a}
 let v=expression(0);if(i!==ts.length)throw Error('Expresión no válida');return {v,acted}}
function* execute(nodes,farm,env=Object.create(null)){let count=0,depth=0,functions=Object.create(null);function* run(list){for(const node of list){if(++count>15000)throw Error('Límite de 15.000 pasos alcanzado.');const evalv=e=>evaluate(e,env,farm).v;farm.used.add(node.kind);try{switch(node.kind){case 'def':functions[node.name]=node.body;yield {line:node.line,action:false};break;case 'for':{let parts=node.expr.split(',').map(x=>evalv(x.trim()));if(parts.length<1||parts.length>3||parts.some(x=>!Number.isInteger(x)))throw Error('range requiere enteros');let [start,end,step]=parts.length===1?[0,parts[0],1]:[parts[0],parts[1],parts[2]??1];if(step===0)throw Error('range no admite paso cero');for(let j=start;step>0?j<end:j>end;j+=step){if(++count>15000)throw Error('Límite de pasos alcanzado');env[node.var]=j;yield {line:node.line,action:false};let r=yield*run(node.body);if(r==='break')break}break}
 case 'while':while(evalv(node.expr)){if(++count>15000)throw Error('Límite de pasos alcanzado');yield {line:node.line,action:false};let r=yield*run(node.body);if(r==='break')break}break;
 case 'if':yield {line:node.line,action:false};{let r=yield*run(evalv(node.expr)?node.body:node.other||[]);if(r)return r}break;
 case 'break':case 'continue':return node.kind;
 case 'pass':yield {line:node.line,action:false};break;
 default:{let fn=node.kind==='expr'&&node.expr.match(/^([A-Za-z_]\w*)\s*\(\s*\)$/);if(fn&&Object.hasOwn(functions,fn[1])){if(++depth>30)throw Error('Límite de llamadas anidadas');farm.used.add('function-call');yield {line:node.line,action:false};yield*run(functions[fn[1]]);depth--;break}let e=evaluate(node.expr,env,farm);if(node.kind==='assign'){if(node.op==='=')env[node.var]=e.v;else env[node.var]=(env[node.var]??0)+(node.op==='+='?e.v:-e.v)}yield {line:node.line,action:e.acted};}
 }}catch(e){if(!e.message.startsWith('Línea '))e.message='Línea '+node.line+': '+e.message;throw e}}}
 yield*run(nodes)}
root.CodeFarm={Farm,missions,parse,execute,directions};if(typeof module!=='undefined')module.exports=root.CodeFarm;
})(typeof window!=='undefined'?window:globalThis);
