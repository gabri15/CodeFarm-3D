(function(root){
const techs=[
{id:'core',name:'Control básico',branch:'root',cost:0,requires:[],icon:'⌖',syntax:'mover() · recolectar()',desc:'Control manual del robot y recolección.'},
{id:'loops',name:'Repetición',branch:'automation',cost:3,requires:['core'],icon:'↻',syntax:'for · range()',desc:'Repite una secuencia un número concreto de veces.'},
{id:'conditional',name:'Decisiones',branch:'automation',cost:4,requires:['loops'],icon:'◇',syntax:'if · else · puede_recolectar()',desc:'Detecta madurez y actúa dependiendo del estado del cultivo.'},
{id:'while',name:'Automatización reactiva',branch:'automation',cost:6,requires:['conditional','variables'],icon:'∞',syntax:'while',desc:'Ejecuta un bloque mientras se cumpla una condición.'},
{id:'functions',name:'Rutinas reutilizables',branch:'automation',cost:9,requires:['while'],icon:'ƒ',syntax:'def nombre():',desc:'Define y llama a tus propias rutinas sin parámetros.'},
{id:'planting',name:'Siembra',branch:'cultivation',cost:2,requires:['core'],icon:'✿',syntax:'sembrar() · esperar()',desc:'Planta maíz, zanahoria o lechuga y deja crecer los cultivos.'},
{id:'irrigation',name:'Riego de precisión',branch:'cultivation',cost:4,requires:['planting'],icon:'♧',syntax:'regar()',desc:'Avanza dos etapas de crecimiento en la casilla actual.'},
{id:'soil',name:'Análisis de parcela',branch:'cultivation',cost:5,requires:['irrigation','conditional'],icon:'▦',syntax:'cultivo() · madurez()',desc:'Consulta qué planta hay y su etapa de crecimiento.'},
{id:'sensors',name:'Localización',branch:'data',cost:2,requires:['core'],icon:'⊕',syntax:'pos_x() · pos_y()',desc:'Consulta las coordenadas del robot.'},
{id:'variables',name:'Memoria de trabajo',branch:'data',cost:3,requires:['sensors'],icon:'x',syntax:'x = 0 · x += 1',desc:'Guarda datos y utiliza contadores.'},
{id:'math',name:'Cálculo y lógica',branch:'data',cost:4,requires:['variables','conditional'],icon:'±',syntax:'% · // · and · or · not',desc:'Usa operaciones avanzadas y combina condiciones.'},
{id:'diagnostics',name:'Depuración',branch:'data',cost:3,requires:['variables'],icon:'>_',syntax:'print() · break · continue',desc:'Escribe en la terminal y modifica el flujo de los bucles.'}
];
const branches=[{id:'automation',name:'Automatización',icon:'↻',description:'Repetir, decidir, organizar'},{id:'cultivation',name:'Agronomía',icon:'✿',description:'Sembrar, regar, observar'},{id:'data',name:'Datos y sensores',icon:'⊕',description:'Medir, recordar, calcular'}];
const commands={mover:'core',move:'core',recolectar:'core',harvest:'core',sembrar:'planting',plant:'planting',esperar:'planting',wait:'planting',puede_recolectar:'conditional',can_harvest:'conditional',regar:'irrigation',cultivo:'soil',madurez:'soil',pos_x:'sensors',pos_y:'sensors',print:'diagnostics'};
const byId=Object.fromEntries(techs.map(t=>[t.id,t]));
const missionNeeds=[[],['loops','planting'],['conditional'],['irrigation'],['while','variables'],['functions']];
class Research {
 constructor(saved={}){this.owned=new Set(['core',...(Array.isArray(saved.owned)?saved.owned:[]).filter(id=>Object.hasOwn(byId,id))]);this.points=Number.isFinite(saved.points)?Math.max(0,saved.points):0;}
 has(id){return this.owned.has(id)}
 missing(id){return byId[id].requires.filter(x=>!this.has(x))}
 canBuy(id){const t=byId[id];return !!t&&!this.has(id)&&!this.missing(id).length&&this.points>=t.cost}
 buy(id){if(!this.canBuy(id))return false;this.points-=byId[id].cost;this.owned.add(id);return true}
 grant(id){if(!byId[id])return;for(let p of byId[id].requires)this.grant(p);this.owned.add(id)}
 add(n){this.points+=n}
 json(){return {owned:[...this.owned],points:this.points}}
 require(id,line){if(id&&!this.has(id))throw Error((line?'Línea '+line+': ':'')+'Tecnología bloqueada: '+byId[id].name+'. Desbloquéala en el árbol de progreso.')}
 validate(nodes){const walk=list=>{for(let n of list){let skill={for:'loops',if:'conditional',while:'while',assign:'variables',def:'functions',break:'diagnostics',continue:'diagnostics'}[n.kind];this.require(skill,n.line);if(n.expr){let clean=n.expr.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g,'""');for(let match of clean.matchAll(/\b([A-Za-z_]\w*)\s*\(/g))this.require(commands[match[1]],n.line);if(/(?:\/\/|%|\b(?:and|or|not)\b)/.test(clean))this.require('math',n.line)}if(n.body)walk(n.body);if(n.other)walk(n.other)}};walk(nodes);return nodes}
}
// Normaliza una partida guardada: conserva los campos válidos y descarta los dañados.
function sanitizeSave(raw,total){
 const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const data=isObject(raw)?raw:{};
 const index=v=>Number.isInteger(v)?Math.min(total-1,Math.max(0,v)):0;
 const level=index(data.level);
 return {
  level,
  unlocked:Math.max(level,index(data.unlocked)),
  completed:(Array.isArray(data.completed)?data.completed:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<total),
  codes:Object.fromEntries(Object.entries(isObject(data.codes)?data.codes:{}).filter(([,code])=>typeof code==='string')),
  research:isObject(data.research)?data.research:null
 };
}
root.Progression={sanitizeSave,techs,branches,commands,byId,missionNeeds,Research};if(typeof module!=='undefined')module.exports=root.Progression;
})(typeof window!=='undefined'?window:globalThis);
