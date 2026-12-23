// Tab control with a sliding hairline indicator, gentle panel entrance,
// and scroll-aware bottom fade for .post-list-scroll containers.

(function () {
  const tablists = document.querySelectorAll('[role="tablist"]');
  const scrollBoxes = document.querySelectorAll('.post-list-scroll');

  const updateScrollFade = (box) => {
    if (!box) return;
    const canScroll = box.scrollHeight - box.clientHeight > 4;
    const atBottom = box.scrollTop + box.clientHeight >= box.scrollHeight - 4;
    box.classList.toggle('has-fade', canScroll && !atBottom);
  };

  scrollBoxes.forEach((box) => {
    box.addEventListener('scroll', () => updateScrollFade(box), {
      passive: true,
    });
    updateScrollFade(box);
  });

  window.addEventListener(
    'resize',
    () => scrollBoxes.forEach(updateScrollFade),
    { passive: true }
  );

  if (!tablists.length) return;

  const moveIndicator = (list, tab) => {
    const indicator = list.querySelector('.section__tab-indicator');
    if (!indicator || !tab) return;
    const listBox = list.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    indicator.style.transform = `translateX(${tabBox.left - listBox.left}px)`;
    indicator.style.width = `${tabBox.width}px`;
    indicator.classList.add('is-ready');
  };

  const activateTab = (list, targetTab, animate = true) => {
    const tabs = list.querySelectorAll('[role="tab"]');
    tabs.forEach((t) => {
      const active = t === targetTab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
      t.tabIndex = active ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) {
        panel.hidden = !active;
        if (active) {
          const box = panel.closest('.post-list-scroll');
          if (box) {
            box.scrollTop = 0;
            updateScrollFade(box);
          }
          if (animate) {
            panel.classList.remove('is-entering');
            void panel.offsetWidth;
            panel.classList.add('is-entering');
          }
        }
      }
    });
    moveIndicator(list, targetTab);
  };

  tablists.forEach((list) => {
    const tabs = list.querySelectorAll('[role="tab"]');
    if (!tabs.length) return;

    tabs.forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        activateTab(list, tab, true);
      });
      tab.addEventListener('keydown', (e) => {
        const i = [...tabs].indexOf(tab);
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const next = tabs[(i + 1) % tabs.length];
          next.focus();
          activateTab(list, next, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = tabs[(i - 1 + tabs.length) % tabs.length];
          prev.focus();
          activateTab(list, prev, true);
        }
      });
    });

    const initial = list.querySelector('[role="tab"].is-active') || tabs[0];
    moveIndicator(list, initial);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        const current = list.querySelector('[role="tab"].is-active') || tabs[0];
        moveIndicator(list, current);
        scrollBoxes.forEach(updateScrollFade);
      });
    }
    window.addEventListener(
      'resize',
      () => {
        const current = list.querySelector('[role="tab"].is-active') || tabs[0];
        moveIndicator(list, current);
      },
      { passive: true }
    );
  });

  // Allow any element (e.g. hero seal or Amateur -> [selected]) to switch tabs.
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-activate-tab]');
    if (!trigger) return;
    const targetTab = document.getElementById(trigger.dataset.activateTab);
    if (!targetTab) return;
    const list = targetTab.closest('[role="tablist"]');
    if (!list) return;
    activateTab(list, targetTab, true);
  });
})();
