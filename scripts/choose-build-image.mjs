export async function chooseImage(scope,label,id){
  await scope.locator('.picker-slot').filter({hasText:label}).click();
  const option=scope.locator('dialog[open] [data-choice="'+id+'"]');
  await option.scrollIntoViewIfNeeded();
  await option.locator('img').evaluate(image=>image.decode());
  await option.click();
}
