import { supabase } from './supabase.js';

const grid = document.getElementById('products-grid');
const filterContainer = document.getElementById('filters-container');

const modal = document.getElementById('product-modal');
const closeModalBtn = document.getElementById('close-modal');
const modalImg = document.getElementById('modal-img');
const modalTitle = document.getElementById('modal-title');
const modalBrand = document.getElementById('modal-brand');
const modalPrice = document.getElementById('modal-price');
const modalSpecs = document.getElementById('modal-specs');
const modalDesc = document.getElementById('modal-desc');

let allProducts = [];
let activeFilters = {};

async function init() {
  const { data, error } = await supabase.from('products').select('*');
  if (error) { grid.innerHTML = `<p class="loading">Ошибка: ${error.message}</p>`; return; }
  
  allProducts = data;
  renderFilters();
  renderProducts();
}

function renderFilters() {
  const brands = [...new Set(allProducts.map(p => p.brand).filter(Boolean))];
  const categories = [...new Set(allProducts.map(p => p.category).filter(Boolean))];

  filterContainer.innerHTML = `
    <div class="filter-group">
      <h4>Категории</h4>
      ${categories.map(c => `<button class="filter-btn" data-type="category" data-value="${c}">${c}</button>`).join('')}
    </div>
    <div class="filter-group">
      <h4>Бренды</h4>
      ${brands.map(b => `<button class="filter-btn" data-type="brand" data-value="${b}">${b}</button>`).join('')}
    </div>
  `;

  filterContainer.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const type = e.target.dataset.type;
      const value = e.target.dataset.value;
      
      if (activeFilters[type] === value) {
        delete activeFilters[type];
        e.target.classList.remove('active');
      } else {
        activeFilters[type] = value;
        filterContainer.querySelectorAll(`.filter-btn[data-type="${type}"]`).forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
      }
      renderProducts();
    });
  });
}

function renderProducts() {
  let filtered = allProducts;
  
  for (const [key, value] of Object.entries(activeFilters)) {
    filtered = filtered.filter(p => p[key] === value);
  }

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="loading">По вашему запросу ничего не найдено.</p>`;
    return;
  }

  grid.innerHTML = filtered.map(p => `
    <div class="product-card" data-id="${p.id}">
      <img src="${p.image_url ?? 'https://placehold.co/400x400?text=No+photo'}" alt="${p.name}" />
      <div class="info">
        <div class="name">${escapeHtml(p.name)}</div>
        ${p.brand ? `<div style="font-size:12px; color:#666; font-weight:700;">${p.brand}</div>` : ''}
        <div class="price">${p.price} ₽</div>
        <div class="qty">${p.quantity > 0 ? 'В наличии: ' + p.quantity : 'Нет в наличии'}</div>
      </div>
    </div>
  `).join('');

  grid.querySelectorAll('.product-card').forEach(card => {
    card.addEventListener('click', () => {
      const product = allProducts.find(p => p.id === card.dataset.id);
      openModal(product);
    });
  });
}

function openModal(product) {
  if (!product) return;

  modalImg.src = product.image_url ?? 'https://placehold.co/800x800?text=No+photo';
  modalTitle.textContent = product.name;
  modalBrand.textContent = product.brand ? `Бренд: ${product.brand}` : '';
  modalPrice.textContent = `${product.price} ₽`;
  modalDesc.textContent = product.description || 'Описание отсутствует.';

  const specs = [
    { label: 'Категория', value: product.category },
    { label: 'Тип питания', value: product.power_type },
    { label: 'Тип двигателя', value: product.motor_type },
    { label: 'Мощность', value: product.power_watts },
    { label: 'Параметры', value: product.key_param },
    { label: 'Тип инструмента', value: product.tool_type },
    { label: 'Материал', value: product.material },
    { label: 'Рукоятка', value: product.handle_material },
    { label: 'Особенности', value: product.features },
    { label: 'Для техники', value: product.compat_tech },
    { label: 'Тип запчасти', value: product.part_type },
    { label: 'Совместимость', value: product.compatibility },
    { label: 'Размеры', value: product.landing_size },
  ].filter(s => s.value);

  if (specs.length > 0) {
    modalSpecs.innerHTML = specs.map(s => `
      <div class="spec-item">
        <strong>${s.label}</strong>
        ${escapeHtml(s.value)}
      </div>
    `).join('');
    modalSpecs.style.display = 'grid';
  } else {
    modalSpecs.style.display = 'none';
  }

  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

closeModalBtn.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

init();
