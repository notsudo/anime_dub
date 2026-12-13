import assert from 'node:assert/strict';
import test from 'node:test';

test('a command still arrives when the player closes just before it', async () => {
  let open = true;
  let closing = true; // an idle player that closes after the check, before the message
  const got = [];
  const listeners = {};
  const event = (name) => ({ addListener: (listener) => (listeners[name] = listener) });
  globalThis.chrome = {
    sidePanel: { setPanelBehavior() {} },
    contextMenus: { onClicked: event('menu') },
    action: { setBadgeText() {}, setTitle() {}, setBadgeBackgroundColor() {}, setBadgeTextColor() {} },
    offscreen: { hasDocument: async () => open, createDocument: async () => (open = true) },
    runtime: {
      onInstalled: event('installed'),
      onMessage: event('message'),
      sendMessage: async (message) => {
        if (closing) return void (closing = open = false); // an open pane hears it, but doesn't answer
        got.push(message.type);
        return true;
      },
    },
  };
  await import('../public/background.js');
  listeners.menu({ menuItemId: 'read', selectionText: 'Hello' }, { windowId: 1 });
  listeners.message({ to: 'background', type: 'stop' });
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.deepEqual(got, ['read', 'stop']);
});
