// background/service-worker.js
// SEO Lens - Background Service Worker

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    console.log('SEO Lens extension installed successfully.');
    // Set default badge styling
    await chrome.action.setBadgeBackgroundColor({ color: '#10B981' });
    await chrome.action.setBadgeText({ text: '' });
  }
});

// Listen for messages from popup, content scripts, or report views
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  (async () => {
    try {
      if (!message || !message.action) {
        sendResponse({ success: false, error: 'Unknown action' });
        return;
      }

      switch (message.action) {
        case 'UPDATE_BADGE_SCORE': {
          const score = message.score;
          if (typeof score === 'number') {
            const badgeText = String(score);
            let color = '#EF4444'; // Red
            if (score >= 80) color = '#10B981'; // Green
            else if (score >= 60) color = '#F59E0B'; // Amber

            if (sender.tab && sender.tab.id) {
              await chrome.action.setBadgeText({ tabId: sender.tab.id, text: badgeText });
              await chrome.action.setBadgeBackgroundColor({ tabId: sender.tab.id, color });
            } else {
              // Active tab fallback
              const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
              if (activeTab && activeTab.id) {
                await chrome.action.setBadgeText({ tabId: activeTab.id, text: badgeText });
                await chrome.action.setBadgeBackgroundColor({ tabId: activeTab.id, color });
              }
            }
          }
          sendResponse({ success: true });
          break;
        }

        case 'SAVE_AUDIT_DATA': {
          if (message.data) {
            await chrome.storage.local.set({ latestAudit: message.data });
            sendResponse({ success: true });
          } else {
            sendResponse({ success: false, error: 'No data to save' });
          }
          break;
        }

        case 'OPEN_FULL_REPORT': {
          const reportUrl = chrome.runtime.getURL('report/report.html');
          const reportTab = await chrome.tabs.create({ url: reportUrl });
          sendResponse({ success: true, tabId: reportTab.id });
          break;
        }

        case 'GET_LATEST_AUDIT': {
          const { latestAudit } = await chrome.storage.local.get('latestAudit');
          sendResponse({ success: true, data: latestAudit || null });
          break;
        }

        default:
          sendResponse({ success: false, error: 'Unrecognized action' });
      }
    } catch (err) {
      console.error('Service worker message handling error:', err);
      sendResponse({ success: false, error: err.message });
    }
  })();

  return true; // Keep message channel open for async response
});
