/* Přepínač CZ / EN: odkaz na druhou jazykovou verzi doplní o sekci, ve které právě jsi
   (sekce mají v obou verzích stejné id), aby návštěvník zůstal na stejném místě. */
(() => {
  const links = document.querySelectorAll('[data-lang-switch]');
  if (!links.length) return;
  const currentSection = () => {
    if (window.scrollY < 80) return '';
    const limit = window.innerHeight * 0.4;
    let id = '';
    document.querySelectorAll('main section[id], body > section[id]').forEach((el) => {
      if (el.getBoundingClientRect().top <= limit && el.getBoundingClientRect().bottom > 0) id = el.id;
    });
    return id === 'uvod' ? '' : id;
  };
  const update = (link) => {
    const url = new URL(link.getAttribute('href'), location.href);
    const id = currentSection();
    url.hash = id ? `#${id}` : '';
    link.href = url.href;
  };
  links.forEach((link) => {
    if (link.hasAttribute('aria-current')) return;
    ['click', 'auxclick', 'focus', 'pointerenter'].forEach((type) => link.addEventListener(type, () => update(link)));
  });
})();
