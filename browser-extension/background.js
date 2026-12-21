
async function getActiveTab() {
    const tabs = await chrome.tabs.query({
        active: true,
        lastFocusedWindow: true
    });

    if (!tabs.length) {
        return;
    }

    const tab = tabs[0];

    const activity = {
        tabId: tab.id,
        title: tab.title || "Unknown",
        url: tab.url || "",
        timestamp: new Date().toISOString()
    };

    console.log("StudyPartner Active Tab:", activity);
}

chrome.tabs.onActivated.addListener(() => {
    getActiveTab();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === "complete" && tab.active) {
        getActiveTab();
    }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
    if (windowId !== chrome.windows.WINDOW_ID_NONE) {
        getActiveTab();
    }
});

chrome.runtime.onInstalled.addListener(() => {
    console.log("StudyPartner Browser Tracker installed.");
    getActiveTab();
});
