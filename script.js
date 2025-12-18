// Variables globales y elementos DOM
const DOM = {
    // Input y botones
    taskInput: document.getElementById('taskInput'),
    addTaskBtn: document.getElementById('addTaskBtn'),
    addRandomBtn: document.getElementById('addRandomBtn'),
    addExampleBtn: document.getElementById('addExampleBtn'),
    
    // Listas
    tasksList: document.getElementById('tasksList'),
    pendingList: document.getElementById('pendingList'),
    completedList: document.getElementById('completedList'),
    
    // Contadores
    totalTasks: document.getElementById('totalTasks'),
    totalCount: document.getElementById('totalCount'),
    pendingCount: document.getElementById('pendingCount'),
    completedCount: document.getElementById('completedCount'),
    importantCount: document.getElementById('importantCount'),
    charCount: document.getElementById('charCount'),
    taskCountFooter: document.getElementById('taskCountFooter'),
    pendingColumnCount: document.getElementById('pendingColumnCount'),
    completedColumnCount: document.getElementById('completedColumnCount'),
    progressPercent: document.getElementById('progressPercent'),
    progressFill: document.getElementById('progressFill'),
    productivityScore: document.getElementById('productivityScore'),
    currentDate: document.getElementById('currentDate'),
    
    // Filtros y búsqueda
    searchInput: document.getElementById('searchInput'),
    filterTabs: document.querySelectorAll('.filter-tab'),
    
    // Botones de acción
    sortTasksBtn: document.getElementById('sortTasksBtn'),
    toggleViewBtn: document.getElementById('toggleViewBtn'),
    exportBtn: document.getElementById('exportBtn'),
    clearCompletedBtn: document.getElementById('clearCompletedBtn'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    
    // Estados vacíos
    emptyState: document.getElementById('emptyState'),
    pendingEmpty: document.getElementById('pendingEmpty'),
    completedEmpty: document.getElementById('completedEmpty'),
    
    // Modal
    modalOverlay: document.getElementById('modalOverlay'),
    modalTitle: document.getElementById('modalTitle'),
    modalMessage: document.getElementById('modalMessage'),
    modalCancelBtn: document.getElementById('modalCancelBtn'),
    modalConfirmBtn: document.getElementById('modalConfirmBtn'),
    
    // Toast
    toastContainer: document.getElementById('toastContainer')
};

// Estado de la aplicación
let tasks = JSON.parse(localStorage.getItem('taskMasterTasks')) || [];
let currentFilter = 'all';
let currentSort = 'newest';
let isEditing = false;

// Tareas de ejemplo
const exampleTasks = [
    { text: 'Completar el informe mensual', important: true },
    { text: 'Ir al supermercado', important: false },
    { text: 'Llamar al médico para cita', important: true },
    { text: 'Estudiar para el examen de matemáticas', important: false },
    { text: 'Hacer ejercicio 30 minutos', important: true },
    { text: 'Leer 20 páginas del libro', important: false },
    { text: 'Organizar el armario', important: false },
    { text: 'Pagar facturas pendientes', important: true }
];

const randomTasks = [
    'Aprender algo nuevo hoy',
    'Hacer una buena acción',
    'Tomar 8 vasos de agua',
    'Ordenar el escritorio',
    'Cocinar algo saludable',
    'Salir a caminar 20 minutos',
    'Llamar a un amigo o familiar',
    'Planificar la semana',
    'Meditar 10 minutos',
    'Limpiar el correo electrónico'
];

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    initApp();
    loadTasks();
    updateUI();
});

function initApp() {
    setupEventListeners();
    updateDate();
    setupCharCounter();
}

function setupEventListeners() {
    // Añadir tarea
    DOM.addTaskBtn.addEventListener('click', addTask);
    DOM.taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !isEditing) addTask();
    });
    
    // Añadir tarea aleatoria
    DOM.addRandomBtn.addEventListener('click', addRandomTask);
    
    // Añadir ejemplos
    DOM.addExampleBtn.addEventListener('click', addExampleTasks);
    
    // Buscar
    DOM.searchInput.addEventListener('input', debounce(filterTasks, 300));
    
    // Filtros
    DOM.filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            DOM.filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            filterTasks();
        });
    });
    
    // Ordenar
    DOM.sortTasksBtn.addEventListener('click', toggleSort);
    
    // Cambiar vista
    DOM.toggleViewBtn.addEventListener('click', toggleView);
    
    // Acciones
    DOM.clearCompletedBtn.addEventListener('click', () => 
        showConfirm('clearCompleted', 'Limpiar Tareas Completadas', 
            '¿Estás seguro de eliminar todas las tareas completadas?')
    );
    
    DOM.clearAllBtn.addEventListener('click', () => 
        showConfirm('clearAll', 'Limpiar Todas las Tareas', 
            '¿Estás seguro de eliminar todas las tareas? Esta acción no se puede deshacer.')
    );
    
    DOM.exportBtn.addEventListener('click', exportTasks);
    
    // Modal
    DOM.modalCancelBtn.addEventListener('click', hideModal);
    DOM.modalConfirmBtn.addEventListener('click', handleModalConfirm);
    
    // Cerrar modal al hacer clic fuera
    DOM.modalOverlay.addEventListener('click', (e) => {
        if (e.target === DOM.modalOverlay) hideModal();
    });
}

function setupCharCounter() {
    DOM.taskInput.addEventListener('input', () => {
        const length = DOM.taskInput.value.length;
        DOM.charCount.textContent = length;
        DOM.charCount.style.color = length > 180 ? '#f72585' : '#4361ee';
    });
}

function updateDate() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    DOM.currentDate.textContent = now.toLocaleDateString('es-ES', options);
}

// Funciones principales de tareas
function addTask() {
    const text = DOM.taskInput.value.trim();
    
    if (!text) {
        showToast('Por favor, escribe una tarea', 'error');
        DOM.taskInput.focus();
        return;
    }
    
    if (text.length > 200) {
        showToast('La tarea es demasiado larga (máximo 200 caracteres)', 'error');
        return;
    }
    
    const task = {
        id: Date.now(),
        text: text,
        completed: false,
        important: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    tasks.push(task);
    saveTasks();
    
    // Añadir a la lista principal
    const taskElement = createTaskElement(task);
    DOM.tasksList.prepend(taskElement);
    
    // Añadir a la columna correspondiente
    updateColumnLists();
    
    DOM.taskInput.value = '';
    DOM.taskInput.focus();
    DOM.charCount.textContent = '0';
    DOM.charCount.style.color = '#4361ee';
    
    updateUI();
    filterTasks();
    
    showToast('Tarea añadida correctamente', 'success');
}

function addRandomTask() {
    const randomIndex = Math.floor(Math.random() * randomTasks.length);
    DOM.taskInput.value = randomTasks[randomIndex];
    DOM.taskInput.focus();
    DOM.charCount.textContent = DOM.taskInput.value.length;
    DOM.charCount.style.color = '#4361ee';
    
    showToast('Tarea aleatoria generada', 'info');
}

function addExampleTasks() {
    if (tasks.length > 0) {
        showConfirm('addExamples', 'Añadir Tareas de Ejemplo', 
            '¿Quieres añadir tareas de ejemplo? Tus tareas actuales se conservarán.');
        return;
    }
    
    exampleTasks.forEach((taskData, index) => {
        setTimeout(() => {
            const task = {
                id: Date.now() + index,
                text: taskData.text,
                completed: false,
                important: taskData.important,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            tasks.push(task);
            
            const taskElement = createTaskElement(task);
            DOM.tasksList.appendChild(taskElement);
            
            // Animación secuencial
            taskElement.style.animationDelay = `${index * 0.1}s`;
        }, index * 100);
    });
    
    setTimeout(() => {
        saveTasks();
        updateColumnLists();
        updateUI();
        showToast(`${exampleTasks.length} tareas de ejemplo añadidas`, 'success');
    }, exampleTasks.length * 100);
}

function createTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.dataset.id = task.id;
    
    if (task.completed) li.classList.add('completed');
    if (task.important) li.classList.add('important');
    
    li.innerHTML = `
        <div class="task-checkbox ${task.completed ? 'checked' : ''}"></div>
        <div class="task-content">
            <div class="task-text">${escapeHTML(task.text)}</div>
            <div class="task-meta">
                <span>Creada: ${formatDate(task.createdAt)}</span>
                ${task.updatedAt !== task.createdAt ? 
                    `<span>Editada: ${formatDate(task.updatedAt)}</span>` : ''}
            </div>
        </div>
        <input type="text" class="edit-input" value="${escapeHTML(task.text)}" maxlength="200">
        <div class="task-actions">
            <button class="task-btn btn-important ${task.important ? 'active' : ''}" 
                    title="${task.important ? 'Quitar importancia' : 'Marcar como importante'}">
                <i class="fas fa-star"></i>
            </button>
            <button class="task-btn btn-complete" 
                    title="${task.completed ? 'Marcar como pendiente' : 'Marcar como completada'}">
                <i class="fas ${task.completed ? 'fa-undo' : 'fa-check'}"></i>
            </button>
            <button class="task-btn btn-edit" title="Editar tarea">
                <i class="fas fa-edit"></i>
            </button>
            <button class="task-btn btn-save" title="Guardar cambios" style="display: none;">
                <i class="fas fa-save"></i>
            </button>
            <button class="task-btn btn-delete" title="Eliminar tarea">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Event listeners para los botones
    const checkbox = li.querySelector('.task-checkbox');
    const importantBtn = li.querySelector('.btn-important');
    const completeBtn = li.querySelector('.btn-complete');
    const editBtn = li.querySelector('.btn-edit');
    const saveBtn = li.querySelector('.btn-save');
    const deleteBtn = li.querySelector('.btn-delete');
    const editInput = li.querySelector('.edit-input');
    
    checkbox.addEventListener('click', () => toggleComplete(task.id));
    importantBtn.addEventListener('click', () => toggleImportant(task.id));
    completeBtn.addEventListener('click', () => toggleComplete(task.id));
    editBtn.addEventListener('click', () => enableEditMode(li));
    saveBtn.addEventListener('click', () => saveEdit(li));
    deleteBtn.addEventListener('click', () => 
        showConfirm('deleteTask', 'Eliminar Tarea', 
            `¿Eliminar "${truncateText(task.text, 30)}"?`, task.id)
    );
    
    editInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') saveEdit(li);
    });
    
    editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            li.classList.remove('editing');
            editBtn.style.display = 'flex';
            saveBtn.style.display = 'none';
            isEditing = false;
        }
    });
    
    return li;
}

function createColumnTaskElement(task) {
    const li = document.createElement('li');
    li.className = 'column-item';
    if (task.completed) li.classList.add('completed');
    
    li.innerHTML = `
        <span class="column-text">${escapeHTML(task.text)}</span>
    `;
    
    return li;
}

// Funciones de edición
function enableEditMode(taskElement) {
    if (isEditing) {
        showToast('Ya estás editando una tarea', 'warning');
        return;
    }
    
    isEditing = true;
    taskElement.classList.add('editing');
    
    const editBtn = taskElement.querySelector('.btn-edit');
    const saveBtn = taskElement.querySelector('.btn-save');
    
    editBtn.style.display = 'none';
    saveBtn.style.display = 'flex';
    
    const editInput = taskElement.querySelector('.edit-input');
    editInput.focus();
    editInput.select();
}

function saveEdit(taskElement) {
    const id = parseInt(taskElement.dataset.id);
    const editInput = taskElement.querySelector('.edit-input');
    const newText = editInput.value.trim();
    
    if (!newText) {
        showToast('La tarea no puede estar vacía', 'error');
        editInput.focus();
        return;
    }
    
    if (newText.length > 200) {
        showToast('La tarea es demasiado larga', 'error');
        return;
    }
    
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex === -1) return;
    
    // Verificar si el texto cambió
    if (tasks[taskIndex].text === newText) {
        taskElement.classList.remove('editing');
        isEditing = false;
        return;
    }
    
    // Actualizar tarea
    tasks[taskIndex].text = newText;
    tasks[taskIndex].updatedAt = new Date().toISOString();
    saveTasks();
    
    // Actualizar UI
    const taskText = taskElement.querySelector('.task-text');
    taskText.textContent = newText;
    
    const taskMeta = taskElement.querySelector('.task-meta');
    const now = new Date();
    taskMeta.innerHTML = `
        <span>Creada: ${formatDate(tasks[taskIndex].createdAt)}</span>
        <span>Editada: ${formatDate(now.toISOString())}</span>
    `;
    
    taskElement.classList.remove('editing');
    isEditing = false;
    
    const editBtn = taskElement.querySelector('.btn-edit');
    const saveBtn = taskElement.querySelector('.btn-save');
    editBtn.style.display = 'flex';
    saveBtn.style.display = 'none';
    
    // Actualizar en columnas
    updateColumnLists();
    
    showToast('Tarea editada correctamente', 'success');
}

// Funciones de estado
function toggleComplete(id) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex === -1) return;
    
    const task = tasks[taskIndex];
    task.completed = !task.completed;
    task.updatedAt = new Date().toISOString();
    saveTasks();
    
    const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
    const checkbox = taskElement.querySelector('.task-checkbox');
    const completeBtn = taskElement.querySelector('.btn-complete');
    const completeIcon = completeBtn.querySelector('i');
    
    if (task.completed) {
        taskElement.classList.add('completed');
        checkbox.classList.add('checked');
        completeIcon.className = 'fas fa-undo';
        completeBtn.title = 'Marcar como pendiente';
        showToast('¡Tarea completada!', 'success');
    } else {
        taskElement.classList.remove('completed');
        checkbox.classList.remove('checked');
        completeIcon.className = 'fas fa-check';
        completeBtn.title = 'Marcar como completada';
        showToast('Tarea marcada como pendiente', 'info');
    }
    
    // Actualizar columnas
    updateColumnLists();
    updateUI();
    filterTasks();
}

function toggleImportant(id) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex === -1) return;
    
    const task = tasks[taskIndex];
    task.important = !task.important;
    task.updatedAt = new Date().toISOString();
    saveTasks();
    
    const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
    const importantBtn = taskElement.querySelector('.btn-important');
    
    if (task.important) {
        taskElement.classList.add('important');
        importantBtn.classList.add('active');
        importantBtn.title = 'Quitar importancia';
        showToast('Tarea marcada como importante', 'info');
    } else {
        taskElement.classList.remove('important');
        importantBtn.classList.remove('active');
        importantBtn.title = 'Marcar como importante';
    }
    
    updateUI();
    filterTasks();
}

// Funciones de gestión de columnas
function updateColumnLists() {
    // Limpiar listas
    DOM.pendingList.innerHTML = '';
    DOM.completedList.innerHTML = '';
    
    // Contadores
    let pendingCount = 0;
    let completedCount = 0;
    
    // Añadir tareas a las columnas correspondientes
    tasks.forEach(task => {
        const taskElement = createColumnTaskElement(task);
        
        if (task.completed) {
            DOM.completedList.appendChild(taskElement);
            completedCount++;
        } else {
            DOM.pendingList.appendChild(taskElement);
            pendingCount++;
        }
    });
    
    // Actualizar contadores de columnas
    DOM.pendingColumnCount.textContent = pendingCount;
    DOM.completedColumnCount.textContent = completedCount;
    
    // Mostrar/ocultar estados vacíos
    DOM.pendingEmpty.style.display = pendingCount === 0 ? 'block' : 'none';
    DOM.completedEmpty.style.display = completedCount === 0 ? 'block' : 'none';
}

// Filtrado y búsqueda
function filterTasks() {
    const searchTerm = DOM.searchInput.value.toLowerCase();
    const taskElements = document.querySelectorAll('.task-item');
    
    taskElements.forEach(element => {
        const taskId = parseInt(element.dataset.id);
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;
        
        const text = task.text.toLowerCase();
        const matchesSearch = !searchTerm || text.includes(searchTerm);
        const matchesFilter = filterMatches(task, currentFilter);
        
        element.style.display = matchesSearch && matchesFilter ? 'flex' : 'none';
    });
    
    // Actualizar estado vacío
    const visibleTasks = Array.from(taskElements).filter(el => 
        el.style.display !== 'none'
    ).length;
    
    DOM.emptyState.style.display = visibleTasks === 0 && tasks.length > 0 ? 'block' : 'none';
}

function filterMatches(task, filter) {
    switch(filter) {
        case 'all':
            return true;
        case 'pending':
            return !task.completed;
        case 'completed':
            return task.completed;
        case 'important':
            return task.important;
        default:
            return true;
    }
}

function toggleSort() {
    if (currentSort === 'newest') {
        tasks.sort((a, b) => a.text.localeCompare(b.text));
        currentSort = 'alphabetical';
        DOM.sortTasksBtn.innerHTML = '<i class="fas fa-sort-alpha-up"></i>';
        DOM.sortTasksBtn.title = 'Ordenar por fecha (más reciente)';
        showToast('Ordenado alfabéticamente A-Z', 'info');
    } else {
        tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        currentSort = 'newest';
        DOM.sortTasksBtn.innerHTML = '<i class="fas fa-sort-alpha-down"></i>';
        DOM.sortTasksBtn.title = 'Ordenar alfabéticamente';
        showToast('Ordenado por fecha (más reciente primero)', 'info');
    }
    
    saveTasks();
    refreshTaskList();
}

function toggleView() {
    const taskElements = document.querySelectorAll('.task-item');
    
    if (taskElements.length === 0) {
        showToast('No hay tareas para cambiar de vista', 'warning');
        return;
    }
    
    taskElements.forEach(element => {
        element.classList.toggle('compact-view');
    });
    
    const isCompact = taskElements[0].classList.contains('compact-view');
    DOM.toggleViewBtn.innerHTML = isCompact ? 
        '<i class="fas fa-grip-lines"></i>' : 
        '<i class="fas fa-grip-lines-vertical"></i>';
    DOM.toggleViewBtn.title = isCompact ? 'Vista normal' : 'Vista compacta';
    
    showToast(isCompact ? 'Vista compacta activada' : 'Vista normal activada', 'info');
}

// Actualización de UI
function updateUI() {
    const total = tasks.length;
    const completed = tasks.filter(task => task.completed).length;
    const pending = total - completed;
    const important = tasks.filter(task => task.important).length;
    
    // Actualizar contadores
    DOM.totalTasks.textContent = total;
    DOM.totalCount.textContent = total;
    DOM.pendingCount.textContent = pending;
    DOM.completedCount.textContent = completed;
    DOM.importantCount.textContent = important;
    DOM.taskCountFooter.textContent = total;
    
    // Actualizar barra de progreso
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    DOM.progressPercent.textContent = `${progress}%`;
    DOM.progressFill.style.width = `${progress}%`;
    
    // Actualizar puntuación de productividad
    const productivity = total > 0 ? Math.round((completed / total) * 100) : 100;
    DOM.productivityScore.textContent = `${productivity}%`;
    DOM.productivityScore.style.color = 
        productivity >= 80 ? '#4cc9f0' : 
        productivity >= 50 ? '#f8961e' : '#f72585';
    
    // Actualizar estado vacío
    DOM.emptyState.style.display = total === 0 ? 'block' : 'none';
}

function refreshTaskList() {
    DOM.tasksList.innerHTML = '';
    tasks.forEach(task => {
        const taskElement = createTaskElement(task);
        DOM.tasksList.appendChild(taskElement);
    });
    
    updateColumnLists();
    filterTasks();
}

// Acciones masivas
function clearCompletedTasks() {
    const completedTasks = tasks.filter(task => task.completed);
    
    if (completedTasks.length === 0) {
        showToast('No hay tareas completadas para eliminar', 'info');
        return;
    }
    
    // Animación para eliminar
    document.querySelectorAll('.task-item.completed').forEach((item, index) => {
        setTimeout(() => {
            item.style.animation = 'slideOut 0.3s ease forwards';
        }, index * 50);
    });
    
    setTimeout(() => {
        tasks = tasks.filter(task => !task.completed);
        saveTasks();
        refreshTaskList();
        updateUI();
        showToast(`${completedTasks.length} tarea(s) completada(s) eliminadas`, 'success');
    }, completedTasks.length * 50 + 300);
}

function clearAllTasks() {
    if (tasks.length === 0) {
        showToast('La lista ya está vacía', 'info');
        return;
    }
    
    // Animación para eliminar todo
    document.querySelectorAll('.task-item').forEach((item, index) => {
        setTimeout(() => {
            item.style.animation = 'slideOut 0.3s ease forwards';
        }, index * 30);
    });
    
    setTimeout(() => {
        tasks = [];
        saveTasks();
        DOM.tasksList.innerHTML = '';
        updateColumnLists();
        updateUI();
        showToast('Todas las tareas han sido eliminadas', 'success');
    }, tasks.length * 30 + 300);
}

function deleteTask(id) {
    const taskIndex = tasks.findIndex(task => task.id === id);
    if (taskIndex === -1) return;
    
    const taskElement = document.querySelector(`.task-item[data-id="${id}"]`);
    taskElement.style.animation = 'slideOut 0.3s ease forwards';
    
    setTimeout(() => {
        tasks.splice(taskIndex, 1);
        saveTasks();
        taskElement.remove();
        updateColumnLists();
        updateUI();
        filterTasks();
        showToast('Tarea eliminada', 'success');
    }, 300);
}

// Exportación
function exportTasks() {
    if (tasks.length === 0) {
        showToast('No hay tareas para exportar', 'error');
        return;
    }
    
    let exportText = '📋 TAREAS EXPORTADAS - TaskMaster\n';
    exportText += '='.repeat(50) + '\n';
    exportText += `Exportado: ${new Date().toLocaleString()}\n`;
    exportText += `Total: ${tasks.length} | Completadas: ${tasks.filter(t => t.completed).length}\n\n`;
    
    exportText += '⭐ TAREAS IMPORTANTES:\n';
    tasks.filter(task => task.important).forEach((task, index) => {
        const status = task.completed ? '✅' : '⏳';
        exportText += `${index + 1}. ${status} ${task.text}\n`;
    });
    
    exportText += '\n📝 TODAS LAS TAREAS:\n';
    tasks.forEach((task, index) => {
        const status = task.completed ? '✅' : '⏳';
        const important = task.important ? '⭐ ' : '';
        exportText += `${index + 1}. ${important}${status} ${task.text}\n`;
    });
    
    const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tareas-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Lista exportada correctamente', 'success');
}

// Persistencia
function saveTasks() {
    localStorage.setItem('taskMasterTasks', JSON.stringify(tasks));
}

function loadTasks() {
    if (tasks.length === 0) return;
    
    tasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    
    tasks.forEach(task => {
        const taskElement = createTaskElement(task);
        DOM.tasksList.appendChild(taskElement);
    });
    
    updateColumnLists();
}

// Modal y notificaciones
function showConfirm(action, title, message, data = null) {
    DOM.modalTitle.textContent = title;
    DOM.modalMessage.textContent = message;
    DOM.modalConfirmBtn.dataset.action = action;
    DOM.modalConfirmBtn.dataset.data = data;
    DOM.modalOverlay.classList.add('active');
}

function hideModal() {
    DOM.modalOverlay.classList.remove('active');
    DOM.modalConfirmBtn.dataset.action = '';
    DOM.modalConfirmBtn.dataset.data = '';
}

function handleModalConfirm() {
    const action = DOM.modalConfirmBtn.dataset.action;
    const data = DOM.modalConfirmBtn.dataset.data;
    
    hideModal();
    
    switch(action) {
        case 'deleteTask':
            deleteTask(parseInt(data));
            break;
        case 'clearCompleted':
            clearCompletedTasks();
            break;
        case 'clearAll':
            clearAllTasks();
            break;
        case 'addExamples':
            addExampleTasks();
            break;
    }
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'fa-info-circle';
    let title = 'Información';
    
    switch(type) {
        case 'success':
            icon = 'fa-check-circle';
            title = 'Éxito';
            break;
        case 'error':
            icon = 'fa-exclamation-circle';
            title = 'Error';
            break;
        case 'warning':
            icon = 'fa-exclamation-triangle';
            title = 'Advertencia';
            break;
    }
    
    toast.innerHTML = `
        <i class="fas ${icon}"></i>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
    `;
    
    DOM.toastContainer.appendChild(toast);
    
    // Mostrar
    setTimeout(() => toast.classList.add('show'), 10);
    
    // Ocultar después de 4 segundos
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Funciones de utilidad
function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return 'Hoy';
    } else if (diffDays === 1) {
        return 'Ayer';
    } else if (diffDays < 7) {
        return `Hace ${diffDays} días`;
    } else {
        return date.toLocaleDateString('es-ES', { 
            day: 'numeric', 
            month: 'short' 
        });
    }
}

function truncateText(text, maxLength) {
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
}

function escapeHTML(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Añadir animación CSS para slideOut
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(-100px);
        }
    }
    
    .task-item.compact-view {
        padding: 12px 16px;
    }
    
    .task-item.compact-view .task-meta {
        display: none;
    }
    
    .task-item.compact-view .task-btn {
        width: 32px;
        height: 32px;
    }
`;
document.head.appendChild(style);