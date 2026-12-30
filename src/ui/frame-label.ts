const forms = new Intl.PluralRules("ru");
export function formatFrames(count: number) {
  const n = forms.select(count);
  return count.toLocaleString("ru") + (n === "one" ? " кадр" : n === "few" ? " кадра" : " кадров");
}
