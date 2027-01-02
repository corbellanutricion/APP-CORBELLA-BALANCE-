// Base de datos ficticia en memoria: imita lo que la app usa de supabase-js. Ningún dato es real.
(function(){
const COACH='29e3fed0-eb0d-4912-b6b2-9a9b6879d399';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const at=(n,h)=>day(n)+'T'+(h||'14:20')+':00+00:00';
let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
let uid=0;const id=p=>(p||'x')+(++uid);
const T={};['athlete_profiles','body_metrics','checkin_answers','checkins','clinical_records','day_plan','exercises','fitness_test_norms','fitness_test_results','fitness_tests','foods','habit_assignments','habit_logs','habits','menu_items','menus','messages','muscle_groups','nutrition_logs','nutrition_plans','patient_badges','patient_billing','patient_billing_events','patient_menu_exclusions','patient_payments','patients','plan_meal_equivalences','plan_meal_options','plan_meals','profiles','program_days','program_exercises','program_weeks','programs','progress_photos','push_subscriptions','readiness_checks','set_logs','sport_events','velocity_zones','volume_targets','workout_logs','error_logs','app_errors'].forEach(t=>T[t]=[]);
T.profiles.push({id:COACH,full_name:'Azael Corbella',email:'coach@ejemplo.com',role:'coach'});
const groups=['Cuádriceps','Isquiotibiales','Glúteo','Pecho','Espalda','Deltoides','Bíceps','Tríceps','Core'];
groups.forEach((g,i)=>T.muscle_groups.push({id:'g'+i,name:g,sort:i}));
[['Sentadilla','Cuádriceps'],['Peso muerto rumano','Isquiotibiales'],['Hip thrust','Glúteo'],['Press de banca','Pecho'],['Remo con barra','Espalda'],['Press militar','Deltoides'],['Curl con barra','Bíceps'],['Extensión de tríceps','Tríceps'],['Plancha','Core']].forEach((e,i)=>T.exercises.push({id:'e'+i,name:e[0],muscle_group:e[1],video_url:'',pillar:'hipertrofia',equipment:'',notes:'',level:null,velocity_category:null}));
[['Pechuga de pollo','proteina',165,31,0,3.6],['Huevo','proteina',143,12.6,.7,9.5],['Arroz cocido','carbohidrato',130,2.7,28,.3],['Tortilla de maíz','carbohidrato',218,5.7,44.6,2.9],['Aguacate','grasa',160,2,8.5,14.7],['Nopales','verdura',16,1.3,3.3,.1],['Papaya','fruta',43,.5,10.8,.3]].forEach((f,i)=>T.foods.push({id:'f'+i,name:f[0],category:f[1],kcal:f[2],protein:f[3],carbs:f[4],fat:f[5],base_unit:'g',portion_g:60,household_measure:null,household_measure_g:null}));
[['Huevos con nopales','Desayuno',['f1','f5','f3']],['Pollo con arroz','Comida',['f0','f2','f4']],['Tacos de pollo','Cena',['f0','f3','f4']],['Papaya con huevo','Desayuno',['f6','f1']]].forEach((m,i)=>{T.menus.push({id:'m'+i,name:m[0],slot:m[1],kcal:480,protein:35,carbs:45,fat:14,image_url:null,dish_type:null,created_at:at(-90)});m[2].forEach((f,j)=>T.menu_items.push({id:id('mi'),menu_id:'m'+i,food_id:f,qty:120,sort:j}))});
[['Tomar 2.5 L de agua','💧','numeric',2.5,'L'],['Dormir 7 horas','😴','numeric',7,'h'],['Caminar 8,000 pasos','🚶','numeric',8000,'pasos'],['Comer verduras','🥦','boolean',1,'']].forEach((h,i)=>T.habits.push({id:'h'+i,name:h[0],icon:h[1],type:h[2],target:h[3],unit:h[4]}));
const P=[
 ['Mariana López','Femenino','Recomposición corporal','active','ambos',5,8,-3],
 ['Diego Ramírez','Masculino','Hipertrofia','active','ambos',8,8,12],
 ['Sofía Torres','Femenino','Pérdida de grasa','active','ambos',2,12,20],
 ['Luis Herrera','Masculino','Fuerza','active','entreno',4,6,40],
 ['Ana Beltrán','Femenino','Salud general','active','nutricion',0,0,-6],
 ['Jorge Medina','Masculino','Preparación para combate','active','ambos',6,12,5],
 ['Paola Núñez','Femenino','Hipertrofia','paused','ambos',0,0,60],
 ['Raúl Castillo','Masculino','Pérdida de grasa','archived','ambos',0,0,null]];
P.forEach((p,i)=>{
 const pid='p'+(i+1), [name,sex,goal,status,services,wk,tot,due]=p;
 T.profiles.push({id:pid,full_name:name,email:name.split(' ')[0].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')+'@ejemplo.com',role:'patient'});
 T.patients.push({id:pid,coach_id:COACH,sex,birth_date:(1988+i)+'-04-12',height_cm:sex==='Masculino'?176:163,weight_kg:sex==='Masculino'?82:64,goal,activity_level:'Moderada',status,start_date:day(-200+i*18),notes:i===0?'Molestia en rodilla derecha: evitar impacto.':'',coach_notes:i===0?'Prefiere entrenar por la mañana.':'',services,modality:i%2?'online':'presencial',account_mode:'managed',approval_status:'approved',clinical_record_requested_at:null,clinical_record_submitted_at:null,food_photo_ai_enabled:true,excluded_exercise_ids:[]});
 if(due!=null)T.patient_billing.push({patient_id:pid,frequency:i%3?'mensual':'trimestral',amount:i%3?1200:3300,last_payment_date:day(due-30),next_due_date:day(due),manual_freeze:false});
 T.patient_billing_events.push({id:id('be'),patient_id:pid,event_type:'payment',detail:'$1200 Transferencia',created_at:at(-28)});
 for(let w=0;w<10;w++)T.body_metrics.push({id:id('bm'),patient_id:pid,coach_id:COACH,type:'weight',date:day(-63+w*7),value:+((sex==='Masculino'?84:66)-w*.25+rnd()*.4).toFixed(1),unit:'kg'});
 T.body_metrics.push({id:id('bm'),patient_id:pid,type:'tape',date:day(-60),waist:80,hip:100,arm:30,thigh:56},{id:id('bm'),patient_id:pid,type:'tape',date:day(-4),waist:77,hip:99,arm:30.5,thigh:56});
 if(status!=='active')return;
 T.habits.slice(0,3).forEach(h=>{const a=id('ha');T.habit_assignments.push({id:a,patient_id:pid,habit_id:h.id,active:true});for(let d=0;d<14;d++)if(rnd()>.35)T.habit_logs.push({habit_assignment_id:a,patient_id:pid,date:day(-d),value:h.target,done:true})});
 if(services!=='entreno'){
  const np='np'+i;T.nutrition_plans.push({id:np,patient_id:pid,coach_id:COACH,name:'Plan '+(1900+i*100)+' kcal',status:'active',start_date:day(-28),end_date:i===2?day(-2):day(30),kcal:1900+i*100,protein:130,carbs:210,fat:60,water_ml:2500,steps:8000,notes:'',calc:null,created_at:at(-28)});
  ['Desayuno','Comida','Cena'].forEach((m,j)=>{const mid=id('pm');T.plan_meals.push({id:mid,nutrition_plan_id:np,patient_id:pid,name:m,time:['08:00','14:30','20:30'][j],sort:j});T.plan_meal_options.push({id:id('po'),plan_meal_id:mid,menu_id:'m'+j,scale:1,custom_items:null});
   for(let d=0;d<28;d++)if(rnd()<[.9,.8,.45,0,.65,.75][i])T.nutrition_logs.push({id:id('nl'),patient_id:pid,coach_id:COACH,date:day(-d),meal_name:m,plan_meal_id:mid,menu_id:'m'+j,kcal:550,protein:38,carbs:55,fat:18,logged_at:at(-d),logged_via:'plan'})});
 }
 if(services!=='nutricion'){
  const g='pr'+i;T.programs.push({id:g,patient_id:pid,coach_id:COACH,name:['Bloque de fuerza','Hipertrofia 3','Primer bloque','Fuerza base','','Campamento'][i],status:'active',goal:'hipertrofia',split:'Torso / Pierna',days_per_week:3,weeks_total:tot,start_date:day(-(wk-1)*7-(i===1?9:2)),created_at:at(-wk*7),model:null});
  for(let w=1;w<=tot;w++){const wid=g+'w'+w;T.program_weeks.push({id:wid,program_id:g,week_number:w,block:'A',phase:w%4===0?'descarga':'acumulacion',is_deload:w%4===0,macro_fase:null,target_sets:null});
   for(let d=0;d<3;d++){const did=wid+'d'+d;T.program_days.push({id:did,program_week_id:wid,program_id:g,day_index:d,name:['Pierna','Torso','Completo'][d],est_duration_min:60,warmup:'',cardio:'',exercise_budget:null,day_of_week:d*2,session_type:'hipertrofia',scheduled_time:null,sport_subtype:null});
    const ex=[[0,1,2],[3,4,5],[0,3,8]][d];ex.forEach((x,k)=>T.program_exercises.push({id:did+'x'+k,program_day_id:did,exercise_id:'e'+x,sets:3,reps:'8-10',rir:'2',target_rpe:null,load:null,rest_sec:90,weight_ref:null,notes:'',sort:k,section:'principal',pillar:'hipertrofia',role:null}));
    if(w<=wk&&!(w===wk&&d>1&&i!==2)){const lid=id('wl');const hard=i===5?w:0;T.workout_logs.push({id:lid,program_day_id:did,program_id:g,patient_id:pid,coach_id:COACH,week_number:w,date:day(-(wk-w)*7-2+Math.min(d,2)),session_rpe:i===5?Math.min(10,5+w*.7):7,duration_min:i===5&&w===wk?160:60,notes:''});ex.forEach(x=>{for(let n=1;n<=3;n++)T.set_logs.push({id:id('sl'),workout_log_id:lid,patient_id:pid,exercise_id:'e'+x,set_number:n,weight_kg:40+x*3+w*(i===5?.2:2),reps:10-(n>2?1:0),rir:2,velocity_ms:null})})}
   }}
 }
 for(let w=1;w<=3;w++){const cid='c'+i+'_'+w;const pend=w===3&&(i===0||i===1||i===4);T.checkins.push({id:cid,patient_id:pid,coach_id:COACH,program_id:services!=='nutricion'?'pr'+i:null,week_number:w,week_date:day(-(3-w)*7-1),status:pend?'submitted':'reviewed',weight:70-w*.3,patient_difficult:w===3?'Cenar a tiempo':'',patient_comment:w===3?'Me sentí con buena energía, pero dos días cené fuera de casa.':'',coach_feedback:pend?'':'Muy bien, seguimos igual.',submitted_at:at(-(3-w)*7-1),reviewed_at:pend?null:at(-(3-w)*7),created_at:at(-(3-w)*7-1)});['energia','adhNutri','adhEntreno','sueno','fatiga'].forEach(k=>T.checkin_answers.push({id:id('ca'),checkin_id:cid,patient_id:pid,question_key:k,value:2+Math.floor(rnd()*4)}))}
});
[['p1',1,'Hola, ¿puedo cambiar la cena del jueves?',0,'15:10',false],['p1',0,'Claro, usa la opción de tacos de pollo.',-3,'18:00',true],['p2',1,'Terminé el bloque, ¿qué sigue?',0,'01:30',false],['p2',1,'Me sentí muy fuerte en press de banca.',0,'01:32',false],['p4',0,'Recuerda grabar tu peso muerto.',-1,'17:00',true],['p5',1,'Gracias, quedó claro.',-2,'20:12',true]].forEach(m=>T.messages.push({id:id('ms'),patient_id:m[0],coach_id:COACH,sender_id:m[1]?m[0]:COACH,body:m[2],read:m[5],created_at:at(m[3],m[4])}));
T.messages.sort((a,b)=>a.created_at<b.created_at?-1:1);
T.profiles.push({id:'n1',full_name:'Elena Vidal',email:'elena@ejemplo.com',role:'patient'});
T.patients.push({id:'n1',coach_id:COACH,sex:'Femenino',birth_date:'1995-02-03',height_cm:165,weight_kg:70,goal:'Pérdida de grasa',activity_level:'Ligera',status:'paused',start_date:day(-1),services:'ambos',account_mode:'coached',approval_status:'pending'});
window.__T=T;window.__writes=[];
// La revisión "¿Quién de ellos es hombre?" sale ya hecha; con sessionStorage.porRevisar sale pendiente (pruebas/sexo.js).
try{if(!sessionStorage.porRevisar&&localStorage.cb_sexo_planes==null)localStorage.cb_sexo_planes='[]'}catch(e){}
const REL={patients:{profiles:['id','id',0]},checkins:{patients:['patient_id','id',0],checkin_answers:['id','checkin_id',1]},habit_assignments:{habits:['habit_id','id',0]},plan_meals:{plan_meal_options:['id','plan_meal_id',1]},menus:{menu_items:['id','menu_id',1]},menu_items:{foods:['food_id','id',0]},program_exercises:{exercises:['exercise_id','id',0]},workout_logs:{program_days:['program_day_id','id',0],set_logs:['id','workout_log_id',1]},program_days:{program_exercises:['id','program_day_id',1],program_weeks:['program_week_id','id',0]},set_logs:{exercises:['exercise_id','id',0],workout_logs:['workout_log_id','id',0]}};
function parse(sel){const out=[];let d=0,c='';for(const ch of sel){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){out.push(c.trim());c=''}else c+=ch}if(c.trim())out.push(c.trim());return out}
function shape(t,row,sel){const o={};let star=false;parse(sel||'*').forEach(c=>{const m=c.match(/^(?:(\w+):)?(\w+)(?:!\w+)*\(([\s\S]*)\)$/);if(m){const r=(REL[t]||{})[m[2]];if(!r)throw 'relación desconocida '+t+'→'+m[2];const f=(T[m[2]]||[]).filter(x=>x[r[1]]===row[r[0]]).map(x=>shape(m[2],x,m[3]));o[m[1]||m[2]]=r[2]?f:(f[0]||null)}else if(c==='*'){Object.assign(o,row)}else{if(t==='patients'&&c==='name')throw 'column patients.name does not exist';o[c]=row[c]===undefined?null:row[c]}});return o}
function Q(t){this.t=t;this.f=[];this.op='select';this.sel='*'}
const cmp=(a,b)=>a==null?-1:b==null?1:a<b?-1:a>b?1:0;
Q.prototype={
 select(c,o){if(this.op==='select')this.sel=c||'*';else this.ret=c||'*';if(o){this.count=o.count;this.head=o.head}return this},
 insert(r){this.op='insert';this.v=r;return this},update(r){this.op='update';this.v=r;return this},upsert(r,o){this.op='upsert';this.v=r;this.oc=(o&&o.onConflict)||'id';return this},delete(){this.op='delete';return this},
 eq(k,v){this.f.push(r=>r[k]===v||(r[k]==null&&v===null));return this},neq(k,v){this.f.push(r=>r[k]!==v);return this},gte(k,v){this.f.push(r=>r[k]>=v);return this},lte(k,v){this.f.push(r=>r[k]<=v);return this},gt(k,v){this.f.push(r=>r[k]>v);return this},lt(k,v){this.f.push(r=>r[k]<v);return this},
 in(k,v){this.f.push(r=>v.includes(r[k]));return this},not(k,o,v){this.f.push(r=>r[k]!=null);return this},is(k,v){this.f.push(r=>(r[k]==null?null:r[k])===v);return this},or(){return this},ilike(){return this},contains(){return this},
 order(k,o){(this.o=this.o||[]).push([k,!o||o.ascending!==false]);return this},limit(n){this.l=n;return this},range(a,b){this.r=[a,b];return this},single(){this.one=1;return this},maybeSingle(){this.one=2;return this},abortSignal(){return this},
 run(){const tb=T[this.t]=T[this.t]||[];const hit=()=>tb.filter(r=>this.f.every(f=>f(r)));let rows;try{
  if(this.op!=='select')window.__writes.push([this.op,this.t,this.v]);
  if(this.op==='select')rows=hit();
  else if(this.op==='insert'){rows=[].concat(this.v).map(v=>({id:id(this.t+'_'),created_at:new Date().toISOString(),...v}));tb.push(...rows)}
  else if(this.op==='update'){rows=hit();rows.forEach(r=>Object.assign(r,this.v))}
  else if(this.op==='upsert'){const ks=this.oc.split(',');rows=[].concat(this.v).map(v=>{let e=tb.find(r=>ks.every(k=>r[k.trim()]===v[k.trim()]));if(e)Object.assign(e,v);else tb.push(e={id:id('u'),...v});return e})}
  else{rows=hit();T[this.t]=tb.filter(r=>!rows.includes(r))}
  if(this.o)rows=rows.slice().sort((a,b)=>{for(const[k,u]of this.o){const c=cmp(a[k],b[k]);if(c)return u?c:-c}return 0});
  const n=rows.length;if(this.r)rows=rows.slice(this.r[0],this.r[1]+1);if(this.op==='select')rows=rows.slice(0,Math.min(this.l||1000,1000));
  if(this.head)return{data:null,count:n,error:null};
  let data=rows.map(r=>shape(this.t,r,this.op==='select'?this.sel:this.ret));if(this.one)data=data[0]||null;return{data,count:n,error:null}}
  catch(e){console.warn('[simulada]',this.t,String(e));return{data:null,count:null,error:{message:String(e)}}}},
 then(a,b){return new Promise(r=>setTimeout(()=>r(this.run()),15)).then(a,b)}};
const ch={on(){return ch},subscribe(){return ch}};
const AS=new URLSearchParams(location.search).get('as');
{const g='pr1';T.programs.find(x=>x.id===g).goal='rendimiento';T.program_days.filter(x=>x.program_id===g&&x.day_index===2).forEach(x=>{x.name='Sparring del sábado';x.session_type='deporte';x.sport_subtype='sparring';x.est_duration_min=null;T.program_exercises=T.program_exercises.filter(e=>e.program_day_id!==x.id);T.set_logs=T.set_logs.filter(l=>!T.workout_logs.some(w=>w.id===l.workout_log_id&&w.program_day_id===x.id))})}
T.program_weeks.filter(w=>w.program_id==='pr2').forEach(w=>{w.phase=null});
const session={user:{id:AS||COACH,email:'x@ejemplo.com'},access_token:'x'};
// ?login=1 empieza sin sesión; se entra con diego@ejemplo.com / prueba123 (paciente p2, inventado).
let activa=new URLSearchParams(location.search).get('login')?null:session;const oyentes=[];
const entrar=async({email,password})=>{const u=T.profiles.find(x=>x.email===email);if(!u||password!=='prueba123')return{data:{session:null},error:{message:'Invalid login credentials',status:400}};
 activa={user:{id:u.id,email},access_token:'x'};oyentes.forEach(f=>f('SIGNED_IN',activa));return{data:{session:activa},error:null}};
window.supabase={createClient:()=>({from:t=>new Q(t),rpc:async(n)=>({data:n==='cb_broadcast_announcement'?6:null,error:null}),channel:()=>ch,removeChannel(){},
 auth:{signInWithPassword:entrar,
  // Código al correo: el de prueba siempre es 123456, y solo sirve a un correo con cuenta.
  signInWithOtp:async p=>{(window.__otp=window.__otp||[]).push(p);return p.options.shouldCreateUser||T.profiles.some(x=>x.email===p.email)?{data:{},error:null}:{data:{},error:{message:'Signups not allowed for otp',status:422}}},
  verifyOtp:async({email,token})=>token==='123456'?entrar({email,password:'prueba123'}):{data:{session:null},error:{message:'Token has expired or is invalid',status:403}},getSession:async()=>({data:{session:activa},error:null}),getUser:async()=>({data:{user:activa&&activa.user}}),onAuthStateChange(cb){oyentes.push(cb);if(activa)setTimeout(()=>cb('SIGNED_IN',activa),5);return{data:{subscription:{unsubscribe(){}}}}},signOut:async()=>({error:null}),refreshSession:async()=>({data:{session}})},
 storage:{from:()=>({upload:async()=>({error:null}),createSignedUrl:async()=>({data:null,error:{message:'x'}}),createSignedUrls:async()=>({data:[],error:null}),list:async()=>({data:[],error:null}),getPublicUrl:()=>({data:{publicUrl:''}}),remove:async()=>({error:null})})},functions:{invoke:async()=>({data:null,error:{message:'Sin conexión en la muestra'}})}})};
})();
