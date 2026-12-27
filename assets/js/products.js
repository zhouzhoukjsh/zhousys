/* =========================================================
   ZhouSys · 前台渲染
   主页：产品按发布时间从早到晚占位（首屏 → 大图位 → 卡片），新闻最新在前
   详情页：把内容嵌进标题栏与页脚之间，只有一条外层滚动条
   ========================================================= */
(function () {
  'use strict';

  var DATA_PRODUCTS = 'data/products.json';
  var DATA_NEWS = 'data/news.json';

  /* ---------------- 工具 ---------------- */
  function loadJSON(path) {
    return fetch(path, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        return Array.isArray(data.items) ? data.items : [];
      })
      .catch(function () {
        return [];             // 读不到就当没有，页面保留「暂无」
      });
  }

  function param(name) {
    return new URLSearchParams(location.search).get(name);
  }

  function sortAsc(items) {
    return items.slice().sort(function (a, b) {
      var da = a.date || '';
      var db = b.date || '';
      if (da === db) return (a.id || 0) - (b.id || 0);
      return da.localeCompare(db);          // 越早越前
    });
  }

  function sortDesc(items) {
    return items.slice().sort(function (a, b) {
      var da = a.date || '';
      var db = b.date || '';
      if (da === db) return (b.id || 0) - (a.id || 0);
      return db.localeCompare(da);          // 最新在前
    });
  }

  function productUrl(item) { return 'product.html?id=' + encodeURIComponent(item.id); }
  function newsUrl(item) { return 'news.html?id=' + encodeURIComponent(item.id); }

  /* ---------------- 产品按钮 ---------------- */
  function buildButtons(item, theme) {
    var list = (item.buttons && item.buttons.length)
      ? item.buttons
      : [{ label: '查看详情', url: '' }];

    var box = document.createElement('div');
    box.className = 'actions' + (theme === 'hero' ? ' actions--hero' : '');

    list.slice(0, 3).forEach(function (b, i) {
      var isDetail = !b.url;
      var a = document.createElement('a');
      a.href = isDetail ? productUrl(item) : b.url;
      if (!isDetail && /^https?:/i.test(b.url)) {
        a.target = '_blank';
        a.rel = 'noopener';
      }

      if (i === 0) a.className = 'btn btn--primary';
      else a.className = theme === 'hero' ? 'btn btn--ghost' : 'btn btn--ghost-dark';

      a.textContent = b.label || '查看详情';
      box.appendChild(a);
    });

    return box;
  }

  /* ---------------- 主页 ---------------- */
  function renderHome(products, news) {
    var onHome = (products || []).filter(function (p) { return p.showHome !== false; });

    if (onHome.length) {
      var sorted = sortDesc(onHome);   // 发布时间越晚越靠前
      var first = sorted[0];              // 1 → 首屏
      var second = sorted[1] || null;     // 2 → 大图位
      var rest = sorted.slice(2);         // 3 之后 → 卡片

      /* 首屏 */
      var heroTitle = document.getElementById('heroTitle');
      var heroMedia = document.getElementById('heroMedia');
      var heroText = document.querySelector('.hero__text');

      if (heroTitle) {
        heroTitle.innerHTML = '';
        var ha = document.createElement('a');
        ha.className = 'hero__link';
        ha.href = productUrl(first);
        ha.textContent = first.title || '暂无';
        heroTitle.appendChild(ha);
      }

      if (heroMedia) {
        heroMedia.innerHTML = '';
        if (first.cover) {
          var hi = document.createElement('img');
          hi.className = 'hero__img';
          hi.src = first.cover;
          hi.alt = first.title || '';
          heroMedia.appendChild(hi);
        } else {
          var ph = document.createElement('div');
          ph.className = 'ph ph--dark';
          heroMedia.appendChild(ph);
        }
      }

      if (heroText && first.buttons && first.buttons.length) {
        var oldHero = heroText.querySelector('.actions');
        if (oldHero) oldHero.remove();
        heroText.appendChild(buildButtons(first, 'hero'));
      }

      /* 大图位 */
      var featureSection = document.getElementById('product');
      var featureTitle = document.getElementById('featureTitle');
      var featureMedia = document.getElementById('featureMedia');
      var featureHead = featureTitle ? featureTitle.parentNode : null;

      if (second) {
        if (featureTitle) featureTitle.textContent = second.title || '暂无';
        if (featureMedia) {
          featureMedia.innerHTML = '';
          var fa = document.createElement('a');
          fa.className = 'feature';
          fa.href = productUrl(second);
          var fi = document.createElement('img');
          fi.className = 'feature__img';
          fi.src = second.cover || '';
          fi.alt = second.title || '';
          fa.appendChild(fi);
          featureMedia.appendChild(fa);
        }
        if (featureSection && second.buttons && second.buttons.length) {
          var oldFeature = featureSection.querySelector('.actions');
          if (oldFeature) oldFeature.remove();
          var featBtns = buildButtons(second, 'light');
          featBtns.classList.add('actions--block');   // 放到模块最底下
          featureSection.appendChild(featBtns);
        }
      } else if (featureSection) {
        featureSection.style.display = 'none';   // 只有一个产品时整段收起
      }

      /* 卡片 */
      var grid = document.getElementById('tileGrid');
      if (grid) {
        grid.innerHTML = '';
        if (!rest.length) {
          var empty = document.createElement('p');
          empty.className = 'tiles__empty';
          empty.textContent = '暂无';
          grid.appendChild(empty);
        } else {
          rest.forEach(function (it) {
            var card = document.createElement('article');
            card.className = 'tile tile--card';

            var link = document.createElement('a');
            link.className = 'tile__link';
            link.href = productUrl(it);

            var h3 = document.createElement('h3');
            h3.className = 'tile__title';
            h3.textContent = it.title || '暂无';

            var media = document.createElement('div');
            media.className = 'tile__media';

            var img = document.createElement('img');
            img.className = 'tile__img';
            img.src = it.cover || '';
            img.alt = it.title || '';

            media.appendChild(img);
            link.appendChild(h3);
            link.appendChild(media);
            card.appendChild(link);

            // 卡片底部也放这组按钮
            if (it.buttons && it.buttons.length) {
              card.appendChild(buildButtons(it, 'light'));
            }

            grid.appendChild(card);
          });
        }
      }
    }

    /* 新闻 */
    renderNewsList(news);
  }

  function renderNewsList(news) {
    var ul = document.getElementById('postList');
    if (!ul || !news || !news.length) return;

    ul.innerHTML = '';
    sortDesc(news).slice(0, 3).forEach(function (it) {
      var li = document.createElement('li');
      li.className = 'post';

      var a = document.createElement('a');
      a.className = 'post__link';
      a.href = newsUrl(it);

      var main = document.createElement('div');
      main.className = 'post__main';

      var tag = document.createElement('span');
      tag.className = 'post__tag';
      tag.textContent = '新闻';

      var h3 = document.createElement('h3');
      h3.className = 'post__title';
      h3.textContent = it.title || '暂无';

      main.appendChild(tag);
      main.appendChild(h3);

      var time = document.createElement('time');
      time.className = 'post__date';
      time.textContent = it.date || '';

      a.appendChild(main);
      a.appendChild(time);
      li.appendChild(a);
      ul.appendChild(li);
    });
  }

  /* ---------------- 产品列表页 ---------------- */
  function renderProductList(products) {
    var ul = document.getElementById('productList');
    if (!ul) return;

    var list = sortDesc((products || []).filter(function (p) { return p.showList !== false; }));

    ul.innerHTML = '';

    if (!list.length) {
      var empty = document.createElement('li');
      empty.className = 'plist__empty';
      empty.textContent = '暂无';
      ul.appendChild(empty);
      return;
    }

    list.forEach(function (it) {
      var li = document.createElement('li');
      li.className = 'plist__row';

      /* 图标（用封面） */
      var icon = document.createElement('img');
      icon.className = 'plist__icon';
      icon.src = it.cover || '';
      icon.alt = '';
      li.appendChild(icon);

      /* 名称 + 日期 */
      var main = document.createElement('div');
      main.className = 'plist__main';

      var name = document.createElement('h3');
      name.className = 'plist__name';
      name.textContent = it.title || '暂无';

      var date = document.createElement('p');
      date.className = 'plist__date';
      date.textContent = it.date || '';

      main.appendChild(name);
      main.appendChild(date);
      li.appendChild(main);

      /* 操作（产品配置的按钮） */
      var acts = buildButtons(it, 'light');
      acts.className = 'plist__actions';
      li.appendChild(acts);

      ul.appendChild(li);
    });
  }

  /* ---------------- 详情页（产品 / 新闻共用） ---------------- */
  function setupFrame(frame) {
    var frozen = false;
    var started = false;

    function unfreeze(d) {
      var all = d.querySelectorAll('[data-zs-frozen]');
      for (var i = 0; i < all.length; i++) {
        all[i].style.height = all[i].getAttribute('data-zs-h') || '';
        all[i].style.minHeight = all[i].getAttribute('data-zs-mh') || '';
        all[i].removeAttribute('data-zs-frozen');
      }
    }

    // 首屏常写 min-height:100vh / height:100vh，在 iframe 里 vh 就是 iframe 高度，
    // 一旦撑高它会跟着长高，高度永远算不稳。把计算值正好等于一屏的固定成 px。
    function freezeViewport(d, vh) {
      var hit = 0;
      var nodes = d.body.querySelectorAll('*');
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (el.hasAttribute('data-zs-frozen')) continue;

        var cs;
        try { cs = d.defaultView.getComputedStyle(el); } catch (e) { continue; }
        if (cs.display === 'none') continue;

        var mh = parseFloat(cs.minHeight);
        var hh = parseFloat(cs.height);
        var hitMin = !isNaN(mh) && Math.abs(mh - vh) < 1.5;
        var hitH = !isNaN(hh) && Math.abs(hh - vh) < 1.5;
        if (!hitMin && !hitH) continue;

        el.setAttribute('data-zs-h', el.style.height || '');
        el.setAttribute('data-zs-mh', el.style.minHeight || '');
        if (hitMin) el.style.minHeight = vh + 'px';
        if (hitH) el.style.height = vh + 'px';
        el.setAttribute('data-zs-frozen', '1');
        hit++;
      }
      return hit;
    }

    // 不用 requestAnimationFrame：后台标签 / 无头环境里它会被节流甚至不触发
    function afterLayout(fn) {
      setTimeout(fn, 60);
    }

    function applyHeight(d) {
      var body = d.body;
      var h = Math.ceil(Math.max(
        body.getBoundingClientRect().height,
        body.scrollHeight,
        body.offsetHeight
      )) + 1;
      if (h > 1) frame.style.height = h + 'px';
    }

    // 把 iframe 设成一屏 → 等两帧让内部真正重排 → 再冻结。
    // 直接设完就读计算样式会读到旧布局，导致漏冻结、高度失控。
    function prepareFreeze(d, vh, tries, done) {
      try {
        d.documentElement.style.overflow = 'hidden';
        d.body.style.overflow = 'hidden';
      } catch (e) { /* 跨域时忽略 */ }

      unfreeze(d);
      frame.style.height = vh + 'px';

      afterLayout(function () {
        var hit = 0;
        try { hit = freezeViewport(d, vh); } catch (e) { /* 忽略 */ }

        if (hit === 0 && tries < 3) {
          setTimeout(function () { prepareFreeze(d, vh, tries + 1, done); }, 90);
          return;
        }
        done();
      });
    }

    function measure() {
      var d;
      try { d = frame.contentDocument; } catch (e) { return; }
      if (!d || !d.body) return;

      var vh = window.innerHeight;

      if (!frozen) {
        frozen = true;
        prepareFreeze(d, vh, 0, function () { applyHeight(d); });
        return;
      }

      try {
        d.documentElement.style.overflow = 'hidden';
        d.body.style.overflow = 'hidden';
      } catch (e) { /* 跨域时忽略 */ }

      applyHeight(d);
    }

    // 兜底：页面里「滚动到才显示」的元素靠 IntersectionObserver，
    // iframe 撑满后没有滚动空间，它们可能永远收不到信号 → 一片空白。
    function forceVisible(d) {
      try {
        var all = d.body.querySelectorAll('*');
        for (var i = 0; i < all.length; i++) {
          var el = all[i];
          var cs = d.defaultView.getComputedStyle(el);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          if (parseFloat(cs.opacity) < 0.05) {
            el.style.opacity = '1';
            if (cs.transform && cs.transform !== 'none') el.style.transform = 'none';
          }
        }
      } catch (e) { /* 跨域时忽略 */ }
    }

    function bindLate(d) {
      var imgs = d.querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) {
        if (!imgs[i].complete) imgs[i].addEventListener('load', measure);
      }
      if (d.fonts && d.fonts.ready) d.fonts.ready.then(measure).catch(function () {});

      // 内容高度还会变（图片陆续到），持续校正
      if (window.ResizeObserver) {
        try {
          var timer = 0;
          var ro = new ResizeObserver(function () {
            clearTimeout(timer);
            timer = setTimeout(measure, 150);
          });
          ro.observe(d.body);
        } catch (e) { /* 忽略 */ }
      }

      [200, 600, 1200, 2200, 3500, 6000].forEach(function (t) {
        setTimeout(measure, t);
      });

      // 最后一道保险：万一这个页面结构特殊、高度还是没量准，
      // 就放弃「锁定内层滚动」，退回一屏高 + 内部可滚，保证内容一定能看到。
      setTimeout(function () {
        try {
          var over = d.documentElement.scrollHeight - d.documentElement.clientHeight;
          if (over > 4) {
            d.documentElement.style.overflow = '';
            d.body.style.overflow = '';
            frame.style.height = window.innerHeight + 'px';
          }
        } catch (e) { /* 忽略 */ }
      }, 6500);
    }

    function watch() {
      frozen = false;

      var d;
      try { d = frame.contentDocument; } catch (e) { return; }
      if (!d || !d.body) return;

      frame.style.visibility = 'hidden';

      prepareFreeze(d, window.innerHeight, 0, function () {
        applyHeight(d);
        frame.style.visibility = 'visible';
        bindLate(d);

        setTimeout(function () { forceVisible(d); applyHeight(d); }, 800);
        setTimeout(function () { forceVisible(d); applyHeight(d); }, 2000);
      });
    }

    function run() {
      if (started) return;
      started = true;
      watch();
    }

    frame.addEventListener('load', run);

    // iframe 可能已经从缓存里加载完，load 事件早就错过了 → 主动探测一次
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      var d = null;
      try { d = frame.contentDocument; } catch (e) { /* 忽略 */ }
      if (d && d.readyState === 'complete' && d.body) {
        clearInterval(timer);
        run();
      } else if (tries > 50) {
        clearInterval(timer);
        run();
      }
    }, 100);
  }

  function makeEmpty() {
    var p = document.createElement('p');
    p.className = 'doc-empty';
    p.textContent = '暂无';
    return p;
  }

  function renderDetail(items, kind) {
    var frame = document.getElementById('docFrame');
    if (!frame) return;

    var id = param('id');
    var item = null;
    (items || []).forEach(function (x) {
      if (String(x.id) === String(id)) item = x;
    });

    if (!item || !item.page) {
      frame.replaceWith(makeEmpty());
      return;
    }

    document.title = (item.title || '详情') + ' · ZhouSys';

    if (kind === 'news') {
      var head = document.getElementById('newsHead');
      var t = document.getElementById('newsTitle');
      var d = document.getElementById('newsDate');
      if (head) head.hidden = false;
      if (t) t.textContent = item.title || '';
      if (d) d.textContent = item.date || '';
    }

    frame.src = item.page;
    setupFrame(frame);
  }

  /* ---------------- 启动 ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    var page = document.body.getAttribute('data-page') || 'home';

    if (page === 'product') {
      loadJSON(DATA_PRODUCTS).then(function (items) { renderDetail(items, 'product'); });
      return;
    }

    if (page === 'news') {
      loadJSON(DATA_NEWS).then(function (items) { renderDetail(items, 'news'); });
      return;
    }

    if (page === 'products') {
      loadJSON(DATA_PRODUCTS).then(renderProductList);
      return;
    }

    Promise.all([loadJSON(DATA_PRODUCTS), loadJSON(DATA_NEWS)]).then(function (res) {
      renderHome(res[0], res[1]);
    });
  });
})();
