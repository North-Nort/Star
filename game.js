(() => {
  const cards = [...document.querySelectorAll('.card')];
  const chips = [...document.querySelectorAll('[data-filter]')];
  const search = document.querySelector('#search');
  const count = document.querySelector('#count');
  let active = 'all';
  const norm = value => value.toLocaleLowerCase('ru').trim();
  function update() {
    const query = norm(search?.value || '');
    let visible = 0;
    cards.forEach(card => {
      const matches = (active === 'all' || card.dataset.material === active) &&
        (!query || norm(card.textContent).includes(query));
      card.hidden = !matches;
      if (matches) visible++;
    });
    if (count) count.textContent = String(visible);
  }
  chips.forEach(chip => chip.addEventListener('click', () => {
    active = chip.dataset.filter;
    chips.forEach(item => {
      const selected = item === chip;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    update();
  }));
  search?.addEventListener('input', update);
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) {
      event.preventDefault(); search?.focus();
    }
    if (event.key === 'Escape' && document.activeElement === search) {
      search.value = ''; search.blur(); update();
    }
  });
  update();
})();