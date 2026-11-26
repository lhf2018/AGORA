const agoraUrl = document.querySelector('#web-link').href;
const frame = document.querySelector('#agora');
const connection = document.querySelector('#connection');
const status = document.querySelector('#connection-status');
const retry = document.querySelector('#retry');
const serviceStatusUrl = new URL('api/articles/status', agoraUrl);
const sidePanelUrl = new URL(agoraUrl);
sidePanelUrl.searchParams.set('layout', 'side-panel');

async function isAgoraReady() {
  try {
    const response = await fetch(serviceStatusUrl, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return false;
    const data = await response.json();
    return typeof data.total === 'number' && typeof data.fetching === 'boolean';
  } catch {
    return false;
  }
}

async function waitForAgora() {
  const deadline = Date.now() + 35000;
  while (Date.now() < deadline) {
    if (await isAgoraReady()) return true;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  return false;
}

async function startAgora() {
  status.textContent = '正在启动本地 Agora…';
  let result;
  try {
    result = await chrome.runtime.sendNativeMessage('com.agora.local', { action: 'start' });
  } catch (error) {
    console.warn('Agora launcher could not be reached', error);
    return '请先注册 Chrome 启动器。Windows 运行 scripts/install-chrome-host.ps1，macOS 运行 venv/bin/python scripts/install-chrome-host.py。';
  }
  if (!result?.ok || !(await waitForAgora())) {
    return 'Agora 启动失败。请查看 data/chrome-launch.log，或在虚拟环境中运行 python app.py。';
  }
  return '';
}

async function connect() {
  retry.hidden = true;
  connection.classList.remove('has-error');
  status.textContent = '正在连接本地 Agora…';

  const error = await isAgoraReady() ? '' : await startAgora();
  if (error) {
    status.textContent = error;
    connection.classList.add('has-error');
    retry.hidden = false;
    return;
  }

  status.textContent = '正在加载 Agora 页面…';
  frame.src = sidePanelUrl.href;
  frame.hidden = false;
}

frame.addEventListener('load', () => {
  if (!frame.hidden) connection.hidden = true;
});
retry.addEventListener('click', connect);
connect();
