const fs=require('fs');
class DCLogic{constructor(p){this.props=p||{}} setState(){}}
for (const f of process.argv.slice(2)){const h=fs.readFileSync(f,'utf8');const j=h.split('data-props=')[1].split('>').slice(1).join('>').split('</script>')[0];const C=eval(j+';Component');const v=new C({}).renderVals();
 const holes=[...h.split('<script type="text/x-dc"')[0].matchAll(/\{\{\s*([a-zA-Z_]+)/g)].map(m=>m[1]);
 const loopVars=new Set([...h.matchAll(/as="([a-z]+)"/g)].map(m=>m[1]));
 const missing=[...new Set(holes)].filter(k=>!(k in v)&&!loopVars.has(k)&&k!=='true'&&k!=='false');
 console.log(f.split('/').pop(),Object.keys(v).length,'missing:',missing.join(',')||'none');}
