// Keep the product disclosure usable with a mouse, touch and a keyboard.
const productsMenu = document.querySelector('.main-nav .nav-dropdown');
const pagePath = (pathname) => pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
const currentPath = pagePath(location.pathname);

document.querySelectorAll('.site-header a, .site-footer a').forEach((link) => {
  if (link.origin === location.origin && pagePath(link.pathname) === currentPath && !link.hash) {
    link.setAttribute('aria-current', 'page');
  }
});

if (productsMenu) {
  const summary = productsMenu.querySelector('summary');
  const groups = productsMenu.querySelectorAll('.nav-product-group');
  const activeLink = productsMenu.querySelector('[aria-current="page"]') ||
    (currentPath === '/watch/' ? productsMenu.querySelector('a[href="/phone/"]') : null);
  productsMenu.classList.toggle('has-current-page', Boolean(activeLink));

  const compact = window.matchMedia?.('(max-width: 700px)');
  const setGroupState = () => {
    for (const group of groups) {
      group.open = !compact?.matches || group.contains(activeLink);
    }
  };
  setGroupState();
  compact?.addEventListener('change', setGroupState);

  document.addEventListener('click', (event) => {
    if (!productsMenu.contains(event.target)) productsMenu.open = false;
  });
  productsMenu.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !productsMenu.contains(event.relatedTarget)) productsMenu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && productsMenu.open) {
      productsMenu.open = false;
      summary.focus();
    }
  });
}
