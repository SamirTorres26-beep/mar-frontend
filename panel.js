let pedidos = [];
let usuarioActual = null;
let filtroActual = 'todos';

// Elementos del DOM
const loginSection = document.getElementById('loginSection');
const panelSection = document.getElementById('panelSection');

// Login
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    const resultado = await login(email, password);
    
    if (resultado.success) {
        usuarioActual = resultado.usuario;
        loginSection.style.display = 'none';
        panelSection.style.display = 'block';
        cargarPedidos();
        // Actualizar cada 30 segundos
        setInterval(cargarPedidos, 30000);
    } else {
        alert('Error de login: ' + (resultado.error || 'Credenciales incorrectas'));
    }
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
    usuarioActual = null;
    loginSection.style.display = 'block';
    panelSection.style.display = 'none';
    document.getElementById('loginForm').reset();
});

// Cargar pedidos
async function cargarPedidos() {
    try {
        pedidos = await obtenerPedidos();
        actualizarEstadisticas();
        renderizarPedidos();
    } catch (error) {
        console.error('Error al cargar pedidos:', error);
    }
}

function actualizarEstadisticas() {
    const stats = {
        pendiente: pedidos.filter(p => p.estado === 'pendiente').length,
        confirmado: pedidos.filter(p => p.estado === 'confirmado').length,
        preparacion: pedidos.filter(p => p.estado === 'preparacion').length,
        listo: pedidos.filter(p => p.estado === 'listo').length,
        entregado: pedidos.filter(p => p.estado === 'entregado').length,
        totalHoy: pedidos.filter(p => {
            const hoy = new Date().toDateString();
            return new Date(p.creado_en).toDateString() === hoy;
        }).length
    };
    
    document.getElementById('estadisticas').innerHTML = `
        <div class="estadistica-card"><h3>${stats.pendiente}</h3><p>⏳ Pendientes</p></div>
        <div class="estadistica-card"><h3>${stats.confirmado}</h3><p>✅ Confirmados</p></div>
        <div class="estadistica-card"><h3>${stats.preparacion}</h3><p>🍳 En preparación</p></div>
        <div class="estadistica-card"><h3>${stats.listo}</h3><p>🎁 Listos</p></div>
        <div class="estadistica-card"><h3>${stats.totalHoy}</h3><p>📅 Pedidos hoy</p></div>
    `;
}

function renderizarPedidos() {
    let filtrados = pedidos;
    if (filtroActual !== 'todos') {
        filtrados = pedidos.filter(p => p.estado === filtroActual);
    }
    
    const tbody = document.getElementById('pedidosBody');
    
    if (filtrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9">No hay pedidos</td></tr>';
        return;
    }
    
    tbody.innerHTML = filtrados.map(pedido => `
        <tr>
            <td><strong>${pedido.folio}</strong></td>
            <td>${pedido.cliente_nombre}</td>
            <td>${pedido.cliente_telefono}</td>
            <td>
                ${pedido.detalles ? pedido.detalles.map(d => 
                    `${d.cantidad}x ${d.producto_nombre}${d.variante_elegida ? ` (${d.variante_elegida})` : ''}`
                ).join('<br>') : 'Cargando...'}
            </td>
            <td>$${pedido.total}</td>
            <td>${new Date(pedido.hora_recoger).toLocaleString()}</td>
            <td>
                ${pedido.anticipo_requerido ? 
                    `$${pedido.monto_anticipo}<br>
                    ${pedido.anticipo_pagado ? 
                        '<span style="color:green;">✅ Pagado</span>' : 
                        '<span style="color:red;">⚠️ Pendiente</span>'}
                    ${pedido.comprobante_url ? 
                        `<br><a href="#" onclick="verComprobante('${pedido.comprobante_url}')">Ver comprobante</a>` : ''}`
                    : 'No requerido'}
            </td>
            <td>
                <span class="estado-badge estado-${pedido.estado}">
                    ${getEstadoTexto(pedido.estado)}
                </span>
            </td>
            <td>
                <select onchange="cambiarEstado(${pedido.id}, this.value)" class="btn-estado">
                    <option value="pendiente" ${pedido.estado === 'pendiente' ? 'selected' : ''}>⏳ Pendiente</option>
                    <option value="confirmado" ${pedido.estado === 'confirmado' ? 'selected' : ''}>✅ Confirmado</option>
                    <option value="preparacion" ${pedido.estado === 'preparacion' ? 'selected' : ''}>🍳 Preparación</option>
                    <option value="listo" ${pedido.estado === 'listo' ? 'selected' : ''}>🎁 Listo</option>
                    <option value="entregado" ${pedido.estado === 'entregado' ? 'selected' : ''}>📦 Entregado</option>
                    <option value="cancelado" ${pedido.estado === 'cancelado' ? 'selected' : ''}>❌ Cancelado</option>
                </select>
                <button class="btn-estado btn-whatsapp" onclick="enviarWhatsApp('${pedido.cliente_telefono}', '${pedido.folio}')">
                    💬 WhatsApp
                </button>
            </td>
        </tr>
    `).join('');
}

function getEstadoTexto(estado) {
    const estados = {
        pendiente: 'Pendiente',
        confirmado: 'Confirmado',
        preparacion: 'En preparación',
        listo: 'Listo',
        entregado: 'Entregado',
        cancelado: 'Cancelado'
    };
    return estados[estado] || estado;
}

async function cambiarEstado(pedidoId, nuevoEstado) {
    const resultado = await actualizarEstado(pedidoId, nuevoEstado);
    if (resultado.success) {
        await cargarPedidos();
    } else {
        alert('Error al cambiar estado');
    }
}

function enviarWhatsApp(telefono, folio) {
    // Limpiar el teléfono (solo números)
    let numero = telefono.replace(/\D/g, '');
    if (numero.length === 10) {
        numero = '52' + numero; // Código de México
    }
    const mensaje = `Hola, tu pedido ${folio} de MAR Repostería ya está listo para recoger. ¡Te esperamos! 🎂⚓`;
    const url = `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;
    window.open(url, '_blank');
}

function verComprobante(url) {
    document.getElementById('comprobanteImg').src = url;
    document.getElementById('comprobanteModal').style.display = 'flex';
}

document.getElementById('cerrarComprobanteBtn').addEventListener('click', () => {
    document.getElementById('comprobanteModal').style.display = 'none';
});

document.getElementById('cerrarManualBtn').addEventListener('click', () => {
    document.getElementById('manualModal').style.display = 'none';
});

document.getElementById('abrirModalManualBtn').addEventListener('click', () => {
    document.getElementById('manualModal').style.display = 'flex';
    document.getElementById('manualHora').min = new Date().toISOString().slice(0, 16);
});

document.getElementById('manualPedidoForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const cantidad = parseInt(document.getElementById('manualCantidad').value);
    const precio = parseFloat(document.getElementById('manualPrecio').value);
    const subtotal = cantidad * precio;
    
    const pedidoData = {
        cliente_nombre: document.getElementById('manualNombre').value,
        cliente_telefono: document.getElementById('manualTelefono').value,
        hora_recoger: document.getElementById('manualHora').value,
        notas: document.getElementById('manualNotas').value,
        productos: [{
            nombre: document.getElementById('manualProducto').value,
            variante: '',
            cantidad: cantidad,
            precio_unitario: precio
        }]
    };
    
    try {
        const response = await fetch(`${API_URL}/pedidos/manual`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pedidoData)
        });
        const resultado = await response.json();
        
        if (resultado.success) {
            alert(`Pedido manual creado con folio ${resultado.pedido.folio}`);
            document.getElementById('manualModal').style.display = 'none';
            document.getElementById('manualPedidoForm').reset();
            cargarPedidos();
        } else {
            alert('Error al crear pedido manual');
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
});

// Filtros
document.querySelectorAll('.filtro-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.filtro-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        filtroActual = btn.dataset.filtro;
        renderizarPedidos();
    });
});

// Exportar a Excel
document.getElementById('exportarExcelBtn').addEventListener('click', () => {
    let filtrados = pedidos;
    if (filtroActual !== 'todos') {
        filtrados = pedidos.filter(p => p.estado === filtroActual);
    }
    
    let csv = "Folio,Cliente,Teléfono,Productos,Total,Recoger,Estado\n";
    filtrados.forEach(p => {
        const productos = p.detalles ? p.detalles.map(d => `${d.cantidad}x ${d.producto_nombre}`).join("; ") : "";
        csv += `"${p.folio}","${p.cliente_nombre}","${p.cliente_telefono}","${productos}",${p.total},"${new Date(p.hora_recoger).toLocaleString()}","${p.estado}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedidos_${new Date().toISOString().slice(0,19)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
});

// Imprimir resumen
document.getElementById('imprimirBtn').addEventListener('click', () => {
    const ventana = window.open('', '_blank');
    let filtrados = pedidos;
    if (filtroActual !== 'todos') {
        filtrados = pedidos.filter(p => p.estado === filtroActual);
    }
    
    ventana.document.write(`
        <html>
        <head>
            <title>Resumen de Pedidos - MAR</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; }
                h1 { color: #1a3a4a; }
                table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background: #1a3a4a; color: white; }
                .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <h1>⚓ MAR - Resumen de Pedidos</h1>
            <p>Fecha: ${new Date().toLocaleString()}</p>
            <p>Filtro: ${filtroActual}</p>
            <table>
                <thead>
                    <tr><th>Folio</th><th>Cliente</th><th>Productos</th><th>Total</th><th>Recoger</th><th>Estado</th></tr>
                </thead>
                <tbody>
                    ${filtrados.map(p => `
                        <tr>
                            <td>${p.folio}</td>
                            <td>${p.cliente_nombre}</td>
                            <td>${p.detalles ? p.detalles.map(d => `${d.cantidad}x ${d.producto_nombre}`).join("<br>") : ''}</td>
                            <td>$${p.total}</td>
                            <td>${new Date(p.hora_recoger).toLocaleString()}</td>
                            <td>${p.estado}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            <div class="footer">MAR Repostería - Sistema de Pedidos</div>
        </body>
        </html>
    `);
    ventana.document.close();
    ventana.print();
});

// Cerrar modales al hacer clic fuera
window.onclick = (e) => {
    if (e.target === document.getElementById('comprobanteModal')) {
        document.getElementById('comprobanteModal').style.display = 'none';
    }
    if (e.target === document.getElementById('manualModal')) {
        document.getElementById('manualModal').style.display = 'none';
    }
};