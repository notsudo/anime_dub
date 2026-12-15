// The toolbar icon opens the popup. Older versions opened the pane instead, and Chrome remembers that.
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  await chrome.contextMenus.removeAll();
  chrome.contextMenus.create({ id: 'read', title: 'Read with Mira', contexts: ['selection'] });
  chrome.contextMenus.create({ id: 'pane', title: 'Open side panel', contexts: ['action'] });
  // Download the voice now, so it's ready the first time she's asked to read.
  if (reason === 'install') tellPlayer({ type: 'hello' });
});

chrome.contextMenus.onClicked.addListener(({ menuItemId, selectionText }, { windowId }) => {
  if (menuItemId === 'pane') chrome.sidePanel.open({ windowId }).catch(console.error);
  else tellPlayer({ type: 'read', text: selectionText });
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.to === 'background') tellPlayer(message);
  if (message.to === 'view') {
    chrome.action.setBadgeText({ text: message.badge });
    chrome.action.setTitle({ title: `Mira: ${message.message}` });
  }
});

chrome.action.setBadgeBackgroundColor({ color: '#f4cd6a' });
chrome.action.setBadgeTextColor({ color: '#1d1619' });

// The hidden page that makes and plays the sound, so she keeps reading with nothing open.
async function openPlayer() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: 'player.html',
    reasons: ['WORKERS', 'AUDIO_PLAYBACK'],
    justification: 'Makes the voice and plays it while you read the page.',
  });
}

// One at a time, so commands arrive in the order they were given.
let queue = Promise.resolve();
function tellPlayer(message) {
  queue = queue.then(() => deliver({ ...message, to: 'player' }));
}

async function deliver(message) {
  for (let tries = 0; tries < 3; tries++) {
    try {
      await openPlayer();
      // Only the player answers. No answer means it was just closing, so open it again.
      if (await chrome.runtime.sendMessage(message)) return;
    } catch (error) {
      console.warn(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (message.type !== 'hello') chrome.action.setBadgeText({ text: '!' }); // nobody asked for anything yet
}
