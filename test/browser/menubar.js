// Navigate the same visible controls as a user. Phone layouts collect the
// menu names in a row at the top of the panel.
export async function openMenu(page, name) {
  const trigger = page.locator("#" + name + "-button");
  if (name !== "file" && !(await trigger.isVisible())) {
    await page.click("#file-button");
    await page.click('#file-menu .menu-pages [data-page="' + name + '"]');
  } else await trigger.click();
  await page.waitForSelector('[data-slot="menubar-content"]');
}
