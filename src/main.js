let tasks = [];

const STORAGE_KEY = 'student_tasks_app';

let currentId = 1;

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        console.log('Tareas guardadas en localStorage:', tasks.length, 'tareas');
        
        updateNivelAlcanzado();
    } catch (error) {
        console.error('Error al guardar tareas en localStorage:', error);
        alert('Error al guardar las tareas. Intenta nuevamente.');
    }
}

function loadTasks() {
    try {
        const savedTasks = localStorage.getItem(STORAGE_KEY);
        
        if (savedTasks) {
            tasks = JSON.parse(savedTasks);
            console.log('Tareas cargadas desde localStorage:', tasks.length, 'tareas');
            
            if (tasks.length > 0) {
                currentId = Math.max(...tasks.map(task => task.id)) + 1;
            }
        } else {
            console.log('No hay tareas guardadas en localStorage');
        }
        
        updateStats();
        renderTasks();
    } catch (error) {
        console.error('Error al cargar tareas desde localStorage:', error);
        alert('Error al cargar las tareas guardadas. Se iniciará con una lista vacía.');
    }
}

function validateNotEmpty(value, fieldName) {
    if (!value || value.trim() === '') {
        return `El campo "${fieldName}" es requerido`;
    }
    return '';
}

function validateDateNotPast(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0); 
    
    const selectedDate = new Date(dateStr);
    
    if (selectedDate < today) {
        return 'La fecha de entrega no puede ser una fecha pasada';
    }
    return '';
}

function validateForm() {
    const materia = document.getElementById('materia').value.trim();
    const actividad = document.getElementById('actividad').value.trim();
    const fecha = document.getElementById('fecha').value;
    
    const materiaError = validateNotEmpty(materia, 'Materia');
    const actividadError = validateNotEmpty(actividad, 'Actividad');
    const fechaError = fecha ? validateDateNotPast(fecha) : 'La fecha es requerida';
    
    document.getElementById('error-materia').textContent = materiaError;
    document.getElementById('error-actividad').textContent = actividadError;
    document.getElementById('error-fecha').textContent = fechaError;
    
    const isValid = !materiaError && !actividadError && !fechaError;
    
    return {
        isValid,
        materia,
        actividad,
        fecha,
        errors: {
            materia: materiaError,
            actividad: actividadError,
            fecha: fechaError
        }
    };
}

function addTask(event) {
    event.preventDefault(); 
    
    const validation = validateForm();
    
    if (!validation.isValid) {
        alert('Por favor, corrige los errores en el formulario');
        return;
    }
    
    const prioridad = document.getElementById('prioridad').value;
    const descripcion = document.getElementById('descripcion').value.trim();
    
    const newTask = {
        id: currentId++,
        materia: validation.materia,
        actividad: validation.actividad,
        fechaEntrega: validation.fecha,
        prioridad: prioridad,
        descripcion: descripcion,
        estado: 'pendiente',
        fechaCreacion: new Date().toISOString()
    };
    
    tasks.push(newTask);
    console.log('Tarea agregada:', newTask);
    
    saveTasks();
    
    renderTasks();
    updateStats();
    clearForm();
    
    showNotification('Tarea agregada correctamente', 'success');
}

function deleteTask(id) {
    if (!confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
        return;
    }
    
    const taskIndex = tasks.findIndex(task => task.id === id);
    
    if (taskIndex !== -1) {
        tasks.splice(taskIndex, 1);
        console.log('Tarea eliminada, ID:', id);
        
        saveTasks();
        
        renderTasks();
        updateStats();
        
        showNotification('Tarea eliminada correctamente', 'success');
    }
}

function toggleTaskStatus(id) {
    const task = tasks.find(task => task.id === id);
    
    if (task) {
        task.estado = task.estado === 'pendiente' ? 'completada' : 'pendiente';
        console.log('Estado cambiado para tarea ID:', id, 'Nuevo estado:', task.estado);
        
        saveTasks();
        
        renderTasks();
        updateStats();
        
        const message = task.estado === 'completada' 
            ? '¡Tarea completada! ¡Buen trabajo!' 
            : 'Tarea marcada como pendiente';
        showNotification(message, 'success');
    }
}

function prepareEditTask(id) {
    const task = tasks.find(task => task.id === id);
    
    if (task) {
        document.getElementById('edit-id').value = task.id;
        document.getElementById('edit-materia').value = task.materia;
        document.getElementById('edit-actividad').value = task.actividad;
        document.getElementById('edit-fecha').value = task.fechaEntrega;
        document.getElementById('edit-prioridad').value = task.prioridad;
        document.getElementById('edit-descripcion').value = task.descripcion || '';
        
        document.getElementById('edit-modal').style.display = 'flex';
    }
}

function saveEditedTask(event) {
    event.preventDefault();
    
    const id = parseInt(document.getElementById('edit-id').value);
    const materia = document.getElementById('edit-materia').value.trim();
    const actividad = document.getElementById('edit-actividad').value.trim();
    const fecha = document.getElementById('edit-fecha').value;
    const prioridad = document.getElementById('edit-prioridad').value;
    const descripcion = document.getElementById('edit-descripcion').value.trim();

    if (!materia || !actividad || !fecha) {
        alert('Todos los campos requeridos deben estar completos');
        return;
    }
    
    const fechaError = validateDateNotPast(fecha);
    if (fechaError) {
        alert(fechaError);
        return;
    }
    
    const taskIndex = tasks.findIndex(task => task.id === id);
    
    if (taskIndex !== -1) {
        tasks[taskIndex].materia = materia;
        tasks[taskIndex].actividad = actividad;
        tasks[taskIndex].fechaEntrega = fecha;
        tasks[taskIndex].prioridad = prioridad;
        tasks[taskIndex].descripcion = descripcion;
        
        console.log('Tarea editada, ID:', id);
        
        saveTasks();
        
        renderTasks();
        updateStats();
        
        closeEditModal();
        
        showNotification('Tarea editada correctamente', 'success');
    }
}

function renderTasks() {
    const tasksList = document.getElementById('tasks-list');
    const emptyState = document.getElementById('empty-state');
    const tasksCount = document.getElementById('tasks-count');
    
    const statusFilter = document.getElementById('filter-status').value;
    const priorityFilter = document.getElementById('filter-priority').value;
    const sortBy = document.getElementById('sort-by').value;
    
    let filteredTasks = tasks.filter(task => {
        if (statusFilter !== 'todas' && task.estado !== statusFilter) {
            return false;
        }
        
        if (priorityFilter !== 'todas' && task.prioridad !== priorityFilter) {
            return false;
        }
        
        return true;
    });
    
    filteredTasks.sort((a, b) => {
        switch (sortBy) {
            case 'fecha':
                return new Date(a.fechaEntrega) - new Date(b.fechaEntrega);
            case 'prioridad':
                const priorityOrder = { alta: 1, media: 2, baja: 3 };
                return priorityOrder[a.prioridad] - priorityOrder[b.prioridad];
            case 'materia':
                return a.materia.localeCompare(b.materia);
            case 'creacion':
                return new Date(a.fechaCreacion) - new Date(b.fechaCreacion);
            default:
                return 0;
        }
    });
    
    const totalFiltered = filteredTasks.length;
    const totalTasks = tasks.length;
    
    if (totalFiltered === 0) {
        tasksCount.textContent = totalTasks === 0 
            ? 'No hay tareas registradas' 
            : `No hay tareas que coincidan con los filtros (${totalTasks} tareas en total)`;
    } else {
        tasksCount.textContent = `Mostrando ${totalFiltered} de ${totalTasks} tareas`;
    }
    
    if (filteredTasks.length === 0) {
        tasksList.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    } else {
        emptyState.style.display = 'none';
    }
    
    let tasksHTML = '';
    
    filteredTasks.forEach((task, index) => {
        const fechaFormateada = formatDate(task.fechaEntrega);
        
        const rowClass = task.estado === 'completada' ? 'completada' : '';
        
        tasksHTML += `
            <tr class="${rowClass}" data-id="${task.id}">
                <td>${index + 1}</td>
                <td>${escapeHtml(task.materia)}</td>
                <td>
                    <strong>${escapeHtml(task.actividad)}</strong>
                    ${task.descripcion ? `<br><small>${escapeHtml(task.descripcion)}</small>` : ''}
                </td>
                <td>${fechaFormateada}</td>
                <td><span class="priority-badge ${task.prioridad}">${task.prioridad}</span></td>
                <td><span class="status-badge ${task.estado}">${task.estado}</span></td>
                <td class="actions-cell">
                    <button class="btn btn-success btn-small toggle-status-btn" data-id="${task.id}" title="${task.estado === 'pendiente' ? 'Marcar como completada' : 'Marcar como pendiente'}">
                        <i class="fas ${task.estado === 'pendiente' ? 'fa-check' : 'fa-undo'}"></i>
                        ${task.estado === 'pendiente' ? 'Completar' : 'Reabrir'}
                    </button>
                    <button class="btn btn-warning btn-small edit-btn" data-id="${task.id}" title="Editar tarea">
                        <i class="fas fa-edit"></i> Editar
                    </button>
                    <button class="btn btn-danger btn-small delete-btn" data-id="${task.id}" title="Eliminar tarea">
                        <i class="fas fa-trash"></i> Eliminar
                    </button>
                </td>
            </tr>
        `;
    });
    
    tasksList.innerHTML = tasksHTML;
    
    assignTaskEvents();
}


function assignTaskEvents() {
    document.querySelectorAll('.toggle-status-btn').forEach(button => {
        button.addEventListener('click', function() {
            const taskId = parseInt(this.getAttribute('data-id'));
            toggleTaskStatus(taskId);
        });
    });
    
    document.querySelectorAll('.edit-btn').forEach(button => {
        button.addEventListener('click', function() {
            const taskId = parseInt(this.getAttribute('data-id'));
            prepareEditTask(taskId);
        });
    });
    
    document.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', function() {
            const taskId = parseInt(this.getAttribute('data-id'));
            deleteTask(taskId);
        });
    });
}

function updateStats() {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.estado === 'completada').length;
    const pendingTasks = totalTasks - completedTasks;
    
    let nextDeadline = '-';
    if (pendingTasks > 0) {
        const pendingTasksWithDates = tasks
            .filter(task => task.estado === 'pendiente' && task.fechaEntrega)
            .sort((a, b) => new Date(a.fechaEntrega) - new Date(b.fechaEntrega));
        
        if (pendingTasksWithDates.length > 0) {
            nextDeadline = formatDate(pendingTasksWithDates[0].fechaEntrega);
        }
    }
    
    document.getElementById('total-tasks').textContent = totalTasks;
    document.getElementById('completed-tasks').textContent = completedTasks;
    document.getElementById('pending-tasks').textContent = pendingTasks;
    document.getElementById('next-deadline').textContent = nextDeadline;
}

function clearForm() {
    document.getElementById('task-form').reset();
    
    document.getElementById('error-materia').textContent = '';
    document.getElementById('error-actividad').textContent = '';
    document.getElementById('error-fecha').textContent = '';
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('fecha').min = today;
    
    document.getElementById('materia').focus();
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (date.toDateString() === today.toDateString()) {
        return 'Hoy';
    } else if (date.toDateString() === tomorrow.toDateString()) {
        return 'Mañana';
    } else {
        return date.toLocaleDateString('es-ES', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#d4edda' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
        color: ${type === 'success' ? '#155724' : type === 'error' ? '#721c24' : '#0c5460'};
        border: 1px solid ${type === 'success' ? '#c3e6cb' : type === 'error' ? '#f5c6cb' : '#bee5eb'};
        border-radius: 5px;
        z-index: 1001;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
    
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
}

function updateNivelAlcanzado() {
    const hasValidation = typeof validateForm === 'function' && typeof validateDateNotPast === 'function';
    const hasLocalStorage = typeof saveTasks === 'function' && typeof loadTasks === 'function';
    
    let nivel = 'Básico (6/10 puntos)';
    let puntos = 6;
    
    if (hasValidation) {
        nivel = 'Básico + Validación (8/10 puntos)';
        puntos = 8;
    }
    
    if (hasValidation && hasLocalStorage) {
        nivel = 'Completo con Persistencia (10/10 puntos)';
        puntos = 10;
    }
    
    document.getElementById('nivel-alcanzado').textContent = nivel;
    
    console.log(`Nivel alcanzado: ${nivel} - Puntos: ${puntos}/10`);
}

function closeEditModal() {
    document.getElementById('edit-modal').style.display = 'none';
    document.getElementById('edit-form').reset();
}

function initApp() {
    console.log('Inicializando aplicación TO-DO List para Estudiantes');
    
    document.getElementById('current-year').textContent = new Date().getFullYear();
    
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('fecha').min = today;
    document.getElementById('edit-fecha').min = today;
    
    loadTasks();
    
    assignUIEvents();
    
    updateNivelAlcanzado();
    
    console.log('Aplicación inicializada correctamente');
}


function assignUIEvents() {
    document.getElementById('task-form').addEventListener('submit', addTask);
    
    document.getElementById('limpiar-btn').addEventListener('click', clearForm);
    
    document.getElementById('filter-status').addEventListener('change', renderTasks);
    document.getElementById('filter-priority').addEventListener('change', renderTasks);
    document.getElementById('sort-by').addEventListener('change', renderTasks);
    
    document.getElementById('edit-form').addEventListener('submit', saveEditedTask);
    document.getElementById('close-modal').addEventListener('click', closeEditModal);
    document.getElementById('cancel-edit').addEventListener('click', closeEditModal);
    
    document.getElementById('edit-modal').addEventListener('click', function(event) {
        if (event.target === this) {
            closeEditModal();
        }
    });
    
    document.getElementById('materia').addEventListener('blur', function() {
        const error = validateNotEmpty(this.value, 'Materia');
        document.getElementById('error-materia').textContent = error;
    });
    
    document.getElementById('actividad').addEventListener('blur', function() {
        const error = validateNotEmpty(this.value, 'Actividad');
        document.getElementById('error-actividad').textContent = error;
    });
    
    document.getElementById('fecha').addEventListener('blur', function() {
        const error = this.value ? validateDateNotPast(this.value) : 'La fecha es requerida';
        document.getElementById('error-fecha').textContent = error;
    });
}


document.addEventListener('DOMContentLoaded', initApp);