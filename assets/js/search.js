(function () {
  var indexPromise = null;

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch('/search.json')
        .then(function (r) {
          if (!r.ok) throw new Error('Failed to load search index');
          return r.json();
        })
        .then(function (posts) {
          return posts.map(function (p) {
            return {
              title: p.title || '',
              titleLower: (p.title || '').toLowerCase(),
              url: p.url || '/',
              date: p.date || '',
              categories: p.categories || [],
              categoryNames: p.category_names || [],
              tags: p.tags || [],
              tagsText: (p.tags || []).join(' ').toLowerCase(),
              catsText: (p.category_names || []).concat(p.categories || []).join(' ').toLowerCase(),
              description: p.description || '',
              descLower: (p.description || '').toLowerCase(),
              content: p.content || '',
              contentLower: (p.content || '').toLowerCase()
            };
          });
        });
    }
    return indexPromise;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(text, terms) {
    var safe = escapeHtml(text);
    if (!terms.length) return safe;
    var pattern = new RegExp('(' + terms.map(escapeRegex).join('|') + ')', 'gi');
    return safe.replace(pattern, '<mark>$1</mark>');
  }

  function buildSnippet(post, terms) {
    var source = post.description || post.content || '';
    if (terms.length && post.content) {
      var idx = -1;
      for (var i = 0; i < terms.length; i++) {
        var pos = post.contentLower.indexOf(terms[i]);
        if (pos !== -1 && (idx === -1 || pos < idx)) idx = pos;
      }
      if (idx !== -1) {
        var start = Math.max(0, idx - 65);
        var end = Math.min(post.content.length, start + 190);
        var slice = post.content.slice(start, end).trim();
        if (start > 0) slice = '\u2026' + slice;
        if (end < post.content.length) slice = slice + '\u2026';
        source = slice;
      }
    }
    if (source.length > 200) source = source.slice(0, 197).trim() + '\u2026';
    return highlight(source, terms);
  }

  function runSearch(posts, rawQuery, category) {
    var q = (rawQuery || '').trim().toLowerCase();
    var terms = q ? q.split(/\s+/).filter(Boolean) : [];
    var filtered = [];

    for (var i = 0; i < posts.length; i++) {
      var p = posts[i];
      if (category && category !== 'all' && p.categories.indexOf(category) === -1) {
        continue;
      }
      if (!terms.length) {
        if (category && category !== 'all') {
          filtered.push({ post: p, score: 1 });
        }
        continue;
      }

      var score = 0;
      var matchedAll = true;
      for (var t = 0; t < terms.length; t++) {
        var term = terms[t];
        var termScore = 0;
        if (p.titleLower.indexOf(term) !== -1) termScore += 12;
        if (p.tagsText.indexOf(term) !== -1) termScore += 8;
        if (p.catsText.indexOf(term) !== -1) termScore += 6;
        if (p.descLower.indexOf(term) !== -1) termScore += 5;
        if (p.contentLower.indexOf(term) !== -1) termScore += 2;
        if (termScore === 0) {
          matchedAll = false;
          break;
        }
        score += termScore;
      }

      if (matchedAll) {
        if (q.length > 2 && p.titleLower.indexOf(q) !== -1) score += 25;
        filtered.push({ post: p, score: score });
      }
    }

    if (terms.length) {
      filtered.sort(function (a, b) { return b.score - a.score; });
    }
    return { results: filtered, terms: terms };
  }

  function renderResultsHtml(results, terms, limit) {
    var list = limit ? results.slice(0, limit) : results;
    if (!list.length) {
      return '<p class="search-empty">No matching posts found. Try a different keyword or topic.</p>';
    }
    return list
      .map(function (item, idx) {
        var p = item.post;
        var cats = p.categoryNames.length
          ? '<span class="search-result-cat">' + escapeHtml(p.categoryNames.join(' \u00b7 ')) + '</span>'
          : '';
        return (
          '<a class="search-result-item' + (idx === 0 ? ' is-selected' : '') + '" href="' + escapeHtml(p.url) + '">' +
          '<div class="search-result-meta">' + cats + '<time>' + escapeHtml(p.date) + '</time></div>' +
          '<div class="search-result-title">' + highlight(p.title, terms) + '</div>' +
          '<p class="search-result-snippet">' + buildSnippet(p, terms) + '</p>' +
          '</a>'
        );
      })
      .join('');
  }

  // ---------------------------------------------------------------------------
  // 1. Global Cmd/Ctrl + K Search Modal
  // ---------------------------------------------------------------------------
  var modal = document.getElementById('search-modal');
  var modalInput = document.getElementById('search-modal-input');
  var modalResults = document.getElementById('search-modal-results');
  var openBtn = document.getElementById('search-open-btn');
  var lastFocused = null;

  function openModal() {
    if (!modal || !modalInput) return;
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('search-modal-open');
    modalInput.focus();
    modalInput.select();
    loadIndex().catch(function () {
      if (modalResults) modalResults.innerHTML = '<p class="search-empty">Unable to load search index.</p>';
    });
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('search-modal-open');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  }

  if (openBtn) {
    openBtn.addEventListener('click', openModal);
  }

  if (modal) {
    modal.querySelectorAll('[data-search-close]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });
  }

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal && !modal.hidden) closeModal();
      else openModal();
      return;
    }
    if (e.key === 'Escape' && modal && !modal.hidden) {
      e.preventDefault();
      closeModal();
      return;
    }
    if (modal && !modal.hidden && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
      var items = modalResults ? Array.prototype.slice.call(modalResults.querySelectorAll('.search-result-item')) : [];
      if (!items.length) return;
      var curIdx = items.findIndex(function (el) { return el.classList.contains('is-selected'); });
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (curIdx !== -1) items[curIdx].classList.remove('is-selected');
        var nextIdx = e.key === 'ArrowDown'
          ? (curIdx + 1) % items.length
          : (curIdx <= 0 ? items.length - 1 : curIdx - 1);
        items[nextIdx].classList.add('is-selected');
        items[nextIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && document.activeElement === modalInput) {
        var active = items[curIdx >= 0 ? curIdx : 0];
        if (active) {
          e.preventDefault();
          window.location.href = active.getAttribute('href');
        }
      }
    }
  });

  if (modalInput && modalResults) {
    modalInput.addEventListener('input', function () {
      var val = modalInput.value.trim();
      if (!val) {
        modalResults.innerHTML = '<p class="search-hint">Start typing to search posts, book excerpts, and ideas.</p>';
        return;
      }
      loadIndex().then(function (posts) {
        var res = runSearch(posts, val, 'all');
        var html = renderResultsHtml(res.results, res.terms, 8);
        if (res.results.length > 8) {
          html += '<a class="search-more-link" href="/search/?q=' + encodeURIComponent(val) + '">View all ' + res.results.length + ' results &rarr;</a>';
        }
        modalResults.innerHTML = html;
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 2. Dedicated /search/ Page
  // ---------------------------------------------------------------------------
  var pageInput = document.getElementById('search-page-input');
  var pageResults = document.getElementById('search-page-results');
  var pageStatus = document.getElementById('search-page-status');
  var filterBtns = document.querySelectorAll('[data-search-cat]');

  if (pageInput && pageResults) {
    var activeCat = 'all';

    function updatePageSearch() {
      var val = pageInput.value.trim();
      try {
        var url = new URL(window.location.href);
        if (val) url.searchParams.set('q', val);
        else url.searchParams.delete('q');
        window.history.replaceState({}, '', url.toString());
      } catch (e) {}

      loadIndex().then(function (posts) {
        if (!val && activeCat === 'all') {
          pageStatus.textContent = 'Enter a keyword above or choose a category to browse.';
          pageResults.innerHTML = '';
          return;
        }
        var res = runSearch(posts, val, activeCat);
        var count = res.results.length;
        pageStatus.textContent = count === 1
          ? '1 matching post'
          : count + ' matching posts';
        pageResults.innerHTML = renderResultsHtml(res.results, res.terms, 50);
      });
    }

    pageInput.addEventListener('input', updatePageSearch);

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        activeCat = btn.getAttribute('data-search-cat') || 'all';
        updatePageSearch();
      });
    });

    // Hydrate from ?q= parameter on page load
    try {
      var params = new URLSearchParams(window.location.search);
      var initialQ = params.get('q');
      if (initialQ) {
        pageInput.value = initialQ;
      }
    } catch (e) {}
    updatePageSearch();
  }
})();
