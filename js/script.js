// ================================
// CONFIGURACIÓN DE LA BASE DE DATOS
// ================================
const dbName = 'ContactosDB';
const dbVersion = 1;
let db;

// ================================
// REFERENCIAS AL DOM
// ================================
const contactForm = document.getElementById('contactForm');
const contactList = document.getElementById('contactList');
const contactIdInput = document.getElementById('contactId');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const phoneInput = document.getElementById('phone');

// ================================
// ABRIR / CREAR BASE DE DATOS
// ================================
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 2); // versión 2 para crear índice

    request.onupgradeneeded = (e) => {
      db = e.target.result;

      if (!db.objectStoreNames.contains('contactos')) {
        const store = db.createObjectStore('contactos', {
          keyPath: 'id',
          autoIncrement: true
        });
        store.createIndex('email', 'email', { unique: true });
        store.createIndex('name_idx', 'name', { unique: false }); // índice nuevo
      } else {
        const store = e.target.transaction.objectStore('contactos');
        if (!store.indexNames.contains('name_idx')) {
          store.createIndex('name_idx', 'name', { unique: false }); // índice nuevo
        }
      }
    };

    request.onsuccess = (e) => {
      db = e.target.result;
      resolve(db);
    };

    request.onerror = () => reject(request.error);
  });
}

// ================================
// CRUD - CREATE
// ================================
function addContact(contact) {
  const tx = db.transaction('contactos', 'readwrite');
  tx.objectStore('contactos').add(contact);
  tx.oncomplete = loadContacts;
}

// ================================
// CRUD - READ
// ================================
function getAllContacts() {
  return new Promise(resolve => {
    const tx = db.transaction('contactos', 'readonly');
    const request = tx.objectStore('contactos').getAll();
    request.onsuccess = () => resolve(request.result);
  });
}

// ================================
// CRUD - UPDATE
// ================================
function updateContact(contact) {
  const tx = db.transaction('contactos', 'readwrite');
  tx.objectStore('contactos').put(contact);
  tx.oncomplete = loadContacts;
}

// ================================
// CRUD - DELETE
// ================================
function deleteContact(id) {
  const tx = db.transaction('contactos', 'readwrite');
  tx.objectStore('contactos').delete(id);
  tx.oncomplete = loadContacts;
}

// ================================
// MOSTRAR CONTACTOS EN PANTALLA
// ================================
async function loadContacts() {
  const contacts = await getAllContacts();
  contactList.innerHTML = '';

  contacts.forEach(contact => {
    const li = document.createElement('li');
    li.textContent = `${contact.name} - ${contact.email} - ${contact.phone}`;

    // Botón Editar
    const editBtn = document.createElement('button');
    editBtn.textContent = 'Editar';
    editBtn.classList.add('edit');
    editBtn.onclick = () => {
      contactIdInput.value = contact.id;
      nameInput.value = contact.name;
      emailInput.value = contact.email;
      phoneInput.value = contact.phone;
    };

    // Botón Eliminar
    const deleteBtn = document.createElement('button');
    deleteBtn.textContent = 'Eliminar';
    deleteBtn.onclick = () => deleteContact(contact.id);

    li.append(editBtn, deleteBtn);
    contactList.appendChild(li);
  });
}

// ================================
// INICIALIZACIÓN
// ================================
document.addEventListener('DOMContentLoaded', async () => {
  await openDB();
  loadContacts();

  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const contact = {
      name: nameInput.value,
      email: emailInput.value,
      phone: phoneInput.value
    };

    if (contactIdInput.value) {
      contact.id = Number(contactIdInput.value);
      updateContact(contact);
    } else {
      addContact(contact);
    }

    contactForm.reset();
    contactIdInput.value = '';
  });
});

// ================================
// BÚSQUEDA POR NOMBRE (NUEVA FUNCIONALIDAD)
// ================================
const buscarInput = document.getElementById('buscarNombre');
const btnBuscar = document.getElementById('btnBuscar');
const resultadoDiv = document.getElementById('resultado');

btnBuscar.addEventListener('click', () => {
  const nombreBuscado = buscarInput.value.trim();
  resultadoDiv.innerHTML = '';

  if (!nombreBuscado) {
    resultadoDiv.textContent = 'Introduce un nombre para buscar';
    return;
  }

  const tx = db.transaction('contactos', 'readonly');
  const store = tx.objectStore('contactos');

  // Crear índice por nombre si no existe
  if (!store.indexNames.contains('name_idx')) {
    const version = db.version + 1;
    db.close();
    const req = indexedDB.open(dbName, version);
    req.onupgradeneeded = (e) => {
      const upgradeDB = e.target.result;
      const upgradeStore = upgradeDB.transaction.objectStore('contactos');
      if (!upgradeStore.indexNames.contains('name_idx')) {
        upgradeStore.createIndex('name_idx', 'name', { unique: false });
      }
    };
    req.onsuccess = (e) => { db = e.target.result; };
    return resultadoDiv.textContent = 'Índice creado. Vuelve a buscar.';
  }

  const index = store.index('name_idx');
  const request = index.getAll(nombreBuscado);

  request.onsuccess = () => {
    const resultados = request.result;
    if (resultados.length === 0) {
      resultadoDiv.textContent = 'No se encontraron contactos';
      return;
    }

    resultados.forEach(contact => {
      const p = document.createElement('p');
      p.textContent = `${contact.name} - ${contact.email} - ${contact.phone}`;
      resultadoDiv.appendChild(p);
    });
  };

  request.onerror = () => {
    resultadoDiv.textContent = 'Error al realizar la búsqueda';
  };
});
