const form = document.getElementById('setup');
const error = document.getElementById('error');
const status = document.getElementById('status');
const save = document.getElementById('save');
form.elements.mongoEnabled.addEventListener('change', () => {
  document.getElementById('mongo-field').hidden = !form.elements.mongoEnabled.checked;
});
window.laboratorioSetup.read().then(({ settings, message }) => {
  for (const name of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER']) form.elements[name].value = settings[name];
  form.elements.DB_PASSWORD.placeholder = settings.hasPassword ? 'Mantener contraseña guardada' : '';
  form.elements.mongoEnabled.checked = settings.mongoEnabled;
  form.elements.MONGO_URI.placeholder = settings.mongoEnabled ? 'Mantener conexión guardada' : 'mongodb://localhost:27017/laboratorio_logs';
  document.getElementById('mongo-field').hidden = !settings.mongoEnabled;
  error.textContent = message || '';
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  save.disabled = true;
  error.textContent = '';
  status.textContent = 'Comprobando PostgreSQL y preparando el sistema...';
  try {
    const values = Object.fromEntries(new FormData(form));
    values.mongoEnabled = form.elements.mongoEnabled.checked;
    const result = await window.laboratorioSetup.save(values);
    if (!result.ok) throw new Error(result.message);
    status.textContent = 'Configuración guardada. Abriendo la aplicación...';
  } catch (failure) {
    error.textContent = failure.message;
    status.textContent = '';
    save.disabled = false;
  }
});
document.getElementById('folder').addEventListener('click', () => window.laboratorioSetup.folder());
