// The toolbar icon opens the popup. Older versions opened the pane instead, and Chrome remembers that.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({ id: 'read', title: 'Read with anime_dub', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'pane', title: 'Open side panel', contexts: ['action'] });
});

chrome.contextMenus.onClicked.addListener(({ menuItemId, selectionText }, { windowId }) => {
  if (menuItemId === 'pane') chrome.sidePanel.open({ windowId }).catch(console.error);
  else tellPlayer({ type: 'read', text: selectionText });
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.to === 'background') tellPlayer(message);
  if (message.to === 'view') {
    chrome.action.setBadgeText({ text: message.badge });
    chrome.action.setTitle({ title: `anime_dub: ${message.message}` });
  }
});

chrome.action.setBadgeBackgroundColor({ color: '#ffb38a' });
chrome.action.setBadgeTextColor({ color: '#16222b' });

// The hidden page that makes and plays the sound, so she keeps reading with nothing open.
let opening;
async function openPlayer() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: 'player.html',
    reasons: ['WORKERS', 'AUDIO_PLAYBACK'],
    justification: 'Makes the voice and plays it while you read the page.',
  });
}

async function tellPlayer(message) {
  try {
    opening ??= openPlayer().finally(() => (opening = undefined));
    await opening;
    await chrome.runtime.sendMessage({ ...message, to: 'player' });
  } catch (error) {
    console.error(error);
    chrome.action.setBadgeText({ text: '!' });
  }
}
