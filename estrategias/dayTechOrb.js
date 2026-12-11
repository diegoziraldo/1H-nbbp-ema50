// Day trading en tecnológicas: ruptura del rango inicial (Opening Range Breakout).
// Pensada para velas de 5m, 15m o 30m en acciones de EE.UU. (NVDA, TSLA, AAPL, AMD...).
//
// 1) El rango inicial es el máximo y mínimo de las primeras N velas de la rueda.
// 2) Compra cuando una vela cierra por encima del máximo del rango, con el precio
//    sobre la VWAP del día y sobre la EMA (a favor del flujo intradía).
// 3) Stop: el mínimo del rango (o N x ATR si queda más lejos).
// 4) Objetivo: riesgo/beneficio fijo.
// 5) Si no llegó al stop ni al objetivo, cierra la posición al final de la rueda.
//    Nunca se queda posición de un día para el otro.

registerStrategy({
 id:'day_tech_orb',
 name:'Day trading tech: ruptura del rango inicial',
 desc:'Ruptura del rango de apertura a favor de VWAP y EMA; cierra todo al final de la rueda',

 params:[
  {key:'orBars',label:'VELAS DEL RANGO INICIAL (5m: 6 = 30 min)',type:'number',value:6,min:1},
  {key:'emaLen',label:'EMA FILTRO',type:'number',value:20,min:2},
  {key:'vwapOn',label:'Exigir precio sobre VWAP',type:'checkbox',value:true},
  {key:'oneDay',label:'Una operación por día',type:'checkbox',value:true},
  {key:'noEntry',label:'NO ENTRAR EN LAS ÚLTIMAS N VELAS',type:'number',value:12,min:2},
  {key:'maxStop',label:'STOP MÁXIMO (x ATR)',type:'number',value:2,min:0.5,step:0.5},
  {key:'rr',label:'RIESGO/BENEFICIO',type:'number',value:2,min:0.5,step:0.5}
 ],

 variants:[{id:'LONG',label:'RUPTURA ORB',tag:'Cierra al final del día',color:'#2dd4bf',exitReason:'CIERRE DEL DÍA'}],

 compute(d,P){
  const n=d.length;
  const sec=x=>{x=Number(x);return x>1e11?x/1000:x;};
  const day=d.map(x=>Math.floor(sec(x.timestamp)/86400));   // día UTC: cubre la rueda de EE.UU.
  const c=d.map(x=>x.close),e=ind.ema(c,P.emaLen),a=ind.atr(d,14);

  const k=Array(n),left=Array(n);                           // posición en el día y velas que faltan
  const vwap=Array(n).fill(NaN),orHi=Array(n).fill(NaN),orLo=Array(n).fill(NaN);

  let s=0;
  while(s<n){
   let t=s;
   while(t+1<n&&day[t+1]===day[s])t++;
   let pv=0,vv=0,hi=-Infinity,lo=Infinity;
   for(let i=s;i<=t;i++){
    k[i]=i-s;left[i]=t-i;
    const tp=(d[i].high+d[i].low+d[i].close)/3,vol=d[i].volume||0;
    pv+=tp*vol;vv+=vol;
    if(k[i]>0&&vv>0)vwap[i]=pv/vv;                          // la primera vela queda vacía para cortar la línea entre días
    if(k[i]<P.orBars){hi=Math.max(hi,d[i].high);lo=Math.min(lo,d[i].low);}
    else{orHi[i]=hi;orLo[i]=lo;}
   }
   s=t+1;
  }

  const valid=d.map((_,i)=>i>=300&&Number.isFinite(e[i])&&Number.isFinite(a[i]));
  const fired=new Set();

  const buy=d.map((x,i)=>{
   if(!valid[i]||k[i]<P.orBars||left[i]<P.noEntry)return false;
   if(!(x.close>orHi[i]&&d[i-1].close<=orHi[i]))return false;   // primera vela que cierra sobre el rango
   if(!(x.close>e[i]))return false;
   if(P.vwapOn&&!(x.close>vwap[i]))return false;
   if(P.oneDay&&fired.has(day[i]))return false;
   fired.add(day[i]);
   return true;
  });

  return {
   valid,
   stop:d.map((x,i)=>Number.isFinite(orLo[i])?Math.max(orLo[i],x.close-P.maxStop*a[i]):NaN),
   signals:{LONG:buy},
   // Se avisa en la penúltima vela del día para cerrar en la apertura de la última
   exitSignals:{LONG:d.map((_,i)=>left[i]===1)},
   plots:[
    {name:'VWAP',color:'#a78bfa',pane:'price',data:vwap},
    {name:'EMA '+P.emaLen,color:'#f4bd50',pane:'price',data:e},
    {name:'Rango alto',color:'#2dd4bf',pane:'price',data:orHi},
    {name:'Rango bajo',color:'#f23645',pane:'price',data:orLo}
   ]
  };
 },

 exits(type,entry,sl,P){
  if(!Number.isFinite(sl)||entry<=sl)return null;
  return {sl,tp:entry+P.rr*(entry-sl),rr:P.rr,extended:false};
 }
});