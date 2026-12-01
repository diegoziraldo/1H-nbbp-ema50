// Doble CCI (según la descripción de Pantanetti)
// CCI lento = tendencia. CCI rápido = gatillo de entrada.
// Compra: CCI lento sobre su nivel de tendencia (0 por defecto) y el CCI rápido
// retrocede por debajo del nivel gatillo (-100) y vuelve a cruzar hacia arriba.
// El motor solo opera largos, así que no se usa la parte de venta.

function cci(d,n){
 const tp=d.map(x=>(x.high+x.low+x.close)/3);
 const ma=ind.sma(tp,n);
 return tp.map((v,i)=>{
  if(!Number.isFinite(ma[i]))return NaN;
  let dev=0;
  for(let k=i-n+1;k<=i;k++)dev+=Math.abs(tp[k]-ma[i]);
  dev/=n;
  return dev===0?0:(v-ma[i])/(0.015*dev);
 });
}

registerStrategy({
 id:'doble_cci',
 name:'Doble CCI (Pantanetti)',
 desc:'CCI lento marca la tendencia; el CCI rápido cruza hacia arriba su nivel gatillo',

 params:[
  {key:'slowLen',label:'CCI LENTO',type:'number',value:50,min:5},
  {key:'fastLen',label:'CCI RÁPIDO',type:'number',value:14,min:2},
  {key:'trend',label:'TENDENCIA: CCI LENTO >',type:'number',value:0,min:-200,step:10},
  {key:'trigger',label:'GATILLO: RÁPIDO CRUZA',type:'number',value:-100,min:-300,step:10},
  {key:'reach',label:'LENTO TOCÓ +100 EN N VELAS (0 = no exigir)',type:'number',value:0,min:0},
  {key:'atrMult',label:'STOP (x ATR)',type:'number',value:2,min:0.5,step:0.5},
  {key:'rr',label:'RIESGO/BENEFICIO',type:'number',value:2,min:0.5,step:0.5}
 ],

 variants:[{id:'LONG',label:'DOBLE CCI',tag:'A favor del CCI lento',color:'#2dd4bf'}],

 compute(d,P){
  const slow=cci(d,P.slowLen),fast=cci(d,P.fastLen),a=ind.atr(d,14);
  const hi=P.reach>0?ind.highest(slow.map(v=>Number.isFinite(v)?v:-Infinity),P.reach):null;

  const valid=d.map((_,i)=>i>=Math.max(300,P.slowLen*3)&&Number.isFinite(slow[i])&&Number.isFinite(fast[i])&&Number.isFinite(a[i]));

  return {
   valid,
   stop:d.map((x,i)=>x.close-P.atrMult*a[i]),
   signals:{LONG:d.map((_,i)=>
    i>0&&valid[i]
    &&slow[i]>P.trend
    &&(!hi||hi[i]>=100)
    &&fast[i-1]<=P.trigger&&fast[i]>P.trigger
   )},
   plots:[
    {name:'CCI '+P.slowLen,color:'#f4bd50',pane:'lower',data:slow,ref:0},
    {name:'CCI '+P.fastLen,color:'#4da3ff',pane:'lower',data:fast},
    {name:'Gatillo',color:'#64748b',pane:'lower',data:d.map(()=>P.trigger)}
   ]
  };
 },

 exits(type,entry,sl,P){
  if(!Number.isFinite(sl)||entry<=sl)return null;
  return {sl,tp:entry+P.rr*(entry-sl),rr:P.rr,extended:false};
 }
});