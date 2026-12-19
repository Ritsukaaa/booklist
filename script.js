const tagDisplayNames = {
  tagA: "時間",
  tagB: "設定",
  tagC: "題材",
  tagD: "視角",
  tagE: "攻受關係",
  tagF: "攻的屬性",
  tagG: "受的屬性",
  tagH: "其他",
  tagI: "結局",
  tag2: "兩個字",
  tag3: "三個字",
  tag4: "四個字",
  tag5: "五個字",
  tag7: "七個字",
  tagMix: "中混英",
  tagEng: "英文"
};

const booksPerPage = 6;
let currentPage = 1;
let currentFilter = {};
let filteredBooks = [...bookData];

// V11：書名搜尋獨立運作，不寫入 currentFilter，也不覆蓋 filteredBooks。
let isTitleSearchMode = false;
let titleSearchResults = [];

// 🧩 標籤分類三行 + 作者分類三行
const tagGroups = [
  ["tagA", "tagB", "tagC", "tagD"],
  ["tagE", "tagF", "tagG"],
  ["tagH", "tagI"],
  ["tag2", "tag3", "tag4"],
  ["tag5", "tag7", "tagMix"],
  ["tagEng"]
];
const tagCategories = tagGroups.flat();

function createBookCard(book) {
  const card = document.createElement("div");
  card.className = "book-card";

  const title = `<h3 class="title"><a href="${book.link}" target="_blank">${book.title}</a><span class="author">作者：${book.author}</span></h3>`;
  const stars = `<div class="stars">${book.stars}</div>`;
  const meta = `<div class="meta">${book.meta || ""}</div>`;

// 顯示 tagA ~ tagI 的分類標籤
const tagKeys = ["tagA", "tagB", "tagC", "tagD", "tagE", "tagF", "tagG", "tagH", "tagI"];
const categoryTags = tagKeys
  .flatMap(key => Array.isArray(book[key])
    ? book[key].map(tag => `<span class="tag tag-${key}">${tag}</span>`)
    : [])
  .join("");

// ✅ 修正：支援 tagDrop 是字串或陣列
const dropTags = Array.isArray(book.tagDrop)
  ? book.tagDrop
  : typeof book.tagDrop === "string"
    ? book.tagDrop.split(",").map(t => t.trim())
    : [];

const dropTagHTML = dropTags
  .map(tag => `<span class="plain-tags">${tag}</span>`)
  .join("");

// 過濾掉空白內容（plainTags）
const plainTags = Array.isArray(book.plainTags)
  ? book.plainTags
      .filter(tag => tag && tag.trim() !== "") // ✅ 移除空字串
      .map(tag => `<span class="plain-tags">${tag}</span>`)
      .join("")
  : "";

// 組合標籤區塊
const tagSection = `<div class="book-tags">${categoryTags}${dropTagHTML}${plainTags}</div>`;

  const comment = `
    <div class="comment">
      <div class="comment-bar"></div>
      <p>${book.comment}</p>
    </div>`;

  const watermark = `<img class="watermark" src="${book.watermark}" style="width:${book.watermarkWidth};" />`;

  card.innerHTML = `${title}${stars}${meta}${tagSection}${comment}${watermark}`;
  return card;
}

function getVisibleBooks() {
  return isTitleSearchMode ? titleSearchResults : filteredBooks;
}

function renderBooks() {
  const list = document.getElementById("bookList");
  list.innerHTML = "";

  const visibleBooks = getVisibleBooks();
  const totalPages = Math.ceil(visibleBooks.length / booksPerPage);
  if (totalPages === 0) {
    list.innerHTML = `<p class="no-results">找不到符合書名的作品。</p>`;
    updatePageInfo();
    return;
  }

  const start = (currentPage - 1) * booksPerPage;
  const end = start + booksPerPage;
  const currentBooks = visibleBooks.slice(start, end);

  currentBooks.forEach(book => list.appendChild(createBookCard(book)));
  updatePageInfo();
}

function updatePageInfo() {
  const visibleBooks = getVisibleBooks();
  const info = document.getElementById("pageInfo");
  const totalPages = Math.ceil(visibleBooks.length / booksPerPage);
  info.textContent = `第 ${currentPage} 頁，共 ${totalPages} 頁`;

  document.getElementById("prevPage").disabled = currentPage <= 1 || totalPages === 0;
  document.getElementById("nextPage").disabled = currentPage >= totalPages || totalPages === 0;
}

function runTitleSearch() {
  const input = document.getElementById("title-search");
  const keyword = input.value.trim();

  if (!keyword) {
    clearTitleSearch();
    return;
  }

  // 只比對 title；從完整 bookData 搜尋，因此推文與棄文都會納入。
  titleSearchResults = bookData.filter(book =>
    String(book.title || "").toLocaleLowerCase().includes(keyword.toLocaleLowerCase())
  );

  isTitleSearchMode = true;
  currentPage = 1;
  document.getElementById("title-search-status").textContent =
    `找到 ${titleSearchResults.length} 本書`;
  renderBooks();
}

function clearTitleSearch() {
  const input = document.getElementById("title-search");
  if (input) input.value = "";

  isTitleSearchMode = false;
  titleSearchResults = [];
  currentPage = 1;
  document.getElementById("title-search-status").textContent = "";
  renderBooks();
}

document.getElementById("jumpBtn").addEventListener("click", () => {
  const input = document.getElementById("jumpInput").value;
  const targetPage = parseInt(input);
  const totalPages = Math.ceil(getVisibleBooks().length / booksPerPage);

  if (!isNaN(targetPage) && targetPage >= 1 && targetPage <= totalPages) {
    currentPage = targetPage;
    renderBooks();
  } else {
    alert("請輸入有效頁碼！");
  }
});

function renderTagFilters() {
  tagGroups.forEach((group, index) => {
    const rowId = `tag-row-${index + 1}`;
    let row = document.getElementById(rowId);

    // 若沒有預設 row，則動態建立（以支援新增分類）
    if (!row) {
      row = document.createElement("div");
      row.className = "tag-row";
      row.id = rowId;
      document.querySelector(".tag-filters").appendChild(row);
    }

    group.forEach(tag => {
      const select = document.createElement("select");
      select.setAttribute("data-tag", tag);
      select.classList.add(`filter-${tag}`);
      select.innerHTML = `<option value="">𖤐 ${tagDisplayNames[tag]}</option>`;
      const tagSet = new Set(bookData.flatMap(b => b[tag] || []));
      [...tagSet].forEach(val => {
        const opt = document.createElement("option");
        opt.value = val;
        opt.textContent = val;
        select.appendChild(opt);
      });
      select.addEventListener("change", () => {
        currentFilter[tag] = select.value;
        applyFilter();
      });
      row.appendChild(select);
    });
  });
}

function applyFilter() {
  filteredBooks = bookData.filter(book => {
    const tagMatch = tagCategories.every(tag =>
      !currentFilter[tag] || (book[tag] || []).includes(currentFilter[tag])
    );

    const ratingFilter = document.getElementById("rating-filter")?.value || "";
    const ratingMatch = !ratingFilter || book.stars.startsWith("★".repeat(ratingFilter));

    return tagMatch && ratingMatch;
  });

  if (!isTitleSearchMode) {
    currentPage = 1;
    renderBooks();
  }
}


// ===== 自訂下拉選單外觀層 =====
// 原生 select 保留作為資料與篩選狀態來源；自訂視窗只負責呈現及操作。
// 按「完成」時才把暫存值寫回原 select，並觸發原本 change/applyFilter。
let customPickerControls = [];
let customPickerActiveIndex = 0;
let customPickerDraft = new Map();
let customPickerOverlay = null;

function registerCustomPickerControls() {
  const selects = [
    document.getElementById("rating-filter"),
    ...document.querySelectorAll(".tag-filters select, .tag-row select")
  ].filter(Boolean);

  customPickerControls = selects.map((select, index) => {
    select.classList.add("native-select-source");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "custom-select-trigger";
    button.dataset.controlIndex = String(index);
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-expanded", "false");
    button.textContent = getSelectDisplayText(select);
    button.addEventListener("click", () => openCustomPicker(index));
    select.insertAdjacentElement("afterend", button);
    select._customTrigger = button;
    return select;
  });
}

function getSelectDisplayText(select, value = select.value) {
  const option = [...select.options].find(item => item.value === value);
  return option ? option.textContent.trim() : "";
}

function ensureCustomPickerOverlay() {
  if (customPickerOverlay) return customPickerOverlay;

  const overlay = document.createElement("div");
  overlay.className = "custom-picker-overlay";
  overlay.hidden = true;
  overlay.innerHTML = `
    <section class="custom-picker-dialog" role="dialog" aria-modal="true" aria-label="篩選選項">
      <div class="custom-picker-topbar">
        <button type="button" class="picker-nav picker-prev">上一步</button>
        <button type="button" class="picker-nav picker-next">下一步</button>
      </div>
      <button type="button" class="custom-picker-heading" role="radio" aria-checked="false"></button>
      <div class="custom-picker-options" role="radiogroup"></div>
      <div class="custom-picker-footer">
        <button type="button" class="picker-done">完成</button>
      </div>
    </section>`;

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeCustomPicker(false);
  });
  overlay.querySelector(".picker-prev").addEventListener("click", () => moveCustomPicker(-1));
  overlay.querySelector(".picker-next").addEventListener("click", () => moveCustomPicker(1));
  overlay.querySelector(".picker-done").addEventListener("click", () => closeCustomPicker(true));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && customPickerOverlay && !customPickerOverlay.hidden) {
      closeCustomPicker(false);
    }
  });

  document.body.appendChild(overlay);
  customPickerOverlay = overlay;
  return overlay;
}

function openCustomPicker(index) {
  if (!customPickerControls.length) return;
  customPickerDraft = new Map(customPickerControls.map(select => [select, select.value]));
  customPickerActiveIndex = index;
  const overlay = ensureCustomPickerOverlay();
  overlay.hidden = false;
  document.body.classList.add("picker-open");
  customPickerControls.forEach(select => select._customTrigger?.setAttribute("aria-expanded", "false"));
  customPickerControls[index]._customTrigger?.setAttribute("aria-expanded", "true");
  renderCustomPicker();
}

function moveCustomPicker(direction) {
  const count = customPickerControls.length;
  if (!count) return;
  customPickerControls[customPickerActiveIndex]._customTrigger?.setAttribute("aria-expanded", "false");
  customPickerActiveIndex = (customPickerActiveIndex + direction + count) % count;
  customPickerControls[customPickerActiveIndex]._customTrigger?.setAttribute("aria-expanded", "true");
  renderCustomPicker();
}

function renderCustomPicker() {
  const select = customPickerControls[customPickerActiveIndex];
  if (!select || !customPickerOverlay) return;

  const options = [...select.options];
  const placeholder = options[0];
  const heading = customPickerOverlay.querySelector(".custom-picker-heading");
  heading.textContent = placeholder?.textContent.trim() || "選擇項目";

  // The original first empty-value option is the category label/reset action.
  // Show it once as the heading; clicking it still clears this filter.
  const headingSelected = customPickerDraft.get(select) === (placeholder?.value ?? "");
  heading.setAttribute("aria-checked", String(headingSelected));
  heading.classList.toggle("is-selected", headingSelected);
  heading.onclick = () => {
    customPickerDraft.set(select, placeholder?.value ?? "");
    renderCustomPicker();
  };

  const list = customPickerOverlay.querySelector(".custom-picker-options");
  list.innerHTML = "";
  options.slice(1).forEach(option => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "custom-picker-option";
    row.setAttribute("role", "radio");
    const checked = customPickerDraft.get(select) === option.value;
    row.setAttribute("aria-checked", String(checked));
    if (checked) row.classList.add("is-selected");

    const text = document.createElement("span");
    text.className = "custom-picker-option-text";
    text.textContent = option.textContent.trim();

    const mark = document.createElement("span");
    mark.className = "custom-picker-radio";
    mark.setAttribute("aria-hidden", "true");
    row.append(text, mark);

    row.addEventListener("click", () => {
      customPickerDraft.set(select, option.value);
      renderCustomPicker();
    });
    list.appendChild(row);
  });

  customPickerOverlay.querySelector(".picker-prev").disabled = customPickerActiveIndex === 0;
  customPickerOverlay.querySelector(".picker-next").disabled =
    customPickerActiveIndex === customPickerControls.length - 1;
}

function closeCustomPicker(commit) {
  if (!customPickerOverlay || customPickerOverlay.hidden) return;

  if (commit) {
    customPickerControls.forEach(select => {
      const nextValue = customPickerDraft.get(select);
      if (nextValue !== undefined && select.value !== nextValue) {
        select.value = nextValue;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      }
      if (select._customTrigger) {
        select._customTrigger.textContent = getSelectDisplayText(select);
      }
    });
  }

  customPickerControls.forEach(select => select._customTrigger?.setAttribute("aria-expanded", "false"));
  customPickerOverlay.hidden = true;
  document.body.classList.remove("picker-open");
  customPickerDraft.clear();
}

document.addEventListener("DOMContentLoaded", () => {
  renderTagFilters();
  registerCustomPickerControls();

  const titleSearchInput = document.getElementById("title-search");
  document.getElementById("title-search-button")?.addEventListener("click", runTitleSearch);
  document.getElementById("title-search-clear")?.addEventListener("click", clearTitleSearch);
  titleSearchInput?.addEventListener("keydown", event => {
    if (event.key === "Enter") runTitleSearch();
  });

  document.getElementById("rating-filter")?.addEventListener("change", applyFilter);
  document.getElementById("prevPage").addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderBooks();
    }
  });
  document.getElementById("nextPage").addEventListener("click", () => {
    const totalPages = Math.ceil(getVisibleBooks().length / booksPerPage);
    if (currentPage < totalPages) {
      currentPage++;
      renderBooks();
    }
  });
  applyFilter();
});
