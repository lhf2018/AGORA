const agoraUrl = document.querySelector('#web-link').href;
const frame = document.querySelector('#agora');
const connection = document.querySelector('#connection');
const status = document.querySelector('#connection-status');
const retry = document.querySelector('#retry');
const serviceStatusUrl = new URL('api/articles/status', agoraUrl);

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
    return '请先运行项目中的 scripts/install-chrome-host.ps1 来启用自动启动，或手动运行 start.bat。';
  }
  if (!result.ok || !(await waitForAgora())) {
    return 'Agora 启动失败。请查看项目 data/chrome-launch.log，或手动运行 start.bat。';
  }
  return '';
}

async function connect() {
  retry.hidden = true;
  status.textContent = '正在连接本地 Agora…';

  const error = await isAgoraReady() ? '' : await startAgora();
  if (error) {
    status.textContent = error;
    retry.hidden = false;
    return;
  }

  frame.src = agoraUrl;
  frame.hidden = false;
  connection.hidden = true;
}

retry.addEventListener('click', connect);
connect();
