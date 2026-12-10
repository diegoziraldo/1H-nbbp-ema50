// Cruce dorado (golden cross): la media rápida cruza hacia arriba la media lenta.
// Podés elegir el tipo de media (SMA o EMA) desde la barra.
// Clásico: SMA 50 / SMA 200 en velas diarias.

registerStrategy({
 id:'cruce_dorado',
 name:'Cruce dorado (SMA / EMA)',
 desc:'La media rápida cruza hacia arriba la lenta; elegís SMA o EMA',

 params:[
  {key:'ma',label:'TIPO DE MEDIA',type:'select',value:'sma',options:[{value:'sma',label:'SMA (simple)'},{value:'ema',label:'EMA (exponencial)'}]},
  {key:'fast',label:'MEDIA RÁPIDA',type:'number',value:50,min:2},
  {key:'slow',label:'MEDIA LENTA',type:'number',value:200,min:3},
  {key:'atrMult',label:'STOP (x ATR)',type:'number',value:3,min:0.5,step:0.5},
  {key:'rr',label:'RIESGO/BENEFICIO',type:'number',value:3,min:0.5,step:0.5}
 ],

 variants:[{id:'LONG',label:'CRUCE DORADO',tag:'Rápida sobre lenta',color:'#f4bd50'}],

 compute(d,P){
  const c=d.map(x=>x.close);
  const f=ind[P.ma](c,P.fast),s=ind[P.ma](c,P.slow),a=ind.atr(d,14);
  const tag=P.ma.toUpperCase();

  const valid=d.map((_,i)=>i>=Math.max(300,Math.round(P.slow*1.5))&&Number.isFinite(s[i])&&Number.isFinite(f[i])&&Number.isFinite(a[i]));

  return {
   valid,
   stop:d.map((x,i)=>x.close-P.atrMult*a[i]),
   signals:{LONG:d.map((_,i)=>i>0&&valid[i]&&f[i-1]<=s[i-1]&&f[i]>s[i])},
   plots:[
    {name:tag+' '+P.fast,color:'#4da3ff',pane:'price',data:f},
    {name:tag+' '+P.slow,color:'#f4bd50',pane:'price',data:s}
   ]
  };
 },

 exits(type,entry,sl,P){
  if(!Number.isFinite(sl)||entry<=sl)return null;
  return {sl,tp:entry+P.rr*(entry-sl),rr:P.rr,extended:false};
 }
});