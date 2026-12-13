chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: 'read', title: 'Read with anime_dub', contexts: ['selection'] });
});

chrome.contextMenus.onClicked.addListener(({ selectionText }, { windowId }) => {
  // Open first: Chrome only allows it right after the click, before anything is awaited.
  chrome.sidePanel.open({ windowId }).catch(console.error);
  // The panel may still be loading, so leave the text where it can pick it up. One key per window.
  chrome.storage.session.set({ [`read-${windowId}`]: selectionText });
});
