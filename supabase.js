// Configuración
const API_URL = 'http://localhost:3000/api';

// Variable global para el token
let token = null;

// Función para login
async function login(email, password) {
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            token = data.token;
            localStorage.setItem('token', token);
            localStorage.setItem('usuario', JSON.stringify(data.usuario));
            return { success: true, usuario: data.usuario };
        } else {
            return { success: false, error: data.error };
        }
    } catch (error) {
        return { success: false, error: error.message };
    }
}

// Función para obtener productos
async function obtenerProductos() {
    try {
        const response = await fetch(`${API_URL}/productos`);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error al obtener productos:', error);
        return [];
    }
}

// Función para crear pedido
async function crearPedido(pedido) {
    try {
        const response = await fetch(`${API_URL}/pedidos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(pedido)
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error al crear pedido:', error);
        return { success: false, error: error.message };
    }
}

// Función para subir comprobante
async function subirComprobante(pedidoId, archivo) {
    const formData = new FormData();
    formData.append('comprobante', archivo);
    
    try {
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/comprobante`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error al subir comprobante:', error);
        return { success: false, error: error.message };
    }
}

// Función para obtener pedidos (requiere token)
async function obtenerPedidos() {
    const tokenLocal = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/pedidos`, {
            headers: {
                'Authorization': `Bearer ${tokenLocal}`
            }
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error al obtener pedidos:', error);
        return [];
    }
}

// Función para actualizar estado de pedido
async function actualizarEstado(pedidoId, estado) {
    const tokenLocal = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/pedidos/${pedidoId}/estado`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenLocal}`
            },
            body: JSON.stringify({ estado })
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error al actualizar estado:', error);
        return { success: false, error: error.message };
    }
}

// Función para agregar pedido manual (requiere token)
async function agregarPedidoManual(pedido) {
    const tokenLocal = localStorage.getItem('token');
    
    try {
        const response = await fetch(`${API_URL}/pedidos/manual`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${tokenLocal}`
            },
            body: JSON.stringify(pedido)
        });
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error al crear pedido manual:', error);
        return { success: false, error: error.message };
    }
}

// Función para cerrar sesión
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    token = null;
    window.location.href = 'index.html';
}