/**
 * Комп'ютерний практикум №13: Односторінкові застосунки (SPA) та клієнтська маршрутизація
 * Варіант 2: Портфоліо фотографа/дизайнера
 * Маршрути: "/", "/works/:id", "/category/:category" (+ сторінка 404)
 */

const STORAGE_KEY = 'portfolioWorks';
const MIGRATED_KEY = 'portfolioMigrated';
const DB_NAME = 'PortfolioDB';
const DB_VERSION = 1;
const STORE_NAME = 'works';

const appContainer = document.querySelector('#app');
const storageErrorBox = document.querySelector('#storage-error');

const defaultWorks = [
  {
    id: 1,
    title: 'Портретна фотосесія «Місто в об’єктиві»',
    imageUrl: 'https://picsum.photos/400/250?random=1',
    category: 'Фото',
    description: 'Серія вуличних портретів з акцентом на природне денне світло.'
  },
  {
    id: 2,
    title: 'Фірмовий стиль для кав’ярні «Espresso Hub»',
    imageUrl: 'https://picsum.photos/400/250?random=2',
    category: 'Дизайн',
    description: 'Комплексний дизайн айдентики: логотип, палітра та поліграфія.'
  }
];


function showStorageError(message) {
  if (!storageErrorBox) return;
  if (message) {
    storageErrorBox.textContent = message;
    storageErrorBox.classList.remove('hidden');
  } else {
    storageErrorBox.textContent = '';
    storageErrorBox.classList.add('hidden');
  }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.error('Пошкоджені дані в localStorage:', error);
    return [];
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error('IndexedDB не підтримується вашим браузером.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = event => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveWork(work) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(work);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllWorks() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const request = tx.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function deleteWork(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function migrateFromLocalStorage() {
  const isMigrated = localStorage.getItem(MIGRATED_KEY) === 'true';
  if (isMigrated) return;

  const existingInDB = await getAllWorks();
  if (existingInDB.length === 0) {
    const localWorks = loadFromLocalStorage();
    const initialData = localWorks.length > 0 ? localWorks : defaultWorks;

    for (const work of initialData) {
      await saveWork(work);
    }
  }

  localStorage.setItem(MIGRATED_KEY, 'true');
}

function triggerCardsAnimation(galleryContainer) {
  const cards = galleryContainer.querySelectorAll('.card');
  cards.forEach((card, index) => {
    card.classList.remove('card--animate');
    void card.offsetWidth;
    card.style.animationDelay = `${index * 0.15}s`;
    card.classList.add('card--animate');
  });
}

function renderWorksList(galleryContainer, list) {
  galleryContainer.innerHTML = '';

  if (list.length === 0) {
    galleryContainer.innerHTML = '<p>У цій категорії поки немає робіт.</p>';
    return;
  }

  list.forEach((work, index) => {
    const card = document.createElement('article');
    card.classList.add('card', 'card--animate');
    card.dataset.category = work.category;
    card.style.animationDelay = `${index * 0.15}s`;

    const mediaWrapper = document.createElement('div');
    mediaWrapper.classList.add('card-media');

    const img = document.createElement('img');
    img.src = work.imageUrl;
    img.alt = work.title;
    mediaWrapper.append(img);

    const body = document.createElement('div');
    body.classList.add('card-body');

    const title = document.createElement('h3');
    title.textContent = work.title;

    const category = document.createElement('p');
    category.innerHTML = `<strong>Категорія:</strong> ${work.category}`;

    const desc = document.createElement('p');
    desc.textContent = work.description;

    const actions = document.createElement('div');
    actions.classList.add('card-actions');

    const detailLink = document.createElement('a');
    detailLink.href = `#/works/${work.id}`;
    detailLink.setAttribute('data-link', '');
    detailLink.classList.add('card-detail-link');
    detailLink.textContent = 'Детальніше';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.textContent = 'Видалити';
    deleteBtn.addEventListener('click', async () => {
      try {
        await deleteWork(work.id);
        await renderCurrentRoute();
      } catch (error) {
        console.error('Помилка видалення з IndexedDB:', error);
        showStorageError('Не вдалося видалити роботу з бази даних.');
      }
    });

    actions.append(detailLink, deleteBtn);
    body.append(title, category, desc, actions);
    card.append(mediaWrapper, body);
    galleryContainer.append(card);
  });
}

async function renderPortfolioPage(selectedCategory = null) {
  const allWorks = await getAllWorks();
  const displayedWorks = selectedCategory
    ? allWorks.filter(work => work.category.toLowerCase() === selectedCategory.toLowerCase())
    : allWorks;

  const headingText = selectedCategory ? `Роботи — категорія «${selectedCategory}»` : 'Роботи';

  appContainer.innerHTML = `
    <div class="layout-wrapper">
      <div class="content">
        ${
          !selectedCategory
            ? `
          <section id="about">
            <h2>Про мене</h2>
            <p>Вітаю! Я фотограф та графічний дизайнер. Займаюся репортажною, портретною зйомкою та розробкою візуального стилю для сучасних брендів.</p>
          </section>
        `
            : `<a href="#/" data-link class="back-link">← До всіх робіт</a>`
        }

        <section id="works">
          <h2>${headingText}</h2>
          <p id="projects-count">Показано проєктів: ${displayedWorks.length} (усього в портфоліо: ${allWorks.length})</p>

          <div class="filter-controls">
            <label for="category-filter">Фільтрувати роботи:</label>
            <select id="category-filter">
              <option value="all" ${!selectedCategory ? 'selected' : ''}>Усі</option>
              <option value="Фото" ${selectedCategory === 'Фото' ? 'selected' : ''}>Фото</option>
              <option value="Дизайн" ${selectedCategory === 'Дизайн' ? 'selected' : ''}>Дизайн</option>
            </select>

            <div class="animation-controls">
              <button type="button" id="replay-anim-btn">Повторити появу</button>
              <button type="button" id="toggle-anim-btn">Пауза анімації</button>
            </div>
          </div>

          <div class="cards" id="gallery"></div>

          <div class="add-project-block">
            <h3>Додати нову роботу до портфоліо</h3>
            <form id="add-project-form">
              <div>
                <label for="project-title">Назва роботи:</label>
                <input type="text" id="project-title" name="title" required placeholder="Наприклад, Брендинг кав'ярні">
              </div>

              <div>
                <label for="project-category">Категорія:</label>
                <select id="project-category" name="category" required>
                  <option value="Дизайн" ${selectedCategory === 'Дизайн' ? 'selected' : ''}>Дизайн</option>
                  <option value="Фото" ${selectedCategory === 'Фото' ? 'selected' : ''}>Фото</option>
                </select>
              </div>

              <div>
                <label for="project-image">URL зображення (необов'язково):</label>
                <input type="url" id="project-image" name="imageUrl" placeholder="https://picsum.photos/400/250">
              </div>

              <div>
                <label for="project-description">Опис роботи:</label>
                <textarea id="project-description" name="description" rows="2" required placeholder="Короткий опис проєкту..."></textarea>
              </div>

              <button type="submit">Додати проєкт</button>
            </form>
          </div>
        </section>
      </div>

      <aside>
        <h2>Навички та інструменти</h2>
        <ul>
          <li>Adobe Photoshop / Lightroom</li>
          <li>Figma & UI-дизайн</li>
          <li>Студійне та природне світло</li>
          <li>Колористика й ретуш</li>
        </ul>
      </aside>
    </div>
  `;

  const galleryContainer = document.querySelector('#gallery');
  const categoryFilter = document.querySelector('#category-filter');
  const replayAnimBtn = document.querySelector('#replay-anim-btn');
  const toggleAnimBtn = document.querySelector('#toggle-anim-btn');
  const addProjectForm = document.querySelector('#add-project-form');

  renderWorksList(galleryContainer, displayedWorks);

  categoryFilter.addEventListener('change', () => {
    const value = categoryFilter.value;
    navigate(value === 'all' ? '/' : `/category/${value}`);
  });

  replayAnimBtn.addEventListener('click', () => {
    triggerCardsAnimation(galleryContainer);
  });

  toggleAnimBtn.addEventListener('click', () => {
    const isPaused = galleryContainer.classList.toggle('animations-paused');
    toggleAnimBtn.textContent = isPaused ? 'Продовжити анімацію' : 'Пауза анімації';
  });

  addProjectForm.addEventListener('submit', async event => {
    event.preventDefault();

    const title = document.querySelector('#project-title').value.trim();
    const category = document.querySelector('#project-category').value;
    const imageInput = document.querySelector('#project-image').value.trim();
    const description = document.querySelector('#project-description').value.trim();

    const newWork = {
      id: Date.now(),
      title,
      imageUrl: imageInput || `https://picsum.photos/400/250?random=${Date.now()}`,
      category,
      description
    };

    try {
      await saveWork(newWork);
      await renderCurrentRoute();
    } catch (error) {
      console.error('Помилка збереження в IndexedDB:', error);
      showStorageError('Не вдалося зберегти роботу в базу даних.');
    }
  });
}

async function renderHome() {
  await renderPortfolioPage(null);
}

async function renderCategory({ category }) {
  await renderPortfolioPage(category);
}

async function renderWorkDetail({ id }) {
  const allWorks = await getAllWorks();
  const work = allWorks.find(item => String(item.id) === String(id));

  if (!work) {
    renderNotFound(`Роботу з ID «${id}» не знайдено у сховищі.`);
    return;
  }

  appContainer.innerHTML = `
    <article class="work-detail card--animate">
      <a href="#/" data-link class="back-link">← Повернутися до галереї</a>
      <h2>${work.title}</h2>
      <p class="work-detail__category">
        <strong>Категорія:</strong>
        <a href="#/category/${work.category}" data-link>${work.category}</a>
      </p>
      <img class="work-detail__img" src="${work.imageUrl}" alt="${work.title}">
      <p class="work-detail__desc">${work.description}</p>
    </article>
  `;
}

function renderNotFound(customMessage) {
  appContainer.innerHTML = `
    <section class="not-found">
      <h2>404 — Сторінку не знайдено</h2>
      <p>${customMessage || 'Запитаний маршрут не існує у цьому застосунку.'}</p>
      <a href="#/" data-link class="card-detail-link">Повернутися на головну</a>
    </section>
  `;
}

const routes = [
  { path: '/', view: renderHome },
  { path: '/works/:id', view: renderWorkDetail },
  { path: '/category/:category', view: renderCategory }
];

function matchRoute(path) {
  const pathParts = path.split('/').filter(Boolean);

  for (const route of routes) {
    const routeParts = route.path.split('/').filter(Boolean);
    if (routeParts.length !== pathParts.length) continue;

    const params = {};
    const isMatch = routeParts.every((part, index) => {
      if (part.startsWith(':')) {
        params[part.slice(1)] = pathParts[index];
        return true;
      }
      return part === pathParts[index];
    });

    if (isMatch) return { view: route.view, params };
  }

  return null;
}

function getCurrentPath() {
  const rawHash = location.hash.slice(1) || '/';
  try {
    return decodeURIComponent(rawHash);
  } catch {
    return rawHash;
  }
}

function updateActiveNav(currentPath) {
  document.querySelectorAll('header nav a[data-link]').forEach(link => {
    const href = link.getAttribute('href').slice(1) || '/';
    link.classList.toggle('nav-link--active', href === currentPath);
  });
}

function navigate(path) {
  const targetHash = path.startsWith('#') ? path : `#${path}`;
  if (location.hash === targetHash) {
    renderCurrentRoute();
  } else {
    location.hash = targetHash;
  }
}

async function renderCurrentRoute() {
  const currentPath = getCurrentPath();
  updateActiveNav(currentPath);

  const matched = matchRoute(currentPath);
  try {
    if (matched) {
      await matched.view(matched.params);
    } else {
      renderNotFound();
    }
  } catch (error) {
    console.error('Помилка рендеру маршруту:', error);
    showStorageError('Не вдалося завантажити дані зі сховища IndexedDB.');
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-link]');
  if (!link) return;

  event.preventDefault();
  navigate(link.getAttribute('href'));
});

window.addEventListener('hashchange', renderCurrentRoute);

async function initApp() {
  try {
    showStorageError(null);
    await migrateFromLocalStorage();
    await renderCurrentRoute();
  } catch (error) {
    console.error('Помилка відкриття IndexedDB:', error);
    showStorageError('Не вдалося відкрити локальну базу даних IndexedDB. Можливо, увімкнено приватний режим браузера.');
  }
}

initApp();