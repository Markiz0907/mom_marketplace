import { supabase } from './supabase.js';

const loginSection = document.getElementById('login-section');
const adminSection = document.getElementById('admin-section');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const userEmail = document.getElementById('user-email');
const logoutBtn = document.getElementById('logout-btn');

const productForm = document.getElementById('product-form');
const formError = document.getElementById('form-error');
const submitBtn = document.getElementById('submit-btn');
const adminProducts = document.getElementById('admin-products');

const categorySelect = document.getElementById('p-category');
const dynamicFields = document.getElementById('dynamic-fields');

async function checkSession() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session) showAdmin(session.user.email);
  else showLogin();
}

function showAdmin(email) {
  loginSection.classList.add('hidden');
  adminSection.classList.remove('hidden');
  userEmail.textContent = email;
  loadAdminProducts();
}

function showLogin() {
  loginSection.classList.remove('hidden');
  adminSection.classList.add('hidden');
  productForm.reset();
  dynamicFields.innerHTML = '';
  document.getElementById('email').value = '';
  document.getElementById('password').value = '';
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.textContent = '';
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) { loginError.textContent = error.message; return; }
  showAdmin(data.user.email);
});

logoutBtn.addEventListener('click', async () => {
  await supabase.auth.signOut();
  showLogin();
});

const fieldTemplates = {
  "Электроинструмент": `
    <select id="p-power_type"><option value="">Тип питания</option><option value="Сетевой">Сетевой</option><option value="Аккумуляторный">Аккумуляторный</option><option value="Бензиновый">Бензиновый</option></select>
    <select id="p-motor_type"><option value="">Тип двигателя</option><option value="Щёточный">Щёточный</option><option value="Бесщёточный">Бесщёточный</option></select>
    <select id="p-power_watts"><option value="">Мощность</option><option value="до 1000 Вт">до 1000 Вт</option><option value="1000–2000 Вт">1000–2000 Вт</option><option value="свыше 2000 Вт">свыше 2000 Вт</option></select>
    <input type="text" id="p-key_param" placeholder="Ключевой параметр (диаметр диска, крутящий момент)" />
  `,
  "Ручной инструмент": `
    <input type="text" id="p-tool_type" placeholder="Тип (ключ, пассатижи, лопата)" />
    <input type="text" id="p-material" placeholder="Материал рабочей части (CrV, сталь)" />
    <input type="text" id="p-handle_material" placeholder="Материал рукоятки (дерево, фиберглас)" />
    <input type="text" id="p-features" placeholder="Особенности (диэлектрик, с черенком)" />
  `,
  "Запчасти и расходники": `
    <input type="text" id="p-compat_tech" placeholder="Для какой техники (бензопилы, УШМ)" />
    <input type="text" id="p-part_type" placeholder="Тип запчасти (диски, карбюратор)" />
    <input type="text" id="p-compatibility" placeholder="Совместимость (Stihl MS 180)" />
    <input type="text" id="p-landing_size" placeholder="Посадочные размеры (22.2 мм, 3/8)" />
  `
};

categorySelect.addEventListener('change', (e) => {
  dynamicFields.innerHTML = fieldTemplates[e.target.value] || '';
});

async function uploadImage(file) {
  const fileExt = file.name.split('.').pop();
  const fileName = `${crypto.randomUUID()}.${fileExt}`;
  const filePath = `${fileName}`;

  const { error } = await supabase.storage.from('product-images').upload(filePath, file);
  if (error) throw error;
  
  const { data } = supabase.storage.from('product-images').getPublicUrl(filePath);
  return data.publicUrl;
}

async function loadAdminProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) { adminProducts.innerHTML = `<p class="error">${error.message}</p>`; return; }
  if (!data.length) { adminProducts.innerHTML = `<p class="loading">Товаров пока нет.</p>`; return; }

  adminProducts.innerHTML = data.map(p => `
    <div class="admin-product">
      <img src="${p.image_url ?? 'https://placehold.co/80x80?text=—'}" alt="" />
      <div class="admin-product-info">
        <strong>${escapeHtml(p.name)}</strong>
        <span>${p.price} ₽ · Кол-во: ${p.quantity} · ${p.category || 'Без категории'}</span>
      </div>
      <button class="secondary" data-edit="${p.id}">Изменить</button>
      <button class="secondary danger" data-del="${p.id}">Удалить</button>
    </div>
  `).join('');

  adminProducts.querySelectorAll('[data-del]').forEach(btn => {
    btn.addEventListener('click', () => deleteProduct(btn.dataset.del));
  });
  adminProducts.querySelectorAll('[data-edit]').forEach(btn => {
    btn.addEventListener('click', () => editProduct(btn.dataset.edit));
  });
}

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.textContent = '';
  submitBtn.disabled = true;
  submitBtn.textContent = 'Добавляем...';

  const productData = {
    name: document.getElementById('p-name').value,
    price: parseFloat(document.getElementById('p-price').value),
    quantity: parseInt(document.getElementById('p-quantity').value, 10),
    description: document.getElementById('p-description').value,
    brand: document.getElementById('p-brand').value,
    category: categorySelect.value,
    
    power_type: document.getElementById('p-power_type')?.value || null,
    motor_type: document.getElementById('p-motor_type')?.value || null,
    power_watts: document.getElementById('p-power_watts')?.value || null,
    key_param: document.getElementById('p-key_param')?.value || null,
    tool_type: document.getElementById('p-tool_type')?.value || null,
    material: document.getElementById('p-material')?.value || null,
    handle_material: document.getElementById('p-handle_material')?.value || null,
    features: document.getElementById('p-features')?.value || null,
    compat_tech: document.getElementById('p-compat_tech')?.value || null,
    part_type: document.getElementById('p-part_type')?.value || null,
    compatibility: document.getElementById('p-compatibility')?.value || null,
    landing_size: document.getElementById('p-landing_size')?.value || null,
  };

  const file = document.getElementById('p-image').files[0];

  try {
    let image_url = null;
    if (file) image_url = await uploadImage(file);
    productData.image_url = image_url;

    const { error } = await supabase.from('products').insert([productData]);
    if (error) throw error;

    productForm.reset();
    dynamicFields.innerHTML = ''; 
    loadAdminProducts();
  } catch (err) {
    formError.textContent = err.message;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Добавить товар';
  }
});

async function deleteProduct(id) {
  if (!confirm('Вы уверены, что хотите удалить этот товар?')) return;
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) { alert(error.message); return; }
  loadAdminProducts();
}

async function editProduct(id) {
  const { data, error } = await supabase.from('products').select('*').eq('id', id).single();
  if (error) { alert(error.message); return; }
  
  const newName = prompt('Название товара:', data.name);
  if (newName === null) return;
  const newPrice = prompt('Цена (₽):', data.price);
  if (newPrice === null) return;
  const newQty = prompt('Количество:', data.quantity);
  if (newQty === null) return;

  const { error: updErr } = await supabase.from('products').update({
    name: newName, 
    price: parseFloat(newPrice), 
    quantity: parseInt(newQty, 10)
  }).eq('id', id);
  
  if (updErr) { alert(updErr.message); return; }
  loadAdminProducts();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

document.getElementById('email').value = '';
document.getElementById('password').value = '';
checkSession();
