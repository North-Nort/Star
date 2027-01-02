(() => {
  const cards = [...document.querySelectorAll('.card')];
  const chips = [...document.querySelectorAll('[data-filter]')];
  const search = document.querySelector('#card-search');
  const count = document.querySelector('#visible-count');
  const groups = {
    organic: ['parchment','leather','wood','vellum'],
    mineral: ['obsidian','slate'],
    crafted: ['brass','crimson'],
    elemental: ['sea','night']
  };
  let activeFilter = 'all';
  const normalize = value => value.toLocaleLowerCase('ru').trim();
  function update() {
    const query = normalize(search?.value || '');
    let visible = 0;
    cards.forEach(card => {
      const material = Object.keys(groups).find(group => groups[group].some(name => card.classList.contains(name)));
      const matchesFilter = activeFilter === 'all' || material === activeFilter;
      const matchesSearch = !query || normalize(card.textContent).includes(query);
      const show = matchesFilter && matchesSearch;
      card.hidden = !show;
      if (show) visible++;
    });
    if (count) count.textContent = String(visible);
  }
  chips.forEach(chip => chip.addEventListener('click', () => {
    activeFilter = chip.dataset.filter;
    chips.forEach(item => {
      const selected = item === chip;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    update();
  }));
  search?.addEventListener('input', update);
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      search?.focus();
    }
    if (event.key === 'Escape' && document.activeElement === search) {
      search.value = '';
      search.blur();
      update();
    }
  });
  update();
})();