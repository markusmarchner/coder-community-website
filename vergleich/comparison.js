(() => {
  const table = document.querySelector('#comparison-table');
  const selector = document.querySelector('#group-filter');
  const differences = document.querySelector('#differences');
  const count = document.querySelector('#feature-count');
  const groups = Array.from(table.tBodies, body => {
    const heading = body.querySelector('[scope="rowgroup"]');
    const label = heading.querySelector('[data-i18n]');
    const option = new Option(label.textContent, body.id);
    option.dataset.i18n = label.dataset.i18n;
    selector.add(option);
    const rows = Array.from(body.rows, row => {
      const [light, analytics] = row.querySelectorAll('td');
      return { row, differs: light.textContent !== analytics.textContent };
    });
    return { body, heading, rows };
  });

  function applyFilters() {
    let total = 0;
    for (const { body, heading, rows } of groups) {
      const visible = rows.filter(({ row, differs }) => {
        row.hidden = differences.checked && !differs;
        return !row.hidden;
      });
      body.hidden = (selector.value !== '' && selector.value !== body.id) || !visible.length;
      if (body.hidden) continue;
      // The first row in a group can disappear when filtering by differences.
      visible[0].row.prepend(heading);
      heading.rowSpan = visible.length;
      total += visible.length;
    }
    count.textContent = '(' + total + ')';
  }

  selector.addEventListener('change', applyFilters);
  differences.addEventListener('change', applyFilters);
  window.addEventListener('pageshow', applyFilters);
  document.querySelector('.comparison-tools').hidden = false;
  applyFilters();

  const header = document.querySelector('.site-header');
  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(() => {
      const offset = getComputedStyle(header).position === 'sticky' ? header.offsetHeight : 0;
      table.style.setProperty('--header-offset', offset + 'px');
    }).observe(header);
  }
})();
