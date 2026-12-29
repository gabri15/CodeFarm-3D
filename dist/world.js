(function(){
const B=window.BABYLON;
// En la simulación z crece hacia el sur; en la escena, hacia el fondo (norte).
const sceneZ=z=>7-z;
window.FarmView=class {
 constructor(canvas){this.canvas=canvas;this.engine=new B.Engine(canvas,true,{preserveDrawingBuffer:true,stencil:true});this.scene=new B.Scene(this.engine);let s=this.scene;s.clearColor=new B.Color4(.66,.79,.64,1);s.ambientColor=new B.Color3(.6,.65,.55);
 this.camera=new B.ArcRotateCamera('camera',-Math.PI/2.5,Math.PI/3.15,15.7,new B.Vector3(3.55,.55,3.55),s);this.camera.attachControl(canvas,true);this.camera.lowerRadiusLimit=7;this.camera.upperRadiusLimit=23;this.camera.lowerBetaLimit=.25;this.camera.upperBetaLimit=1.35;this.camera.wheelPrecision=40;this.camera.pinchPrecision=75;this.camera.panningSensibility=0;this.camera.inertia=.72;this.camera.fov=.76;
 let hemi=new B.HemisphericLight('sky',new B.Vector3(.2,1,-.4),s);hemi.intensity=.93;let sun=new B.DirectionalLight('sun',new B.Vector3(-.6,-1,.65),s);sun.position=new B.Vector3(9,15,-9);sun.intensity=2.0;this.shadow=new B.ShadowGenerator(1024,sun);this.shadow.useBlurExponentialShadowMap=true;this.shadow.blurKernel=16;
 this.mats={};for(let [n,c] of Object.entries({grass:'#95b46b',edge:'#5c8050',earth:'#775a43',soil:'#a48158',soil2:'#96734d',furrow:'#886442',wood:'#ceae7b',leaf:'#518746',leaf2:'#7cae50',darkleaf:'#35683d',gold:'#e9be58',orange:'#e88a47',cream:'#f1e7ce',metal:'#223d39',teal:'#61b9a2',glass:'#183e4c',white:'#f2f1e0',yellow:'#f5d276',stone:'#86958c',water:'#75b6bf',roof:'#ae664e'})){let m=new B.StandardMaterial(n,s);m.diffuseColor=B.Color3.FromHexString(c);m.specularColor=new B.Color3(.05,.05,.05);this.mats[n]=m}
 this.box('terrain',9.55,.65,9.55,3.5,-.4,3.5,'edge');this.box('grass',9.55,.22,9.55,3.5,-.04,3.5,'grass');
 // Raised plots with small plough ridges.
 this.cells=[];for(let z=0;z<8;z++)for(let x=0;x<8;x++){let b=this.box('plot',.94,.19,.94,x,.17,sceneZ(z),(x+z)%2?'soil':'soil2');for(let k=-1;k<=1;k++)this.box('row',.72,.024,.047,x,.278,sceneZ(z)+k*.24,'furrow',null,false);this.cells.push({base:b,plant:null,key:''})}
 // Perimeter posts and rail fencing; leave western entrance.
 for(let z=-.85;z<=7.9;z+=1.75){for(let x of [-.85,7.85]){if(x<0&&z>2&&z<5)continue;this.box('post',.11,.63,.11,x,.34,z,'wood');}}
 for(let x=-.85;x<=7.9;x+=1.75)for(let z of [-.85,7.85])this.box('post',.11,.63,.11,x,.34,z,'wood');
 for(let y of [.23,.48]){this.box('rail',8.7,.075,.08,3.5,y,-.85,'wood',null,false);this.box('rail',8.7,.075,.08,3.5,y,7.85,'wood',null,false);this.box('rail',.08,.075,8.7,7.85,y,3.5,'wood',null,false);this.box('rail',.08,.075,3.5,-.85,y,.9,'wood',null,false);this.box('rail',.08,.075,3.5,-.85,y,6.1,'wood',null,false)}
 // Small utility depot and trees, on an independent landscape.
 this.box('depot',1.8,1.3,1.6,9.25,.62,5.7,'cream');let roof=this.cylinder('roof',2.2,0,1.0,9.25,1.76,5.7,'roof',4);roof.rotation.y=Math.PI/4;this.box('door',.65,.85,.07,9.25,.45,4.87,'metal');this.box('window',.45,.4,.07,9.85,.85,4.87,'glass');
 this.box('depotbase',2.3,.22,2.1,9.25,-.04,5.7,'edge');for(let [x,z,t] of [[-1.6,-1.7,1.25],[8.6,-1.5,1.6],[-1.8,8.6,1.35],[9.1,8.1,1.1]]) this.tree(x,z,t);
 for(let [x,z] of [[-1.3,5.9],[8.7,1.1],[2,8.5],[5,-1.2]]){let r=B.MeshBuilder.CreatePolyhedron('stone',{type:1,size:.24},s);r.position.set(x,.04,z);r.scaling.y=.65;r.material=this.mats.stone;this.shadow.addShadowCaster(r)}
 this.robot=new B.TransformNode('NEO',s);this.robot.position.set(0,.29,sceneZ(0));let r=this.robot;
 this.box('chassis',.74,.23,.65,0,.2,0,'metal',r);for(let x of [-.37,.37]){let w=this.cylinder('wheel',.31,.31,.16,x,.15,0,'metal',12,r);w.rotation.z=Math.PI/2;let hub=this.cylinder('hub',.16,.16,.17,x,.15,0,'teal',12,r);hub.rotation.z=Math.PI/2}
 this.box('body',.62,.39,.59,0,.47,0,'white',r);this.box('chest',.36,.18,.04,0,.48,-.305,'teal',r);this.box('neck',.23,.14,.23,0,.72,0,'metal',r);this.head=new B.TransformNode('head',s);this.head.parent=r;this.head.position.y=.89;this.box('head',.58,.36,.48,0,0,0,'cream',this.head);this.box('visor',.47,.22,.055,0,.01,-.25,'glass',this.head);for(let x of [-.13,.13])this.box('eye',.055,.07,.015,x,.025,-.286,'teal',this.head);this.box('antenna',.035,.18,.035,.15,.25,0,'metal',this.head);this.sphere('signal',.10,.15,.36,0,'yellow',this.head);
 this.target=new B.Vector3(0,.29,sceneZ(0));this.targetAngle=0;this.engine.runRenderLoop(()=>{let dt=Math.min(.05,this.engine.getDeltaTime()/1000);let diff=this.target.subtract(r.position);if(diff.length()>3.5)r.position.copyFrom(this.target);else r.position.addInPlace(diff.scale(Math.min(1,dt*10)));let d=Math.atan2(Math.sin(this.targetAngle-r.rotation.y),Math.cos(this.targetAngle-r.rotation.y));r.rotation.y+=d*Math.min(1,dt*10);this.head.position.y=.89+Math.sin(performance.now()/400)*.012;s.render()});window.addEventListener('resize',()=>this.engine.resize());new ResizeObserver(()=>this.engine.resize()).observe(canvas);
 }
 box(name,w,h,d,x,y,z,mat,parent=null,shadow=true){let m=B.MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},this.scene);if(parent)m.parent=parent;m.position.set(x,y,z);m.material=this.mats[mat];m.receiveShadows=true;if(shadow)this.shadow.addShadowCaster(m);return m}
 cylinder(name,bottom,top,height,x,y,z,mat,tess=8,parent=null){let m=B.MeshBuilder.CreateCylinder(name,{diameterBottom:bottom,diameterTop:top,height,tessellation:tess},this.scene);if(parent)m.parent=parent;m.position.set(x,y,z);m.material=this.mats[mat];m.receiveShadows=true;this.shadow.addShadowCaster(m);return m}
 sphere(name,diam,x,y,z,mat,parent){let m=B.MeshBuilder.CreateSphere(name,{diameter:diam,segments:5},this.scene);if(parent)m.parent=parent;m.position.set(x,y,z);m.material=this.mats[mat];this.shadow.addShadowCaster(m);return m}
 tree(x,z,t){this.cylinder('trunk',.22,.13,t,x,t*.4,z,'earth',6);for(let k=0;k<3;k++)this.cylinder('crown',t*(1-k*.19),0,t*.7,x,t*.7+k*t*.34,z,k===1?'leaf2':'leaf',7)}
 makePlant(x,z,c){let p=new B.TransformNode('plant',this.scene);p.position.set(x,.29,z);let a=.24+c.age*.19;
 if(c.type==='maiz'){for(let i=-1;i<=1;i++){let px=i*.24;this.cylinder('stem',.045,.035,.67,px,.33,0,'darkleaf',6,p);let l=this.box('leaf',.07,.08,.32,px,.38,.06,'leaf2',p);l.rotation.x=.65;let l2=this.box('leaf',.29,.06,.085,px-.07,.25,0,'leaf',p);l2.rotation.z=-.42;this.cylinder('cob',.11,.07,.22,px,.54,.055,'gold',7,p)}}
 else if(c.type==='zanahoria'){for(let i=-1;i<=1;i++){let px=i*.23;this.cylinder('root',.05,.17,.27,px,.11,0,'orange',7,p);for(let k=0;k<3;k++){let leaf=this.box('top',.05,.26,.055,px+(k-1)*.045,.32,0,'leaf2',p);leaf.rotation.z=(k-1)*.55}}}
 else {for(let i=0;i<6;i++){let ang=i*Math.PI/3;let leaf=this.sphere('lettuce',.37,Math.sin(ang)*.14,.12,Math.cos(ang)*.14,i%2?'leaf2':'leaf',p);leaf.scaling.y=.6}this.sphere('heart',.28,0,.22,0,'leaf2',p)}
 p.scaling.setAll(a);return p}
 update(f){this.target.set(f.x,.29,sceneZ(f.z));const dirs={Norte:Math.PI,Este:-Math.PI/2,Sur:0,Oeste:Math.PI/2,North:Math.PI,East:-Math.PI/2,South:0,West:Math.PI/2};this.targetAngle=dirs[f.direction]||0;
 for(let i=0;i<64;i++){let c=f.cells[i],v=this.cells[i],key=c?c.type+':'+c.age:'';if(key!==v.key){if(v.plant){for(let m of v.plant.getChildMeshes())this.shadow.removeShadowCaster(m);v.plant.dispose();v.plant=null}if(c)v.plant=this.makePlant(i%8,sceneZ(Math.floor(i/8)),c);v.key=key}}
 }
 // Ángulo horario del norte en pantalla, en radianes.
 get heading(){return this.camera.alpha+Math.PI/2}
 resetCamera(){this.camera.alpha=-Math.PI/2.5;this.camera.beta=Math.PI/3.15;this.camera.radius=15.7}
};
})();
