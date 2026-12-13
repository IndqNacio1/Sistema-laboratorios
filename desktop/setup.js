const form = document.getElementById('setup');
const error = document.getElementById('error');
const status = document.getElementById('status');
const save = document.getElementById('save');
function connectionMode() {
  const remote = form.elements.CONNECTION_MODE.value === 'remote';
  document.getElementById('remote-fields').hidden = !remote;
  document.getElementById('local-fields').hidden = remote;
  form.elements.SERVER_URL.disabled = !remote; form.elements.SERVER_URL.required = remote;
  for (const input of document.querySelectorAll('#local-fields input')) input.disabled = remote;
}
form.elements.CONNECTION_MODE.addEventListener('change', connectionMode);
form.elements.mongoEnabled.addEventListener('change', () => {
  document.getElementById('mongo-field').hidden = !form.elements.mongoEnabled.checked;
});
form.elements.smtpEnabled.addEventListener('change', () => { document.getElementById('smtp-fields').hidden = !form.elements.smtpEnabled.checked; });
window.laboratorioSetup.read().then(({ settings, message }) => {
  form.elements.CONNECTION_MODE.value = settings.CONNECTION_MODE;
  form.elements.SERVER_URL.value = settings.SERVER_URL;
  for (const name of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER']) form.elements[name].value = settings[name];
  for (const name of ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_FROM']) form.elements[name].value = settings[name] || '';
  form.elements.smtpEnabled.checked = settings.smtpEnabled;
  form.elements.SMTP_PASS.placeholder = settings.hasSmtpPassword ? 'Mantener contraseña guardada' : '';
  document.getElementById('smtp-fields').hidden = !settings.smtpEnabled;
  form.elements.DB_PASSWORD.placeholder = settings.hasPassword ? 'Mantener contraseña guardada' : '';
  form.elements.mongoEnabled.checked = settings.mongoEnabled;
  form.elements.MONGO_URI.placeholder = settings.mongoEnabled ? 'Mantener conexión guardada' : 'mongodb://localhost:27017/laboratorio_logs';
  document.getElementById('mongo-field').hidden = !settings.mongoEnabled;
  error.textContent = message || '';
  connectionMode();
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  save.disabled = true;
  error.textContent = '';
  status.textContent = 'Comprobando la conexión y preparando el sistema...';
  try {
    const values = Object.fromEntries(new FormData(form));
    values.mongoEnabled = form.elements.mongoEnabled.checked;
    values.smtpEnabled = form.elements.smtpEnabled.checked;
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
document.getElementById('check').addEventListener('click', async (event) => {
  const button = event.currentTarget, output = document.getElementById('connection-results');
  button.disabled = true; save.disabled = true; output.textContent = 'Comprobando conexiones...';
  try {
    const values = Object.fromEntries(new FormData(form));
    values.mongoEnabled = form.elements.mongoEnabled.checked; values.smtpEnabled = form.elements.smtpEnabled.checked;
    const result = await window.laboratorioSetup.check(values);
    output.replaceChildren();
    if (!result.ok) output.textContent = result.message;
    else for (const service of Object.values(result.services)) { const row = document.createElement('p'); row.textContent = service.message; row.style.color = service.ok === false ? '#991b1b' : '#334155'; output.appendChild(row); }
  } catch { output.textContent = 'No se pudieron comprobar las conexiones.'; }
  finally { button.disabled = false; save.disabled = false; }
});
