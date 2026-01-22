// ================================
// CONFIGURACIÓN DE LA BASE DE DATOS
// ================================
const dbName = 'ContactosDB'; //nombre de la db
const dbVersion = 1; //version 
let db;

// ================================
// REFERENCIAS AL DOM (IMPORTANTE)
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
    const request = indexedDB.open(dbName, dbVersion);

    request.onupgradeneeded = (e) => {
      db = e.target.result;

      if (!db.objectStoreNames.contains('contactos')) {
        const store = db.createObjectStore('contactos', {
          keyPath: 'id',
          autoIncrement: true
        });

        store.createIndex('email', 'email', { unique: true });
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
