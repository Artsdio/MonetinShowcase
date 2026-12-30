import { parseRoute, navigateTo } from "./router.js";

const THEME_KEY = "monetin_theme";
const state = {
  data: null,
  query: "",
  activeCategorySlug: "all",
  activeGalleryIndex: 0
};

const els = {
  heroSlot: document.getElementById("hero-slot"),
  dynamicNav: document.getElementById("dynamic-nav"),
  subbarSlot: document.getElementById("subbar-slot"),
  appView: document.getElementById("app-view"),
  footer: document.getElementById("site-footer"),
  themeToggle: document.getElementById("theme-toggle"),
  themeLabel: document.getElementById("theme-label"),
  themeIcon: document.getElementById("theme-icon"),
  videoModal: document.getElementById("video-modal"),
  videoModalTitle: document.getElementById("video-modal-title"),
  videoModalCreator: document.getElementById("video-modal-creator"),
  videoModalBody: document.getElementById("video-modal-body"),
  closeVideoModal: document.getElementById("close-video-modal")
};

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  const prefersNight = window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersNight ? "night" : "day"));

  els.themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    const next = current === "day" ? "night" : "day";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const isNight = theme === "night";
  els.themeToggle.setAttribute("aria-pressed", String(isNight));
  els.themeLabel.textContent = isNight ? "Day" : "Night";
  els.themeIcon.textContent = isNight ? "☀" : "☾";
}

function escapeHtml(str = "") {
  return String(str).replace(/[&<>"']/g, (m) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));
}

function resolveRelations(data) {
  const catById = new Map(data.categories.map((c) => [c.id, c]));
  const creatorById = new Map(data.creators.map((cr) => [cr.id, cr]));

  const items = data.items.map((item) => ({
    ...item,
    category: catById.get(item.categoryId) || { id: "other", slug: "lainnya", name: "Lainnya" },
    creator: creatorById.get(item.creatorId) || { id: "unknown", name: "Kreator Monetin", specialty: "Member", avatar: "", bio: "", contactUrl: "#/" }
  }));

  const creatorCounts = new Map();
  for (const it of items) {
    creatorCounts.set(it.creatorId, (creatorCounts.get(it.creatorId) || 0) + 1);
  }

  return { items, catById, creatorById, creatorCounts };
}

function renderDynamicHeader(route, ctx) {
  const { categories, creators } = state.data;

  // Navigasi atas berbeda tiap sub-halaman
  if (route.name === "home") {
    els.dynamicNav.innerHTML = `
      <a class="nav-link" href="#/" aria-current="page">Beranda</a>
      <a class="nav-link" href="#sec-unggulan">Unggulan</a>
      <a class="nav-link" href="#sec-video">Video Demo</a>
      <a class="nav-link" href="#sec-kreator">Kreator</a>
    `;
    const { prefix, italicWord, suffix } = state.data.meta.heroTitleParts;
    els.heroSlot.innerHTML = `
      <div class="hero">
        <p class="hero-kicker">${escapeHtml(state.data.meta.heroLabel)}</p>
        <h1 class="hero-title">${escapeHtml(prefix)} <em>${escapeHtml(italicWord)}</em> ${escapeHtml(suffix)}</h1>
        <p class="hero-subtitle">${escapeHtml(state.data.meta.heroSubtitle)}</p>
        <form class="search-box" id="search-form" role="search">
          <input id="search-input" type="search" value="${escapeHtml(state.query)}" placeholder="Cari nama karya, kreator, atau kata kunci..." aria-label="Cari karya atau kreator" />
          <button class="btn btn-primary" type="submit">Cari</button>
        </form>
      </div>
    `;
    els.subbarSlot.innerHTML = `
      <div class="container category-strip" role="tablist" aria-label="Kategori karya">
        <button class="pill ${state.activeCategorySlug === "all" ? "is-active" : ""}" data-cat="all" type="button">Semua Karya</button>
        ${categories.map((c) => `
          <button class="pill ${state.activeCategorySlug === c.slug ? "is-active" : ""}" data-cat="${escapeHtml(c.slug)}" type="button">${escapeHtml(c.name)}</button>
        `).join("")}
      </div>
    `;
  } else if (route.name === "category") {
    const activeCat = categories.find((c) => c.slug === route.slug) || categories[0];
    els.dynamicNav.innerHTML = `
      <a class="nav-link" href="#/">← Beranda</a>
      <a class="nav-link" href="#/" data-reset-cat="all">Semua Kategori</a>
      <a class="nav-link" href="#sec-kreator-jump" data-jump-creators="true">Kreator</a>
    `;
    els.heroSlot.innerHTML = `
      <div class="hero">
        <p class="hero-kicker">KATEGORI KURASI</p>
        <h1 class="hero-title">Kategori <em>${escapeHtml(activeCat?.name || "Karya")}</em></h1>
        <p class="hero-subtitle">Jelajahi seluruh karya pada kategori ini yang siap dipakai untuk kebutuhan tim dan bisnis.</p>
      </div>
    `;
    els.subbarSlot.innerHTML = `
      <div class="container subpage-bar">
        <div class="subpage-bar-group">
          ${categories.map((c) => `
            <a class="pill ${c.slug === route.slug ? "is-active" : ""}" href="#/kategori/${encodeURIComponent(c.slug)}">${escapeHtml(c.name)}</a>
          `).join("")}
        </div>
        <a class="section-link" href="#/">Kembali ke Halaman Utama</a>
      </div>
    `;
  } else if (route.name === "item") {
    const item = ctx.items.find((it) => it.slug === route.slug);
    els.dynamicNav.innerHTML = `
      <a class="nav-link" href="#/">← Beranda</a>
      ${item ? `<a class="nav-link" href="#/kategori/${encodeURIComponent(item.category.slug)}">${escapeHtml(item.category.name)}</a>` : ""}
      ${item ? `<a class="nav-link" href="#/kreator/${encodeURIComponent(item.creator.id)}">Profil Kreator</a>` : ""}
    `;
    els.heroSlot.innerHTML = item ? `
      <div class="hero">
        <p class="hero-kicker">${escapeHtml(item.category.name)} · oleh ${escapeHtml(item.creator.name)}</p>
        <h1 class="hero-title">${escapeHtml(item.title)}</h1>
        <p class="hero-subtitle">${escapeHtml(item.oneLiner)}</p>
      </div>
    ` : "";
    els.subbarSlot.innerHTML = item ? `
      <div class="container subpage-bar">
        <div class="subpage-bar-group">
          <strong>${escapeHtml(item.priceLabel)}</strong>
          <span class="card-meta">· ${escapeHtml(item.creator.name)}</span>
        </div>
        <div class="subpage-bar-group">
          <a class="btn btn-ghost" href="#/">Beranda</a>
          <a class="btn btn-primary" href="${escapeHtml(item.ctaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.ctaLabel)}</a>
        </div>
      </div>
    ` : "";
  } else {
    const creator = creators.find((cr) => cr.id === route.id);
    els.dynamicNav.innerHTML = `
      <a class="nav-link" href="#/">← Beranda</a>
      <a class="nav-link" href="#/kategori/${encodeURIComponent(categories[0]?.slug || "produk-digital")}">Kategori</a>
    `;
    els.heroSlot.innerHTML = creator ? `
      <div class="hero">
        <p class="hero-kicker">PROFIL KREATOR MONETIN</p>
        <h1 class="hero-title">${escapeHtml(creator.name)}</h1>
        <p class="hero-subtitle">${escapeHtml(creator.specialty)}</p>
      </div>
    ` : "";
    els.subbarSlot.innerHTML = `
      <div class="container subpage-bar">
        <span class="card-meta">Direktori Kreator Terkurasi</span>
        <a class="section-link" href="#/">Kembali ke Halaman Utama</a>
      </div>
    `;
  }
}

function itemCardHtml(item) {
  return `
    <article class="card">
      <a href="#/karya/${encodeURIComponent(item.slug)}">
        <div class="media-frame">
          <img src="${escapeHtml(item.thumbnail)}" alt="${escapeHtml(item.title)}" loading="lazy" />
          ${item.isNew ? `<span class="badge-new">BARU</span>` : ""}
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span>${escapeHtml(item.category.name)}</span>
            <span>${escapeHtml(item.creator.name)}</span>
          </div>
          <h3 class="card-title">${escapeHtml(item.title)}</h3>
          <p class="card-oneliner">${escapeHtml(item.oneLiner)}</p>
          <div class="card-footer">
            <span class="price">${escapeHtml(item.priceLabel)}</span>
            <span>Lihat detail →</span>
          </div>
        </div>
      </a>
    </article>
  `;
}

function videoCardHtml(item) {
  return `
    <article class="card">
      <div class="media-frame media-frame--video">
        <img src="${escapeHtml(item.video.posterUrl || item.thumbnail)}" alt="${escapeHtml(item.video.title)}" loading="lazy" />
        <div class="play-pulse">
          <button type="button" class="play-btn" data-video-slug="${escapeHtml(item.slug)}" aria-label="Putar video demo ${escapeHtml(item.title)}">▶</button>
        </div>
        <span class="duration-tag">${escapeHtml(item.video.duration || "0:45")}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(item.video.title)}</h3>
        <div class="card-footer">
          <span>oleh ${escapeHtml(item.creator.name)}</span>
          <a class="section-link" href="#/karya/${encodeURIComponent(item.slug)}">Detail karya</a>
        </div>
      </div>
    </article>
  `;
}

function creatorCardHtml(creator, count) {
  return `
    <a class="creator-card" href="#/kreator/${encodeURIComponent(creator.id)}">
      <img class="avatar" src="${escapeHtml(creator.avatar)}" alt="${escapeHtml(creator.name)}" loading="lazy" />
      <div style="min-width:0">
        <h3 class="card-title">${escapeHtml(creator.name)}</h3>
        <p class="card-oneliner">${escapeHtml(creator.specialty)}</p>
        <span class="card-meta">${count} karya</span>
      </div>
    </a>
  `;
}

function renderView(route, ctx) {
  const { items, creatorCounts } = ctx;

  if (route.name === "home") {
    const q = state.query.trim().toLowerCase();
    const filtered = items.filter((it) => {
      const matchCat = state.activeCategorySlug === "all" || it.category.slug === state.activeCategorySlug;
      const matchQuery = !q || [it.title, it.oneLiner, it.creator.name, it.category.name].some((v) => v.toLowerCase().includes(q));
      return matchCat && matchQuery;
    });

    if (q || state.activeCategorySlug !== "all") {
      els.appView.innerHTML = `
        <section>
          <div class="section-head">
            <h2 class="section-title">Hasil (${filtered.length})</h2>
            <button type="button" class="btn btn-ghost" id="reset-filter-btn">Reset filter</button>
          </div>
          <div class="grid-cards">
            ${filtered.length ? filtered.map(itemCardHtml).join("") : `<p class="card-oneliner">Belum ada karya yang cocok dengan pencarian ini.</p>`}
          </div>
        </section>
      `;
      return;
    }

    const featured = items.filter((i) => i.isFeatured).slice(0, 6);
    const newest = [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 6);
    const videos = items.filter((i) => i.video?.hasDemo).slice(0, 6);

    els.appView.innerHTML = `
      <section id="sec-unggulan">
        <div class="section-head"><h2 class="section-title">Karya Unggulan</h2></div>
        <div class="grid-cards">${featured.map(itemCardHtml).join("")}</div>
      </section>
      <section id="sec-baru">
        <div class="section-head"><h2 class="section-title">Baru Dirilis</h2></div>
        <div class="grid-cards">${newest.map(itemCardHtml).join("")}</div>
      </section>
      <section id="sec-video">
        <div class="section-head"><h2 class="section-title">Video Demo</h2></div>
        <div class="grid-cards">${videos.map(videoCardHtml).join("")}</div>
      </section>
      <section id="sec-kreator">
        <div class="section-head"><h2 class="section-title">Kenalan dengan Kreator</h2></div>
        <div class="grid-creators">
          ${state.data.creators.map((cr) => creatorCardHtml(cr, creatorCounts.get(cr.id) || 0)).join("")}
        </div>
      </section>
    `;
    return;
  }

  if (route.name === "category") {
    const list = items.filter((it) => it.category.slug === route.slug);
    els.appView.innerHTML = `
      <section>
        <div class="section-head"><h2 class="section-title">Daftar Karya (${list.length})</h2></div>
        <div class="grid-cards">${list.length ? list.map(itemCardHtml).join("") : `<p>Belum ada karya pada kategori ini.</p>`}</div>
      </section>
    `;
    return;
  }

  if (route.name === "item") {
    const item = items.find((it) => it.slug === route.slug);
    if (!item) return renderNotFound();

    const gallery = item.gallery?.length ? item.gallery : [{ type: "image", src: item.thumbnail, alt: item.title }];
    const activeMedia = gallery[state.activeGalleryIndex] || gallery[0];
    const peers = items.filter((it) => it.creatorId === item.creatorId && it.id !== item.id);

    els.appView.innerHTML = `
      <div class="sticky-bar">
        <span><strong>${escapeHtml(item.title)}</strong> · <span class="price">${escapeHtml(item.priceLabel)}</span></span>
        <div class="subpage-bar-group">
          <a class="btn btn-ghost" href="#/">← Beranda</a>
          <a class="btn btn-primary" href="${escapeHtml(item.ctaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.ctaLabel)}</a>
        </div>
      </div>

      <div class="detail-layout">
        <div>
          <div class="gallery-stage">
            <img src="${escapeHtml(activeMedia.src)}" alt="${escapeHtml(activeMedia.alt || item.title)}" />
          </div>
          <div class="gallery-thumbs">
            ${gallery.map((g, idx) => `
              <button type="button" class="gallery-thumb ${idx === state.activeGalleryIndex ? "is-active" : ""}" data-gallery-idx="${idx}">
                <img src="${escapeHtml(g.src)}" alt="${escapeHtml(g.alt || item.title)}" />
              </button>
            `).join("")}
          </div>
        </div>

        <aside class="detail-panel">
          <div>
            <p class="hero-kicker">HARGA</p>
            <h2 class="section-title">${escapeHtml(item.priceLabel)}</h2>
          </div>
          <div><strong>Masalah yang diselesaikan:</strong><p class="card-oneliner" style="white-space:normal">${escapeHtml(item.problemSolved)}</p></div>
          <div><strong>Untuk siapa:</strong><p class="card-oneliner" style="white-space:normal">${escapeHtml(item.targetAudience)}</p></div>
          <div>
            <strong>Yang kamu dapatkan:</strong>
            <ul>${item.deliverables.map((d) => `<li>${escapeHtml(d)}</li>`).join("")}</ul>
          </div>
          <a class="btn btn-primary" href="${escapeHtml(item.ctaUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.ctaLabel)}</a>
          <a class="btn btn-ghost" href="#/kreator/${encodeURIComponent(item.creator.id)}">Lihat Profil ${escapeHtml(item.creator.name)}</a>
        </aside>
      </div>

      <section>
        <div class="section-head"><h2 class="section-title">Karya lain dari ${escapeHtml(item.creator.name)}</h2></div>
        <div class="grid-cards">${peers.length ? peers.map(itemCardHtml).join("") : `<p class="card-oneliner">Belum ada karya tambahan lain dari kreator ini.</p>`}</div>
      </section>
    `;
    return;
  }

  if (route.name === "creator") {
    const creator = state.data.creators.find((cr) => cr.id === route.id);
    if (!creator) return renderNotFound();
    const works = items.filter((it) => it.creatorId === creator.id);

    els.appView.innerHTML = `
      <section class="detail-panel">
        <div class="creator-card" style="border:0;padding:0;box-shadow:none">
          <img class="avatar" style="width:76px;height:76px" src="${escapeHtml(creator.avatar)}" alt="${escapeHtml(creator.name)}" />
          <div>
            <h2 class="section-title">${escapeHtml(creator.name)}</h2>
            <p class="card-oneliner">${escapeHtml(creator.specialty)}</p>
          </div>
        </div>
        <p style="margin:0">${escapeHtml(creator.bio)}</p>
        <div class="subpage-bar-group">
          <a class="btn btn-primary" href="${escapeHtml(creator.contactUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(creator.contactLabel || "Hubungi Kreator")}</a>
          <a class="btn btn-ghost" href="#/">Kembali ke Halaman Utama</a>
        </div>
      </section>
      <section>
        <div class="section-head"><h2 class="section-title">Karya oleh ${escapeHtml(creator.name)} (${works.length})</h2></div>
        <div class="grid-cards">${works.map(itemCardHtml).join("")}</div>
      </section>
    `;
    return;
  }

  renderNotFound();
}

function renderNotFound() {
  els.appView.innerHTML = `
    <section class="detail-panel">
      <h2 class="section-title">Halaman tidak ditemukan</h2>
      <p class="card-oneliner">Tautan yang kamu buka tidak tersedia atau sudah dipindahkan.</p>
      <div><a class="btn btn-primary" href="#/">Kembali ke Halaman Utama</a></div>
    </section>
  `;
}

function renderFooter() {
  const { submitUrl, policies, brandName } = state.data.meta;
  els.footer.innerHTML = `
    <div class="container footer-inner">
      <div>
        <h2 class="section-title" style="margin-bottom:4px">Pajang karyamu di sini</h2>
        <p class="card-oneliner">${escapeHtml(brandName)} · Kurasi karya member untuk pembeli pertama.</p>
      </div>
      <div class="footer-links">
        <a class="btn btn-primary" href="${escapeHtml(submitUrl)}" target="_blank" rel="noopener noreferrer">Ajukan Karya</a>
        ${policies.map((p) => `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.label)}</a>`).join("")}
      </div>
    </div>
  `;
}

function openVideoModal(item) {
  els.videoModalTitle.textContent = item.video.title;
  els.videoModalCreator.textContent = `oleh ${item.creator.name}`;
  els.videoModalBody.innerHTML = `
    <video controls autoplay playsinline poster="${escapeHtml(item.video.posterUrl || item.thumbnail)}" style="width:100%;border-radius:12px;max-height:60vh">
      <source src="${escapeHtml(item.video.embedUrl)}" type="video/mp4" />
    </video>
    <div style="margin-top:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <span class="price">${escapeHtml(item.priceLabel)}</span>
      <a class="btn btn-primary" href="#/karya/${encodeURIComponent(item.slug)}" data-close-modal="true">Buka Halaman Detail</a>
    </div>
  `;
  els.videoModal.hidden = false;
}

function bindEvents(ctx) {
  document.addEventListener("submit", (e) => {
    if (e.target.id === "search-form") {
      e.preventDefault();
      state.query = document.getElementById("search-input")?.value || "";
      renderView(parseRoute(), ctx);
    }
  });

  document.addEventListener("input", (e) => {
    if (e.target.id === "search-input") {
      state.query = e.target.value;
      renderView(parseRoute(), ctx);
    }
  });

  document.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill[data-cat]");
    if (pill) {
      state.activeCategorySlug = pill.dataset.cat;
      renderDynamicHeader(parseRoute(), ctx);
      renderView(parseRoute(), ctx);
      return;
    }

    if (e.target.id === "reset-filter-btn") {
      state.query = "";
      state.activeCategorySlug = "all";
      renderDynamicHeader(parseRoute(), ctx);
      renderView(parseRoute(), ctx);
      return;
    }

    const thumbBtn = e.target.closest(".gallery-thumb[data-gallery-idx]");
    if (thumbBtn) {
      state.activeGalleryIndex = Number(thumbBtn.dataset.galleryIdx) || 0;
      renderView(parseRoute(), ctx);
      return;
    }

    const playBtn = e.target.closest(".play-btn[data-video-slug]");
    if (playBtn) {
      const item = ctx.items.find((it) => it.slug === playBtn.dataset.videoSlug);
      if (item) openVideoModal(item);
      return;
    }

    if (e.target.closest("[data-close-modal='true']") || e.target.id === "close-video-modal") {
      els.videoModal.hidden = true;
      els.videoModalBody.innerHTML = "";
    }
  });

  window.addEventListener("hashchange", () => {
    state.activeGalleryIndex = 0;
    const route = parseRoute();
    renderDynamicHeader(route, ctx);
    renderView(route, ctx);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

async function init() {
  initTheme();
  const res = await fetch("./data/showcase.json", { cache: "no-store" });
  state.data = await res.json();
  const ctx = resolveRelations(state.data);
  renderFooter();
  bindEvents(ctx);

  const route = parseRoute();
  renderDynamicHeader(route, ctx);
  renderView(route, ctx);
}

init().catch(() => {
  els.appView.innerHTML = `<div class="detail-panel"><h2>Gagal memuat data showcase</h2><p>Pastikan file <code>./data/showcase.json</code> tersedia di repositori.</p></div>`;
});
