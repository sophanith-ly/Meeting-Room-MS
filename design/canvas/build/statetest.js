// Exercise every handler: render, call each function found in vals (depth 3), re-render with merged state.
const fs=require('fs');
class DCLogic{constructor(p){this.props=p||{}} setState(o){this.state={...this.state,...o}}}
const f=process.argv[2]; const h=fs.readFileSync(f,'utf8');
const j=h.split('data-props=')[1].split('>').slice(1).join('>').split('</script>')[0];
const C=eval(j+';Component'); const c=new C({});
const fns=[]; const walk=(v,d)=>{ if(d>4||!v) return; if(typeof v==='function') fns.push(v); else if(Array.isArray(v)) v.forEach(x=>walk(x,d+1)); else if(typeof v==='object') Object.values(v).forEach(x=>walk(x,d+1)); };
walk(c.renderVals(),0); let n=0;
for (let i=0;i<fns.length;i++){ const base={...c.state}; try{ fns[i](); c.renderVals(); n++; }catch(e){ console.log('ERR',e.message); } c.state=base; }
console.log(f.split('/').pop(),'handlers ok:',n,'of',fns.length);
