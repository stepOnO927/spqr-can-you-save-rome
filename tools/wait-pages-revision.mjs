// Wait until the branch alias serves this PR head, not the previous build.
const target=process.env.SPQR_TARGET_URL;
const expected=process.env.SPQR_EXPECTED_SHA;
if(!expected){console.log('No expected PR revision; checking the supplied preview directly.');process.exit(0)}
if(!/^[0-9a-f]{40}$/i.test(expected)||new URL(target).protocol!=='https:'||!new URL(target).hostname.endsWith('.pages.dev'))throw Error('Invalid preview revision check');
for(let attempt=0;attempt<48;attempt++){
 try{
  const response=await fetch(target,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(10000)});
  if(response.ok&&(await response.text()).includes(`<!-- SPQR build revision ${expected} -->`)){
   console.log(`Cloudflare branch alias serves expected revision ${expected.slice(0,10)}.`);
   process.exit(0);
  }
 }catch(error){if(attempt===47)throw error}
 await new Promise(resolve=>setTimeout(resolve,5000));
}
throw Error(`Cloudflare branch alias did not serve expected revision ${expected.slice(0,10)} within four minutes`);
