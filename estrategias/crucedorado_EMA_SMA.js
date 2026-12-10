// Cruce dorado con riesgo/beneficio fijo (2 a 1 por defecto).
// Entrada: la media rápida cruza hacia arriba la lenta.
// Objetivo: entrada + RR x riesgo, y nunca menos de un % mínimo sobre la entrada (12 %).
// Stop: debajo de la media lenta (si el precio cae ahí, la tendencia se invalidó).
// Opcional: salir también en el cruce de la muerte (casilla en la barra).

registerStrategy({
 id:'cruce_dorado',
 name:'Cruce dorado (RR 2:1)',
 desc:'Entra en el cruce dorado; stop bajo la media lenta; objetivo por riesgo/beneficio',

 params:[
  {key:'ma',label:'TIPO DE MEDIA',type:'select',value:'sma',options:[{value:'sma',label:'SMA (simple)'},{value:'ema',label:'EMA (exponencial)'}]},
  {key:'fast',label:'MEDIA RÁPIDA',type:'number',value:50,min:2},
  {key:'slow',label:'MEDIA LENTA',type:'number',value:200,min:3},
  {key:'buffer',label:'STOP: ATR BAJO LA LENTA',type:'number',value:1,min:0,step:0.5},
  {key:'rr',label:'RIESGO/BENEFICIO',type:'number',value:2,min:0.5,step:0.5},
  {key:'tpPct',label:'OBJETIVO MÍNIMO % (0 = sin mínimo)',type:'number',value:12,min:0,step:0.5},
  {key:'deathExit',label:'Salir también en cruce de la muerte',type:'checkbox',value:false}
 ],

 variants:[{id:'LONG',label:'CRUCE DORADO',tag:'RR 2:1',color:'#f4bd50',exitReason:'CRUCE DE LA MUERTE'}],

 compute(d,P){
  const c=d.map(x=>x.close);
  const f=ind[P.ma](c,P.fast),s=ind[P.ma](c,P.slow),a=ind.atr(d,14);
  const tag=P.ma.toUpperCase();

  const ok=i=>Number.isFinite(f[i])&&Number.isFinite(s[i])&&Number.isFinite(a[i]);
  const valid=d.map((_,i)=>i>=Math.max(300,Math.round(P.slow*1.5))&&ok(i));

  return {
   valid,
   // Stop: por debajo de la media lenta
   stop:d.map((_,i)=>s[i]-P.buffer*a[i]),
   signals:{LONG:d.map((_,i)=>i>0&&valid[i]&&f[i-1]<=s[i-1]&&f[i]>s[i])},
   // Cruce de la muerte: la rápida cruza hacia abajo la lenta
   exitSignals:{LONG:d.map((_,i)=>P.deathExit&&i>0&&ok(i)&&ok(i-1)&&f[i-1]>=s[i-1]&&f[i]<s[i])},
   plots:[
    {name:tag+' '+P.fast,color:'#4da3ff',pane:'price',data:f},
    {name:tag+' '+P.slow,color:'#f4bd50',pane:'price',data:s}
   ]
  };
 },

 // Objetivo por riesgo/beneficio; si queda a menos del % mínimo, se estira hasta ese mínimo
 exits(type,entry,sl,P){
  if(!Number.isFinite(sl)||entry<=sl)return null;
  let tp=entry+P.rr*(entry-sl),extended=false;
  const min=entry*(1+P.tpPct/100);
  if(tp<min){tp=min;extended=true;}
  return {sl,tp,rr:(tp-entry)/(entry-sl),extended};
 }
});