(() => {
  const cards = [...document.querySelectorAll('.card')];
  const chips = [...document.querySelectorAll('[data-filter]')];
  const search = document.querySelector('#card-search');
  const count = document.querySelector('#visible-count');
  let activeFilter = 'all';
  const normalize = value => value.toLocaleLowerCase('ru').trim();
  function update() {
    const query = normalize(search?.value || '');
    let visible = 0;
    cards.forEach(card => {
      const material = card.dataset.family || (card.classList.contains('parchment') || card.classList.contains('leather') || card.classList.contains('wood') || card.classList.contains('vellum') ? 'organic' : card.classList.contains('obsidian') || card.classList.contains('slate') ? 'mineral' : card.classList.contains('brass') || card.classList.contains('crimson') ? 'crafted' : 'elemental');
      const show = (activeFilter === 'all' || material === activeFilter) && (!query || normalize(card.textContent).includes(query));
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
    if (event.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) { event.preventDefault(); search?.focus(); }
    if (event.key === 'Escape' && document.activeElement === search) { search.value = ''; search.blur(); update(); }
  });
  update();
})();