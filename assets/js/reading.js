// Quiet editorial interactions:
//   1. Reading progress hairline (post pages)
//   2. Gwern-style reference hover popovers (post pages with .references)
//   3. Minimalist image lightbox (post figures + [data-lightbox] links)

(function () {
  const postBody = document.querySelector('.post-body');

  // ------------------------------------------------------------------
  // 1. Reading progress hairline (post pages only)
  // ------------------------------------------------------------------
  if (postBody) {
    const bar = document.createElement('div');
    bar.className = 'reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const ratio =
        docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      bar.style.transform = `scaleX(${ratio})`;
      bar.classList.toggle('is-active', ratio > 0.01);
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!rafId) rafId = requestAnimationFrame(updateProgress);
      },
      { passive: true }
    );
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();
  }

  // ------------------------------------------------------------------
  // 2. Reference hover popovers (desktop hover-capable devices only)
  // ------------------------------------------------------------------
  if (
    postBody &&
    window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches
  ) {
    const refLinks = [...postBody.querySelectorAll('a[href^="#ref-"]')].filter(
      (a) => !a.closest('.references')
    );

    if (refLinks.length) {
      const popover = document.createElement('div');
      popover.className = 'ref-popover';
      popover.setAttribute('role', 'tooltip');
      document.body.appendChild(popover);

      let showTimer = null;
      let hideTimer = null;
      let activeLink = null;

      const cancelTimers = () => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
      };

      const hide = () => {
        popover.classList.remove('is-visible');
        activeLink = null;
      };

      const scheduleHide = () => {
        clearTimeout(showTimer);
        clearTimeout(hideTimer);
        hideTimer = setTimeout(hide, 180);
      };

      const show = (link) => {
        const id = link.getAttribute('href').slice(1);
        const target = document.getElementById(id);
        if (!target) return;

        popover.innerHTML = target.innerHTML;
        popover.style.left = '0px';
        popover.style.top = '0px';
        popover.classList.add('is-visible');

        const rect = link.getBoundingClientRect();
        const popRect = popover.getBoundingClientRect();
        const pad = 12;

        let left = rect.left + rect.width / 2 - popRect.width / 2;
        left = Math.max(
          pad,
          Math.min(left, window.innerWidth - popRect.width - pad)
        );

        let top = rect.top - popRect.height - 10;
        if (top < pad) {
          top = rect.bottom + 10;
        }

        popover.style.left = `${Math.round(left)}px`;
        popover.style.top = `${Math.round(top)}px`;
        activeLink = link;
      };

      refLinks.forEach((link) => {
        link.addEventListener('mouseenter', () => {
          cancelTimers();
          showTimer = setTimeout(() => show(link), 90);
        });
        link.addEventListener('mouseleave', scheduleHide);
      });

      popover.addEventListener('mouseenter', cancelTimers);
      popover.addEventListener('mouseleave', scheduleHide);
      window.addEventListener(
        'scroll',
        () => {
          if (activeLink) hide();
        },
        { passive: true }
      );
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && activeLink) hide();
      });
    }
  }

  // ------------------------------------------------------------------
  // 3. Minimalist image lightbox
  // ------------------------------------------------------------------
  const zoomableImgs = postBody
    ? [
        ...postBody.querySelectorAll(
          'figure:not(.post-cover) > img, p > img:only-child'
        ),
      ].filter((img) => !img.classList.contains('favicon'))
    : [];
  const lightboxLinks = [...document.querySelectorAll('a[data-lightbox]')];

  if (zoomableImgs.length || lightboxLinks.length) {
    const overlay = document.createElement('div');
    overlay.className = 'lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Image preview');
    overlay.innerHTML =
      '<div class="lightbox__stage">' +
      '<img class="lightbox__img" alt="">' +
      '<p class="lightbox__caption" hidden></p>' +
      '</div>';
    document.body.appendChild(overlay);

    const lbImg = overlay.querySelector('.lightbox__img');
    const lbCap = overlay.querySelector('.lightbox__caption');

    const open = (src, alt, caption) => {
      lbImg.src = src;
      lbImg.alt = alt || '';
      if (caption) {
        lbCap.textContent = caption;
        lbCap.hidden = false;
      } else {
        lbCap.textContent = '';
        lbCap.hidden = true;
      }
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    };

    const close = () => {
      if (!overlay.classList.contains('is-open')) return;
      overlay.classList.remove('is-open');
      document.body.style.overflow = '';
    };

    overlay.addEventListener('click', close);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });

    zoomableImgs.forEach((img) => {
      img.classList.add('is-zoomable');
      img.addEventListener('click', () => {
        const fig = img.closest('figure');
        const capEl = fig ? fig.querySelector('figcaption') : null;
        open(
          img.currentSrc || img.src,
          img.alt,
          capEl ? capEl.textContent.trim() : ''
        );
      });
    });

    lightboxLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        open(
          link.getAttribute('href'),
          link.dataset.lightboxAlt || link.title || '',
          link.dataset.lightboxCaption || ''
        );
      });
    });
  }

  // ------------------------------------------------------------------
  // 4. Quiet heading anchor links (# on hover, click copies section URL)
  // ------------------------------------------------------------------
  const copyText = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => {});
    }
    return Promise.resolve();
  };

  if (postBody && !postBody.classList.contains('post-body--literature')) {
    postBody.querySelectorAll('h2[id], h3[id]').forEach((heading) => {
      const a = document.createElement('a');
      a.className = 'heading-anchor';
      a.href = `#${heading.id}`;
      a.setAttribute('aria-label', `Link to ${heading.textContent.trim()}`);
      a.textContent = '#';
      let timer = null;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const url = `${window.location.origin}${window.location.pathname}#${heading.id}`;
        history.replaceState(null, '', `#${heading.id}`);
        copyText(url);
        a.textContent = '✓';
        a.classList.add('is-copied');
        clearTimeout(timer);
        timer = setTimeout(() => {
          a.textContent = '#';
          a.classList.remove('is-copied');
        }, 1200);
      });
      heading.appendChild(a);
    });

    // ------------------------------------------------------------------
    // 5. Quiet copy button on code blocks (reveals on hover/focus)
    // ------------------------------------------------------------------
    postBody.querySelectorAll('.highlight').forEach((block) => {
      const codeEl = block.querySelector('pre');
      if (!codeEl) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'code-copy';
      btn.textContent = 'Copy';
      btn.setAttribute('aria-label', 'Copy code');
      let timer = null;
      btn.addEventListener('click', () => {
        copyText(codeEl.textContent);
        btn.textContent = 'Copied';
        btn.classList.add('is-copied');
        clearTimeout(timer);
        timer = setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('is-copied');
        }, 1400);
      });
      block.appendChild(btn);
    });
  }
})();
