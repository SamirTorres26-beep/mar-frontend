let productos = [];
let categoriasSet = new Set();

// Cargar productos al iniciar
async function cargarProductos() {
    const grid = document.getElementById('productosGrid');
    grid.innerHTML = '<div>Cargando productos...</div>';
    
    productos = await obtenerProductos();
    
    if (productos.length === 0) {
        grid.innerHTML = '<div>No hay productos disponibles</div>';
        return;
    }
    
    // Extraer categorías únicas
    productos.forEach(p => categoriasSet.add(p.categoria));
    cargarCategorias();
    mostrarProductos(productos);
}

function cargarCategorias() {
    const container = document.getElementById('categorias');
    const categorias = ['todos', ...Array.from(categoriasSet)];
    
    container.innerHTML = categorias.map(cat => 
        `<button class="categoria-btn ${cat === 'todos' ? 'active' : ''}" data-categoria="${cat}">
            ${cat === 'todos' ? '🍰 Todos' : cat.charAt(0).toUpperCase() + cat.slice(1)}
         </button>`
    ).join('');
    
    // Eventos de categorías
    document.querySelectorAll('.categoria-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.categoria-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const categoria = btn.dataset.categoria;
            if (categoria === 'todos') {
                mostrarProductos(productos);
            } else {
                mostrarProductos(productos.filter(p => p.categoria === categoria));
            }
        });
    });
}

function mostrarProductos(productosFiltrados) {
    const grid = document.getElementById('productosGrid');
    const busqueda = document.getElementById('buscador').value.toLowerCase();
    
    let filtrados = productosFiltrados.filter(p => 
        p.nombre.toLowerCase().includes(busqueda) || 
        p.descripcion.toLowerCase().includes(busqueda)
    );
    
    if (filtrados.length === 0) {
        grid.innerHTML = '<div>No se encontraron productos</div>';
        return;
    }
    
    grid.innerHTML = filtrados.map(p => `
        <div class="producto-card" data-id="${p.id}">
            <div class="producto-imagen">
                ${p.imagen_url ? `<img src="${p.imagen_url}" style="width:100%;height:100%;object-fit:cover;">` : '🍰'}
            </div>
            <div class="producto-info">
                <div class="producto-nombre">
                    ${p.nombre}
                    ${p.es_temporada ? '<span class="etiqueta-temporada">🎄 Temporada</span>' : ''}
                </div>
                <div class="producto-precio">$${p.precio}</div>
                <div class="producto-descripcion">${p.descripcion || ''}</div>
                ${p.tiempo_anticipacion ? `<div class="producto-tiempo">⏰ ${p.tiempo_anticipacion}</div>` : ''}
                ${p.variantes ? `
                    <select class="variantes-select" data-id="${p.id}">
                        <option value="">Sin extra</option>
                        ${p.variantes.split(',').map(v => `<option value="${v}">+ ${v}</option>`).join('')}
                    </select>
                ` : ''}
                <div class="cantidad-control">
                    <button class="restar" data-id="${p.id}">-</button>
                    <span id="cantidad-${p.id}">1</span>
                    <button class="sumar" data-id="${p.id}">+</button>
                </div>
                <button class="agregar-btn" data-id="${p.id}" data-nombre="${p.nombre}" data-precio="${p.precio}">
                    🛒 Agregar al carrito
                </button>
            </div>
        </div>
    `).join('');
    
    // Eventos de cantidad y agregar
    document.querySelectorAll('.restar').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.dataset.id;
            const span = document.getElementById(`cantidad-${id}`);
            let val = parseInt(span.innerText);
            if (val > 1) span.innerText = val - 1;
        });
    });
    
    document.querySelectorAll('.sumar').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.dataset.id;
            const span = document.getElementById(`cantidad-${id}`);
            let val = parseInt(span.innerText);
            span.innerText = val + 1;
        });
    });
    
    document.querySelectorAll('.agregar-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = btn.dataset.id;
            const nombre = btn.dataset.nombre;
            const precio = parseFloat(btn.dataset.precio);
            const cantidad = parseInt(document.getElementById(`cantidad-${id}`).innerText);
            const varianteSelect = document.querySelector(`.variantes-select[data-id="${id}"]`);
            const variante = varianteSelect ? varianteSelect.value : '';
            
            agregarAlCarrito({ id, nombre, precio, cantidad, variante });
        });
    });
}

function agregarAlCarrito(producto) {
    const existente = carrito.find(p => p.id === producto.id && p.variante === producto.variante);
    if (existente) {
        existente.cantidad += producto.cantidad;
    } else {
        carrito.push({ ...producto });
    }
    guardarCarrito();
    actualizarCarritoUI();
}

function actualizarCarritoUI() {
    const count = carrito.reduce((sum, p) => sum + p.cantidad, 0);
    document.getElementById('carritoCount').innerText = count;
    
    const container = document.getElementById('carritoItems');
    if (carrito.length === 0) {
        container.innerHTML = '<p>No hay productos en el carrito</p>';
        document.getElementById('totalCarrito').innerText = '0';
        return;
    }
    
    container.innerHTML = carrito.map((p, idx) => `
        <div class="carrito-item">
            <div>
                <strong>${p.nombre}</strong> ${p.variante ? `(${p.variante})` : ''}<br>
                x${p.cantidad} - $${p.precio * p.cantidad}
            </div>
            <button class="eliminar-item" data-index="${idx}">🗑️</button>
        </div>
    `).join('');
    
    const total = carrito.reduce((sum, p) => sum + (p.precio * p.cantidad), 0);
    document.getElementById('totalCarrito').innerText = total;
    
    document.querySelectorAll('.eliminar-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(btn.dataset.index);
            carrito.splice(idx, 1);
            guardarCarrito();
            actualizarCarritoUI();
        });
    });
}

// Calcular hora mínima (3 horas desde ahora)
function getMinDateTime() {
    const now = new Date();
    now.setHours(now.getHours() + 3);
    return now.toISOString().slice(0, 16);
}

// Eventos del carrito
document.getElementById('abrirCarritoBtn').addEventListener('click', () => {
    document.getElementById('carritoSidebar').classList.add('open');
    document.getElementById('carritoOverlay').style.display = 'block';
});

function cerrarCarrito() {
    document.getElementById('carritoSidebar').classList.remove('open');
    document.getElementById('carritoOverlay').style.display = 'none';
}

document.getElementById('cerrarCarritoBtn').addEventListener('click', cerrarCarrito);
document.getElementById('carritoOverlay').addEventListener('click', cerrarCarrito);

document.getElementById('procederPagoBtn').addEventListener('click', () => {
    if (carrito.length === 0) {
        alert('Agrega productos al carrito primero');
        return;
    }
    document.getElementById('pedidoModal').style.display = 'flex';
    document.getElementById('horaRecoger').min = getMinDateTime();
    
    const total = carrito.reduce((sum, p) => sum + (p.precio * p.cantidad), 0);
    const necesitaAnticipo = total > 300;
    const anticipo = necesitaAnticipo ? total * 0.1 : 0;
    
    document.getElementById('mensajeAnticipo').innerHTML = necesitaAnticipo 
        ? `⚠️ Tu pedido supera los $300. Necesitas pagar un anticipo del 10% ($${anticipo}) para confirmar. Te daremos instrucciones después de enviar.`
        : '✅ Pedido menor a $300. Puedes pagar al recoger.';
});

document.getElementById('cerrarModalBtn').addEventListener('click', () => {
    document.getElementById('pedidoModal').style.display = 'none';
});

document.getElementById('pedidoFormulario').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const total = carrito.reduce((sum, p) => sum + (p.precio * p.cantidad), 0);
    const necesitaAnticipo = total > 300;
    
    const pedidoData = {
        cliente_nombre: document.getElementById('clienteNombre').value,
        cliente_telefono: document.getElementById('clienteTelefono').value,
        hora_recoger: document.getElementById('horaRecoger').value,
        notas: document.getElementById('notas').value,
        productos: carrito.map(p => ({
            id: p.id,
            nombre: p.nombre,
            variante: p.variante,
            cantidad: p.cantidad,
            precio_unitario: p.precio
        })),
        anticipo_pagado: false
    };
    
    const resultado = await crearPedido(pedidoData);
    
    if (resultado.success) {
        alert(resultado.mensaje);
        carrito = [];
        guardarCarrito();
        actualizarCarritoUI();
        document.getElementById('pedidoModal').style.display = 'none';
        cerrarCarrito();
        document.getElementById('pedidoFormulario').reset();
    } else {
        alert('Error al crear pedido: ' + resultado.error);
    }
});

// Buscador
document.getElementById('buscador').addEventListener('input', () => {
    const activeBtn = document.querySelector('.categoria-btn.active');
    const categoria = activeBtn.dataset.categoria;
    if (categoria === 'todos') {
        mostrarProductos(productos);
    } else {
        mostrarProductos(productos.filter(p => p.categoria === categoria));
    }
});

// Iniciar
cargarProductos();
actualizarCarritoUI();