// InstaSafe Unfollow Assistant - Background Script
// Lightweight background script in Manifest V3 to manage action clicked.
// Core automation loop runs in the persistent dashboard.js to bypass service worker timeouts.

chrome.action.onClicked.addListener((tab) => {
  chrome.tabs.create({ url: chrome.runtime.getURL("dashboard.html") });
});
