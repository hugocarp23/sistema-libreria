// Global state for simple cart
let cart = [];
let allProducts = [];

// --- COMMON FUNCTIONS ---
function formatPrice(price) {
    return `Bs ${parseFloat(price).toFixed(2)}`;
}

// --- DASHBOARD / POS LOGIC ---
async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        allProducts = await response.json();
        renderProducts(allProducts);
    } catch (error) {
        console.error('Error cargando productos:', error);
    }
}

function renderProducts(products) {
    const grid = document.getElementById('productGrid');
    if (!grid) return;

    if (products.length === 0) {
        grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; padding: 3rem;">No hay productos disponibles. Agrega algunos en la pestaña Inventario.</p>';
        return;
    }

    grid.innerHTML = products.map(p => `
        <div class="glass card">
            <img src="${p.image_url || 'https://images.unsplash.com/photo-1583484963886-cfe2bef3747b?q=80&w=400&auto=format&fit=crop'}" class="product-image" alt="${p.name}">
            <h3>${p.name}</h3>
            <p style="color: var(--text-muted); font-size: 0.9rem;">${p.category || 'General'}</p>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem;">
                <span style="font-weight: 700; color: var(--secondary-color);">${formatPrice(p.price)}</span>
                <span style="font-size: 0.8rem; color: ${p.stock < 5 ? '#f87171' : 'var(--text-muted)'};">Stock: ${p.stock}</span>
            </div>
            <button class="btn btn-outline" style="width: 100%; margin-top: 1rem;" 
                onclick="addToCart(${p.id})" ${p.stock <= 0 ? 'disabled' : ''}>
                ${p.stock <= 0 ? 'Agotado' : 'Añadir al Carrito'}
            </button>
        </div>
    `).join('');
}

// Search functionality
if (document.getElementById('productSearch')) {
    document.getElementById('productSearch').addEventListener('input', (e) => {
        const term = e.target.value.toLowerCase();
        const filtered = allProducts.filter(p => 
            p.name.toLowerCase().includes(term) || 
            (p.category && p.category.toLowerCase().includes(term))
        );
        renderProducts(filtered);
    });
}

function addToCart(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product || product.stock <= 0) return;

    const existing = cart.find(item => item.product_id === productId);
    if (existing) {
        if (existing.quantity < product.stock) {
            existing.quantity++;
        } else {
            alert('No hay más stock disponible');
        }
    } else {
        cart.push({
            product_id: product.id,
            name: product.name,
            unit_price: product.price,
            quantity: 1
        });
    }
    updateCartUI();
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.product_id !== productId);
    updateCartUI();
}

function updateCartUI() {
    const cartList = document.getElementById('cartItems');
    const totalEl = document.getElementById('cartTotal');
    if (!cartList) return;

    if (cart.length === 0) {
        cartList.innerHTML = '<p style="text-align: center; color: var(--text-muted); margin-top: 2rem;">El carrito está vacío</p>';
        totalEl.textContent = 'Bs 0.00';
        return;
    }

    cartList.innerHTML = cart.map(item => `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--glass-border); padding-bottom: 0.5rem;">
            <div>
                <p style="font-weight: 500;">${item.name}</p>
                <p style="font-size: 0.8rem; color: var(--text-muted);">${item.quantity} x ${formatPrice(item.unit_price)}</p>
            </div>
            <button onclick="removeFromCart(${item.product_id})" style="background: none; border: none; color: #f87171; cursor: pointer;">✕</button>
        </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
    totalEl.textContent = formatPrice(total);
}

// --- SESSION MANAGEMENT ---
function logout() {
    localStorage.clear();
    window.location.href = 'login.html';
}

// Attach logout to any logout button
document.addEventListener('click', (e) => {
    if (e.target.id === 'logoutBtn' || e.target.closest('#logoutBtn')) {
        e.preventDefault();
        logout();
    }
});

// Check-out logic
if (document.getElementById('checkoutBtn')) {
    document.getElementById('checkoutBtn').addEventListener('click', async () => {
        if (cart.length === 0) return;

        let userId = localStorage.getItem('userId');
        console.log('DEBUG: userId recuperado del storage:', userId);

        if (!userId || userId === 'null' || userId === 'undefined') {
            console.error('UserId no encontrado en localStorage');
            alert('Sesión inválida o expirada. Por favor, inicia sesión nuevamente.');
            logout();
            return;
        }

        const total = cart.reduce((sum, item) => sum + (item.unit_price * item.quantity), 0);
        const saleData = {
            user_id: parseInt(userId),
            items: cart,
            total_amount: total
        };

        console.log('DEBUG: Enviando datos de venta:', JSON.stringify(saleData));

        try {
            const resp = await fetch('/api/sales', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(saleData)
            });

            const result = await resp.json();

            if (resp.ok) {
                alert('Venta realizada con éxito');
                cart = [];
                updateCartUI();
                loadProducts();
            } else {
                console.error('Error del servidor:', result);
                alert('Error al realizar la venta: ' + (result.error || 'Error desconocido'));
            }
        } catch (error) {
            console.error('Error de conexión:', error);
            alert('Error de conexión con el servidor');
        }
    });
}

// --- INVENTORY LOGIC ---
async function loadInventory() {
    const table = document.getElementById('inventoryTable');
    if (!table) return;

    const response = await fetch('/api/products');
    const products = await response.json();

    table.innerHTML = products.map((p, index) => `
        <tr style="border-bottom: 1px solid var(--glass-border);">
            <td style="padding: 1rem;">${index + 1}</td>
            <td style="padding: 1rem;">
                <div style="display: flex; align-items: center; gap: 1rem;">
                    <img src="${p.image_url || 'https://via.placeholder.com/40'}" style="width: 30px; height: 30px; border-radius: 4px;">
                    ${p.name}
                </div>
            </td>
            <td style="padding: 1rem;">${p.category || '-'}</td>
            <td style="padding: 1rem;">${formatPrice(p.price)}</td>
            <td style="padding: 1rem;">
                <span style="padding: 0.2rem 0.5rem; border-radius: 4px; background: ${p.stock < 5 ? 'rgba(239, 68, 68, 0.2)' : 'rgba(16, 185, 129, 0.2)'};">
                    ${p.stock}
                </span>
            </td>
            <td style="padding: 1rem;">
                <button class="btn btn-outline" style="padding: 0.3rem 0.75rem;" onclick="editProduct(${p.id})">Editar</button>
                <button class="btn btn-outline" style="padding: 0.3rem 0.75rem; border-color: #ef4444; color: #ef4444;" onclick="deleteProduct(${p.id})">Borrar</button>
            </td>
        </tr>
    `).join('');
    
    // Almacenar para edición rápida
    allProducts = products;
}

function editProduct(id) {
    const p = allProducts.find(product => product.id === id);
    if (!p) return;
    
    document.getElementById('productId').value = p.id;
    document.getElementById('name').value = p.name;
    document.getElementById('price').value = p.price;
    document.getElementById('stock').value = p.stock;
    document.getElementById('category').value = p.category;
    document.getElementById('image_url').value = p.image_url;
    document.getElementById('modalTitle').textContent = 'Editar Producto';
    document.getElementById('productModal').style.display = 'block';
}

async function deleteProduct(id) {
    if (!confirm('¿Seguro que deseas eliminar este producto?')) return;
    
    const resp = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (resp.ok) loadInventory();
}

// --- REPORTS LOGIC ---
async function loadReports() {
    const table = document.getElementById('reportsTable');
    if (!table) return;

    const response = await fetch('/api/reports');
    const data = await response.json();

    // Update Stats
    document.getElementById('statTotalSales').textContent = formatPrice(data.stats.total_sales || 0);
    document.getElementById('statTotalOrders').textContent = data.stats.total_orders || 0;
    document.getElementById('statLowStock').textContent = data.stats.low_stock_product || 'Ninguno';

    console.log('DEBUG: Datos de reportes recibidos:', data);

    // Update Table
    table.innerHTML = data.sales.map((s, index) => `
        <tr style="border-bottom: 1px solid var(--glass-border);">
            <td style="padding: 1rem;">${index + 1}</td>
            <td style="padding: 1rem;">${s.seller || 'Administrador'}</td>
            <td style="padding: 1rem; font-size: 0.85rem; max-width: 300px;">${s.products_detail || 'Venta general'}</td>
            <td style="padding: 1rem;">${new Date(s.sale_date).toLocaleDateString()}</td>
            <td style="padding: 1rem; font-weight: 600; color: var(--secondary-color);">${formatPrice(s.total_amount)}</td>
        </tr>
    `).join('');
}
