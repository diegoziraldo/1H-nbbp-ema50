// "Trade the Trend, Enter on the RSI Cross"
// Tendencia: precio por encima de la EMA 50.
// Entrada: el RSI (período 50) cruza hacia arriba su nivel (50 por defecto).

registerStrategy({
 id:'ema50_rsi_cruce',
 name:'EMA 50 + cruce RSI 50',
 desc:'Tendencia alcista con EMA 50; entra cuando el RSI cruza hacia arriba el nivel',

 params:[
  {key:'emaLen',label:'EMA',type:'number',value:50,min:2},
  {key:'rsiLen',label:'RSI PERÍODO',type:'number',value:50,min:2},
  {key:'level',label:'NIVEL RSI',type:'number',value:50,min:1,step:1},
  {key:'atrMult',label:'STOP (x ATR)',type:'number',value:2,min:0.5,step:0.5},
  {key:'rr',label:'RIESGO/BENEFICIO',type:'number',value:2,min:0.5,step:0.5}
 ],

 variants:[{id:'LONG',label:'CRUCE RSI',tag:'A favor de la EMA',color:'#2dd4bf'}],

 compute(d,P){
  const c=d.map(x=>x.close);

  const e=ind.ema(c,P.emaLen);
  const r=ind.rsi(c,P.rsiLen);
  const a=ind.atr(d,14);

  const valid=d.map((_,i)=>i>=Math.max(300,P.rsiLen*3)&&Number.isFinite(e[i])&&Number.isFinite(r[i])&&Number.isFinite(a[i]));

  return {
   valid,
   stop:d.map((x,i)=>x.close-P.atrMult*a[i]),
   // Tendencia alcista (cierre sobre la EMA) + RSI cruzando hacia arriba el nivel
   signals:{LONG:d.map((x,i)=>i>0&&valid[i]&&x.close>e[i]&&r[i-1]<=P.level&&r[i]>P.level)},
   plots:[
    {name:'EMA '+P.emaLen,color:'#f4bd50',pane:'price',data:e},
    {name:'RSI '+P.rsiLen,color:'#a78bfa',pane:'lower',data:r,ref:P.level}
   ]
  };
 },

 exits(type,entry,sl,P){
  if(!Number.isFinite(sl)||entry<=sl)return null;
  return {sl,tp:entry+P.rr*(entry-sl),rr:P.rr,extended:false};
 }
});