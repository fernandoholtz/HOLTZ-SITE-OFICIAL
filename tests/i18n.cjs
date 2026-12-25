const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../assets/js/i18n.js'),'utf8');
function run(query,stored,throws=false){
 const context=vm.createContext({URL,location:{href:'https://example.test/'+query},localStorage:{getItem(){if(throws)throw Error('storage disabled');return stored}}});
 vm.runInContext(source,context);
 return vm.runInContext('({locale:holtzLocale.locale,home:t("Início"),service:t("Site ou landing page"),invalid:t("Informe seu nome ou o nome da empresa."),unknown:t("custom text"),fragment:t("Prazo estimado: ")+t("1–2 semanas"),keys:Object.keys(translations).length})',context);
}
assert.equal(run('',null).home,'Início');
assert.equal(run('?lang=en','es').home,'Home');
assert.equal(run('?lang=es','en').home,'Inicio');
assert.equal(run('?lang=fr','en').home,'Home');
assert.equal(run('',null,true).locale,'pt-BR');
assert.equal(run('?lang=en',null).service,'Website or landing page');
assert.equal(run('?lang=es',null).service,'Sitio web o landing page');
assert.equal(run('?lang=en',null).fragment,'Estimated timeline: 1–2 weeks');
assert.equal(run('?lang=en',null).unknown,'custom text');
assert(run('?lang=en',null).keys>=450);
console.log('OK: locale priority, fallback, fixed labels, dynamic fragments and locale catalog.');
