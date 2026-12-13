export async function chooseImage(scope,label,id){
  await scope.locator('.picker-slot').filter({hasText:label}).click();
  const option=scope.locator('dialog[open] [data-choice="'+id+'"]');
  await option.scrollIntoViewIfNeeded();
  await option.locator('img').evaluate(async image=>{
    // Let the visible dialog activate native lazy loading before decoding.
    if (!image.complete) {
      await new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>finish(false),15000);
        const finish=ok=>{
          clearTimeout(timer);
          image.removeEventListener('load',onLoad);
          image.removeEventListener('error',onError);
          if (ok) resolve();
          else reject(new Error('Picker image did not load: '+image.getAttribute('src')));
        };
        const onLoad=()=>finish(true),onError=()=>finish(false);
        image.addEventListener('load',onLoad);
        image.addEventListener('error',onError);
      });
    }
    if (!image.naturalWidth) throw Error('Empty picker image: '+image.getAttribute('src'));
    await image.decode();
  });
  await option.click();
}
