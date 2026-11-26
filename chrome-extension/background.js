function startAgoraInBackground() {
  chrome.runtime.sendNativeMessage('com.agora.local', { action: 'start' })
    .then(result => {
      if (!result?.ok) console.warn('The Agora launcher could not start the service.');
    })
    .catch(error => console.warn('Agora launcher could not be reached', error));
}

chrome.runtime.onStartup.addListener(startAgoraInBackground);

chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(console.error);
  startAgoraInBackground();
});
