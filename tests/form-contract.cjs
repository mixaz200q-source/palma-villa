const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync('index.html','utf8');
const js = fs.readFileSync('static/js/main.js','utf8');
const start = js.indexOf('(function leadForm()');
assert.notEqual(start,-1);
const end = js.indexOf('}());',start);
assert.notEqual(end,-1);
const formCode = js.slice(start,end+5);
for(const [status, ok, success] of [[200,true,true],[400,false,false],[503,true,false]]){
  test('form contract '+status,async()=>{
    const controls = new Map();
    function $(selector){
      if(!controls.has(selector)){
        if(selector.startsWith('#')) assert.ok(html.includes('id="'+selector.slice(1)+'"'));
        else assert.ok(html.includes(selector.slice(1,-1)));
        controls.set(selector,{addEventListener(event,fn){this[event]=fn;},reset(){this.didReset=true;}});
      }
      return controls.get(selector);
    }
    let request;
    vm.runInNewContext(formCode,{$,$$:()=>[],track(){},fetch:async(url,options)=>{
      request={url,...options};
      return {status,json:async()=>({ok,error:'отказ'})};
    }});
    $('#leadName').value=' Тест ';
    $('#leadContact').value=' контакт ';
    $('#leadForm').submit({preventDefault(){}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(request.url,'/api/lead');
    assert.equal(request.method,'POST');
    assert.equal(request.headers['Content-Type'],'application/json');
    assert.deepEqual(JSON.parse(request.body),{name:'Тест',contact:'контакт',contact_type:'phone'});
    assert.equal(Boolean($('#leadForm').didReset),success);
    assert.equal($('#leadSubmit').disabled,false);
  });
}
