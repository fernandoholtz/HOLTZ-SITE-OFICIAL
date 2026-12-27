/* Test the real site motion startup policy with platform characteristics supplied by the browser. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../assets/js/site.js'),'utf8');
const end=source.indexOf('/* M2.');
assert(end>0,'Motion initialization must precede the scene');
const policy=source.slice(0,end);
function initialMotion({touch=false,reduce=false,saveData=false,effectiveType='4g'}={}){
 const contacts={
  '#contactEmail':{getAttribute:()=> 'mailto:test@example.invalid'},
  '#contactWhatsapp':{href:'https://wa.me/5500000000000'},
  '#contactLinkedin':{href:'https://example.invalid/'}
 };
 const ctx=vm.createContext({URL, document:{querySelector:id=>contacts[id],documentElement:{}},navigator:{connection:{saveData,effectiveType}},
  matchMedia:q=>({matches:q==='(pointer: coarse)'?touch:q==='(prefers-reduced-motion: reduce)'?reduce:false})});
 vm.runInContext(policy,ctx);
 return vm.runInContext('motion',ctx);
}
const cases=[
 ['Desktop',{},'orbit'],
 ['Android/Instagram touch', {touch:true},'orbit'],
 ['iPhone touch with data saver', {touch:true,saveData:true},'orbit'],
 ['Slow connection', {touch:true,effectiveType:'2g'},'orbit'],
 ['Accessibility reduced motion', {touch:true,reduce:true},'calm'],
 ['Desktop reduced motion', {reduce:true},'calm']
];
for(const [name,options,expected] of cases){assert.equal(initialMotion(options),expected,name+' — initial animation policy');console.log('OK: '+name)}
