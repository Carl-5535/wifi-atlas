const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {runInNewContext}=require('node:vm');
const ofdm=runInNewContext(readFileSync(join(__dirname,'..','ofdm.js'),'utf8')+'\nofdmModel',
  {document:{addEventListener(){}}});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);

test('subcarrier spacing is reciprocal to useful symbol time at 20 MHz',()=>{
  for (const [he,time,spacing] of [[0,3.2,312.5],[1,12.8,78.125]]) {
    const m=ofdm({he});
    near(m.useful,time);
    near(m.spacing,spacing);
    near(m.spacing*m.useful,1000);
    for (let j=-2;j<=2;j++) for (let i=-2;i<=2;i++) near(m.spectrum(i,j),i===j?1:0);
  }
});
test('muting preserves the scale and phase of all other carriers',()=>{
  const all=ofdm(),center=ofdm({mask:4}),others=ofdm({mask:27});
  for (let i=0;i<256;i++){
    const t=i/256;
    near(center.wave(t),Math.sin(10*Math.PI*t));
    near(all.wave(t),center.wave(t)+others.wave(t));
    near(ofdm({mask:0}).wave(t),0);
  }
  assert.equal(others.leak,null);
  near(center.leak,0);
});
test('fractional carrier offset shifts the spectrum and leaks power into the right neighbor',()=>{
  for (let offset=0;offset<=50;offset++) {
    const m=ofdm({offset});
    near(m.spectrum(0,offset/100),1);
    if (offset) assert.ok(m.leak>ofdm({offset:offset-1}).leak);
  }
  near(ofdm({offset:25}).leak,100*8/(9*Math.PI**2));
  near(ofdm({offset:50}).leak,400/Math.PI**2);
});
