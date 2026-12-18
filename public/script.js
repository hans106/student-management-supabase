const API_URL = '/api/students'
const tableBody = document.getElementById('studentTable')
const form = document.getElementById('studentForm')
const submitBtn = document.getElementById('submitBtn')
const idInput = document.getElementById('studentId')

function getToken() {
  return localStorage.getItem('token')
}

async function register() {
  const email = document.getElementById('email').value
  const password = document.getElementById('password').value
  const name = document.getElementById('name').value

  const res = await fetch('/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  })

  const data = await res.json()
  if (data.error) return alert(data.error)

  window.location = 'verify.html'
}

async function login() {
  const res = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: document.getElementById('email').value,
      password: document.getElementById('password').value
    })
  })

  const data = await res.json()
  if (data.error) return alert(data.error)

  localStorage.setItem('token', data.access_token)
  localStorage.setItem('refresh', data.refresh_token)
  window.location = 'index.html'
}

async function loadUser() {
  const token = getToken()
  if (!token) return (location = 'login.html')

  const res = await fetch('/auth/me', {
    headers: { Authorization: 'Bearer ' + token }
  })

  const data = await res.json()
  if (data.error) return (location = 'login.html')

  document.getElementById('user').innerText = 'Logged in as: ' + data.user.email
}

function logout() {
  localStorage.clear()
  location = 'login.html'
}

async function fetchStudents() {
  if (!tableBody || !getToken()) return

  try {
    const res = await fetch(API_URL, {
      headers: { Authorization: 'Bearer ' + getToken() }
    })
    if (!res.ok) return
    const students = await res.json()
    renderTable(students)
  } catch (error) {
    console.error('Error fetching students:', error)
  }
}

function renderTable(students) {
  if (!tableBody) return
  tableBody.innerHTML = ''
  students.forEach(s => {
    const row = document.createElement('tr')
    row.innerHTML = `
      <td class="border p-2 text-center">${s.id}</td>
      <td class="border p-2">${s.name}</td>
      <td class="border p-2">${s.major}</td>
      <td class="border p-2 text-center">${s.gpa}</td>
      <td class="border p-2 text-center space-x-2">
        <button onclick="editStudent(${s.id}, '${s.name}', '${s.major}', ${s.gpa})" class="bg-yellow-500 text-white px-3 py-1 rounded hover:bg-yellow-600">Edit</button>
        <button onclick="deleteStudent(${s.id})" class="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600">Delete</button>
      </td>
    `
    tableBody.appendChild(row)
  })
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault()

  const id = idInput.value
  const name = document.getElementById('name').value
  const major = document.getElementById('major').value
  const gpa = parseFloat(document.getElementById('gpa').value)

  if (id) {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + getToken()
      },
      body: JSON.stringify({ name, major, gpa })
    })

    if (res.ok) {
      alert('Student updated!')
      resetForm()
      fetchStudents()
    } else {
      alert('Failed to update student')
    }
  } else {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + getToken()
      },
      body: JSON.stringify({ name, major, gpa })
    })

    if (res.ok) {
      alert('Student added!')
      resetForm()
      fetchStudents()
    } else {
      alert('Failed to add student')
    }
  }
})

function editStudent(id, name, major, gpa) {
  idInput.value = id
  document.getElementById('name').value = name
  document.getElementById('major').value = major
  document.getElementById('gpa').value = gpa
  submitBtn.textContent = 'Update Student'
  submitBtn.classList.remove('bg-blue-600')
  submitBtn.classList.add('bg-yellow-500', 'hover:bg-yellow-600')
}

function resetForm() {
  idInput.value = ''
  form.reset()
  submitBtn.textContent = 'Add Student'
  submitBtn.classList.remove('bg-yellow-500', 'hover:bg-yellow-600')
  submitBtn.classList.add('bg-blue-600', 'hover:bg-blue-700')
}

async function deleteStudent(id) {
  if (confirm('Delete this student?')) {
    const res = await fetch(`${API_URL}/${id}`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer ' + getToken() }
    })
    if (res.ok) fetchStudents()
  }
}

fetchStudents()

// connect ke /events hanya di halaman yang punya tabel mahasiswa
if (tableBody) {
  const eventSource = new EventSource('/events')

  eventSource.onopen = () => {
    console.log('Connected to SSE')
  }

  eventSource.onerror = (e) => {
    console.error('SSE Error:', e)
  }

  eventSource.onmessage = (event) => {
    try {
      const payload = JSON.parse(event.data)
      console.log('Realtime payload:', payload)
    } catch (e) {
      console.log('Realtime (raw):', event.data)
    }
    fetchStudents()
  }
}
