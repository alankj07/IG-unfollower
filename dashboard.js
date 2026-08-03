// State variables
let followingList = [];
let followersList = [];
let nonFollowersList = [];
let parsedFollowersUsernames = new Set();

// DOM elements
const followingFileInput = document.getElementById('following-file');
const followersFileInput = document.getElementById('followers-files');
const followingDropzone = document.getElementById('following-dropzone');
const followersDropzone = document.getElementById('followers-dropzone');
const followingInfo = document.getElementById('following-info');
const followersInfo = document.getElementById('followers-info');
const btnCompare = document.getElementById('btn-compare');
const searchInput = document.getElementById('search-input');
const btnStart = document.getElementById('btn-start');
const btnPause = document.getElementById('btn-pause');
const btnReset = document.getElementById('btn-reset');
const btnClearLogs = document.getElementById('btn-clear-logs');
const systemLogs = document.getElementById('system-logs');
const extensionStatus = document.getElementById('extension-status');

const statFollowing = document.getElementById('stat-following');
const statFollowers = document.getElementById('stat-followers');
const statNonFollowers = document.getElementById('stat-non-followers');
const statUnfollowed = document.getElementById('stat-unfollowed');

const sessionProgressText = document.getElementById('session-progress-text');
const sessionProgressBar = document.getElementById('session-progress-bar');
const timerDisplay = document.getElementById('timer-display');
const timerCountdown = document.getElementById('timer-countdown');

const nonFollowersBody = document.getElementById('non-followers-body');
const langSettingsToggle = document.getElementById('lang-settings-toggle');
const langSettingsContent = document.getElementById('lang-settings-content');

// Accordion Toggle
langSettingsToggle.addEventListener('click', () => {
  const accordion = langSettingsToggle.parentElement;
  accordion.classList.toggle('expanded');
});

// Setup drag and drop for following.json
setupDropzone(followingDropzone, followingFileInput, (file) => {
  followingInfo.textContent = file.name;
  readFile(file, (content) => {
    try {
      const data = JSON.parse(content);
      const parsedList = parseFollowingJson(data);
      
      // De-duplicate the following list by lowercase username
      const uniqueFollowing = [];
      const seen = new Set();
      parsedList.forEach(item => {
        const lower = item.username.toLowerCase();
        if (!seen.has(lower)) {
          seen.add(lower);
          uniqueFollowing.push(item);
        }
      });
      
      followingList = uniqueFollowing;
      addLog(`Loaded ${followingList.length} following from ${file.name}`, 'info');
      if (followingList.length === 0) {
        addLog(`[Debug] keys: ${Object.keys(data).join(', ')} | type: ${Array.isArray(data) ? 'Array' : typeof data}`, 'warning');
        addLog(`[Debug] Snippet: ${content.substring(0, 400)}`, 'warning');
      }
      checkCompareStatus();
    } catch (e) {
      addLog(`Error parsing following file: ${e.message}`, 'danger');
      followingInfo.textContent = "Error parsing file";
    }
  });
});

// Setup drag and drop for followers_x.json
let multipleFollowersContents = [];
setupDropzone(followersDropzone, followersFileInput, (file, isBatchLast, batchFiles) => {
  if (batchFiles && batchFiles.length > 0) {
    const fileNames = Array.from(batchFiles).map(f => f.name).join(', ');
    followersInfo.textContent = fileNames;
    
    // Reset lists for batch load
    followersList = [];
    parsedFollowersUsernames.clear();
    let loadedCount = 0;
    let pendingFiles = batchFiles.length;

    Array.from(batchFiles).forEach(f => {
      readFile(f, (content) => {
        try {
          const data = JSON.parse(content);
          const parsed = parseFollowersJson(data);
          followersList = followersList.concat(parsed);
          loadedCount++;
          pendingFiles--;
          if (pendingFiles === 0) {
            // Remove duplicates from followers list (if any across files)
            const uniqueFollowers = [];
            const seen = new Set();
            followersList.forEach(item => {
              if (!seen.has(item.username.toLowerCase())) {
                seen.add(item.username.toLowerCase());
                uniqueFollowers.push(item);
                parsedFollowersUsernames.add(item.username.toLowerCase());
              }
            });
            followersList = uniqueFollowers;
            addLog(`Loaded ${followersList.length} unique followers from ${batchFiles.length} file(s)`, 'info');
            checkCompareStatus();
          }
        } catch (e) {
          addLog(`Error parsing ${f.name}: ${e.message}`, 'danger');
        }
      });
    });
  } else {
    followersInfo.textContent = file.name;
    readFile(file, (content) => {
      try {
        const data = JSON.parse(content);
        followersList = parseFollowersJson(data);
        parsedFollowersUsernames.clear();
        followersList.forEach(item => parsedFollowersUsernames.add(item.username.toLowerCase()));
        addLog(`Loaded ${followersList.length} followers from ${file.name}`, 'info');
        checkCompareStatus();
      } catch (e) {
        addLog(`Error parsing followers file: ${e.message}`, 'danger');
        followersInfo.textContent = "Error parsing file";
      }
    });
  }
});

function setupDropzone(dropzone, fileInput, onFileSelect) {
  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      if (fileInput.multiple) {
        onFileSelect(null, true, e.target.files);
      } else {
        onFileSelect(e.target.files[0]);
      }
    }
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.add('active');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.remove('active');
    }, false);
  });

  dropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      fileInput.files = files;
      if (fileInput.multiple) {
        onFileSelect(null, true, files);
      } else {
        onFileSelect(files[0]);
      }
    }
  });
}

function readFile(file, callback) {
  const reader = new FileReader();
  reader.onload = (e) => callback(e.target.result);
  reader.readAsText(file);
}

// Helper to recursively find the first non-empty array within an object structure
function findArrayInObject(obj) {
  if (!obj || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) return obj;
  
  // Check direct properties
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      if (Array.isArray(obj[key]) && obj[key].length > 0) {
        return obj[key];
      }
    }
  }
  
  // Recurse into nested objects
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const val = obj[key];
      if (val && typeof val === 'object') {
        const found = findArrayInObject(val);
        if (found) return found;
      }
    }
  }
  return null;
}

function parseFollowingJson(data) {
  const list = findArrayInObject(data) || [];
  
  return list.map(item => {
    if (typeof item === 'string') {
      const cleanUsername = item.trim().replace(/^@/, '');
      return { username: cleanUsername, timestamp: null, href: `https://www.instagram.com/${cleanUsername}/` };
    }
    const stringListData = item.string_list_data && item.string_list_data[0];
    const username = ((stringListData && stringListData.value) || item.title || item.value || '').trim().replace(/^@/, '');
    const timestamp = (stringListData && stringListData.timestamp) || item.timestamp || null;
    let href = (stringListData && stringListData.href) || item.href || `https://www.instagram.com/${username}/`;
    if (href.includes('/_u/')) {
      href = `https://www.instagram.com/${username}/`;
    }
    return { username, timestamp, href };
  }).filter(item => {
    const lower = item.username.toLowerCase();
    const isHashtag = lower.startsWith('#') || item.href.includes('/explore/tags/');
    return item.username && !isHashtag;
  });
}

function parseFollowersJson(data) {
  const list = findArrayInObject(data) || [];
  
  return list.map(item => {
    if (typeof item === 'string') {
      const cleanUsername = item.trim().replace(/^@/, '');
      return { username: cleanUsername, timestamp: null };
    }
    const stringListData = item.string_list_data && item.string_list_data[0];
    const username = ((stringListData && stringListData.value) || item.title || item.value || '').trim().replace(/^@/, '');
    const timestamp = (stringListData && stringListData.timestamp) || item.timestamp || null;
    return { username, timestamp };
  }).filter(item => item.username);
}


function checkCompareStatus() {
  if (followingList.length > 0 && followersList.length > 0) {
    btnCompare.disabled = false;
  }
}

// Compare following vs followers
btnCompare.addEventListener('click', () => {
  addLog("Comparing lists...", "info");
  
  // Stats telemetry update
  statFollowing.textContent = followingList.length;
  statFollowers.textContent = followersList.length;

  // Log sample for debugging
  addLog(`[Debug] Sample Followers: ${followersList.slice(0, 5).map(u => u.username).join(', ')}`, 'warning');
  addLog(`[Debug] Sample Following: ${followingList.slice(0, 5).map(u => u.username).join(', ')}`, 'warning');

  // Filter who is not following back
  nonFollowersList = followingList.filter(user => {
    return !parsedFollowersUsernames.has(user.username.toLowerCase());
  }).map(user => ({
    ...user,
    status: 'pending' // 'pending' | 'queued' | 'processing' | 'success' | 'skipped'
  }));

  statNonFollowers.textContent = nonFollowersList.length;
  statUnfollowed.textContent = "0";

  addLog(`Found ${nonFollowersList.length} accounts not following back.`, 'success');
  
  // Save entire initial state to local storage
  saveStateToStorage(() => {
    renderTable();
    btnStart.disabled = false;
    btnReset.disabled = false;
  });
});

function saveStateToStorage(callback) {
  const state = {
    followingCount: followingList.length,
    followersCount: followersList.length,
    nonFollowers: nonFollowersList,
    unfollowedCount: 0,
    currentIndex: 0,
    logs: getLogs()
  };
  chrome.storage.local.set({ unfollowSession: state }, () => {
    if (callback) callback();
  });
}

function renderTable(filterQuery = '') {
  nonFollowersBody.innerHTML = '';
  
  const filtered = nonFollowersList.filter(user => 
    user.username.toLowerCase().includes(filterQuery.toLowerCase())
  );

  if (filtered.length === 0) {
    nonFollowersBody.innerHTML = `<tr><td colspan="4" class="empty-state">No accounts found.</td></tr>`;
    return;
  }

  filtered.forEach((user, index) => {
    const tr = document.createElement('tr');
    
    // Format timestamp
    let dateStr = 'Unknown';
    if (user.timestamp) {
      const date = new Date(user.timestamp * 1000);
      dateStr = date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    }

    // Row status badge
    let badgeClass = 'pending';
    let statusText = 'Pending';
    if (user.status === 'success') {
      badgeClass = 'success';
      statusText = 'Unfollowed';
    } else if (user.status === 'queued') {
      badgeClass = 'queue';
      statusText = 'Queued';
    } else if (user.status === 'processing') {
      badgeClass = 'processing';
      statusText = 'Processing';
    } else if (user.status === 'skipped') {
      badgeClass = 'skipped';
      statusText = 'Skipped';
    }

    // Row Actions
    let actionButtonsHtml = '';
    if (user.status === 'success') {
      actionButtonsHtml = `<span class="row-badge success">✓ Done</span>`;
    } else {
      actionButtonsHtml = `
        <div class="row-actions">
          <button class="btn-row unfollow-now" data-username="${user.username}">Unfollow Now</button>
          <button class="btn-row skip-toggle" data-username="${user.username}">${user.status === 'skipped' ? 'Enqueue' : 'Skip'}</button>
        </div>
      `;
    }

    tr.innerHTML = `
      <td><a href="${user.href}" target="_blank" class="user-link">@${user.username}</a></td>
      <td><span class="rel-date">${dateStr}</span></td>
      <td><span class="row-badge ${badgeClass}">${statusText}</span></td>
      <td>${actionButtonsHtml}</td>
    `;
    
    nonFollowersBody.appendChild(tr);
  });

  // Attach event listeners for row actions
  document.querySelectorAll('.unfollow-now').forEach(button => {
    button.addEventListener('click', (e) => {
      const username = e.target.getAttribute('data-username');
      unfollowImmediately(username);
    });
  });

  document.querySelectorAll('.skip-toggle').forEach(button => {
    button.addEventListener('click', (e) => {
      const username = e.target.getAttribute('data-username');
      toggleSkipUser(username);
    });
  });
}

// Filter lists on search input
searchInput.addEventListener('input', (e) => {
  renderTable(e.target.value);
});

// Queue State Variables (persisted to storage on change)
let queueStatus = 'idle'; // 'idle' | 'running' | 'paused' | 'error'
let currentIndex = 0;
let unfollowedCount = 0;
let currentTabId = null;
let queueTimeoutId = null;
let watchdogTimeoutId = null;
let nextActionTime = null;

let limits = {
  hourlyCount: 0,
  dailyCount: 0,
  hourlyResetTime: 0,
  dailyResetTime: 0
};

let currentConfig = {
  mode: 'auto',
  minDelay: 75,
  maxDelay: 120,
  limitHourly: 35,
  limitDaily: 120,
  labels: { labelFollowing: 'Following', labelUnfollow: 'Unfollow' }
};

// Row action helper: toggle skipped state
function toggleSkipUser(username) {
  const user = nonFollowersList.find(u => u.username === username);
  if (user) {
    user.status = user.status === 'skipped' ? 'pending' : 'skipped';
    addLog(`Updated @${username} status to ${user.status}`, 'muted');
    saveSessionState(() => {
      renderTable(searchInput.value);
    });
  }
}

// Row action helper: open and trigger unfollow for this user immediately
function unfollowImmediately(username) {
  addLog(`Requesting immediate manual/stealth unfollow for @${username}...`, 'info');
  
  // Read current config labels
  const labelFollowing = document.getElementById('label-following').value.trim() || "Following";
  const labelUnfollow = document.getElementById('label-unfollow').value.trim() || "Unfollow";

  const targetState = {
    username: username,
    mode: 'auto',
    labels: { labelFollowing, labelUnfollow },
    singleMode: true
  };

  chrome.storage.local.set({ currentTarget: targetState }, () => {
    chrome.tabs.create({ url: `https://www.instagram.com/${username}/`, active: true }, (tab) => {
      currentTabId = tab.id;
      
      // Temporary watchdog for single request
      if (watchdogTimeoutId) clearTimeout(watchdogTimeoutId);
      watchdogTimeoutId = setTimeout(() => {
        closeCurrentTab();
        addLog(`Single request to unfollow @${username} timed out.`, 'danger');
      }, 40000);
    });
  });
}

// Start Queue Session
btnStart.addEventListener('click', () => {
  // Grab settings
  const mode = document.getElementById('operation-mode').value;
  const minDelay = parseInt(document.getElementById('min-delay').value) || 75;
  const maxDelay = parseInt(document.getElementById('max-delay').value) || 120;
  const limitHourly = parseInt(document.getElementById('limit-hourly').value) || 35;
  const limitDaily = parseInt(document.getElementById('limit-daily').value) || 120;
  const labelFollowing = document.getElementById('label-following').value.trim() || "Following";
  const labelUnfollow = document.getElementById('label-unfollow').value.trim() || "Unfollow";

  if (minDelay >= maxDelay) {
    addLog("Warning: Min delay should be less than Max delay. Defaulting to safe defaults.", 'warning');
  }

  currentConfig = {
    mode,
    minDelay,
    maxDelay,
    limitHourly,
    limitDaily,
    labels: { labelFollowing, labelUnfollow }
  };

  addLog(`Starting session in ${mode === 'auto' ? 'Automated' : 'Manual'} Mode. Delays: ${minDelay}-${maxDelay}s. Limits: ${limitHourly}/hr, ${limitDaily}/day.`, 'info');
  startQueue();
});

// Pause Queue Session
btnPause.addEventListener('click', () => {
  pauseQueue('paused', 'Session paused by user.');
});

// Reset Queue Session
btnReset.addEventListener('click', () => {
  if (confirm("Are you sure you want to reset the session? This will clear the unfollow progress and logs.")) {
    resetQueue();
    
    // Clear local states
    followingList = [];
    followersList = [];
    nonFollowersList = [];
    parsedFollowersUsernames.clear();
    
    statFollowing.textContent = '0';
    statFollowers.textContent = '0';
    statNonFollowers.textContent = '0';
    statUnfollowed.textContent = '0';
    
    followingInfo.textContent = 'No file selected';
    followersInfo.textContent = 'No files selected';
    
    btnCompare.disabled = true;
    btnStart.disabled = true;
    btnPause.disabled = true;
    btnReset.disabled = true;

    sessionProgressText.textContent = '0 / 0';
    sessionProgressBar.style.width = '0%';
    timerDisplay.style.display = 'none';

    nonFollowersBody.innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">
          Please import your JSON files above and click "Compare Lists" to generate the queue.
        </td>
      </tr>
    `;

    clearLogs();
    addLog("Session reset successfully. Ready for new inputs.", "info");
  }
});

// Logging Helpers
function addLog(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  const logLine = document.createElement('div');
  logLine.className = `log-line ${type}`;
  logLine.textContent = `[${timestamp}] ${message}`;
  
  systemLogs.appendChild(logLine);
  systemLogs.scrollTop = systemLogs.scrollHeight;

  // Sync logs back to storage
  saveSessionState();
}

function getLogs() {
  return Array.from(systemLogs.querySelectorAll('.log-line')).map(el => ({
    text: el.textContent,
    className: el.className
  }));
}

function clearLogs() {
  systemLogs.innerHTML = '';
}

btnClearLogs.addEventListener('click', () => {
  clearLogs();
  addLog("Logs cleared.", "muted");
});

// Queue Controller Logic functions
function checkAndResetLimits() {
  const now = Date.now();
  
  // Hourly check
  if (limits.hourlyResetTime === 0 || now > limits.hourlyResetTime) {
    limits.hourlyCount = 0;
    limits.hourlyResetTime = now + (60 * 60 * 1000); // 1 hour from now
  }
  
  // Daily check
  if (limits.dailyResetTime === 0 || now > limits.dailyResetTime) {
    limits.dailyCount = 0;
    limits.dailyResetTime = now + (24 * 60 * 60 * 1000); // 24 hours from now
  }
}

function startQueue() {
  queueStatus = 'running';
  updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
  saveSessionState();
  processNextQueueItem();
}

function pauseQueue(targetStatus = 'paused', reason = '') {
  queueStatus = targetStatus;
  
  if (queueTimeoutId) {
    clearTimeout(queueTimeoutId);
    queueTimeoutId = null;
  }
  if (watchdogTimeoutId) {
    clearTimeout(watchdogTimeoutId);
    watchdogTimeoutId = null;
  }
  
  closeCurrentTab();
  nextActionTime = null;
  
  addLog(reason, targetStatus === 'error' ? 'danger' : 'warning');
  updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
  saveSessionState();
}

function resetQueue() {
  queueStatus = 'idle';
  currentIndex = 0;
  unfollowedCount = 0;
  nextActionTime = null;
  
  if (queueTimeoutId) clearTimeout(queueTimeoutId);
  if (watchdogTimeoutId) clearTimeout(watchdogTimeoutId);
  
  closeCurrentTab();
  
  chrome.storage.local.remove(['unfollowSession', 'currentTarget']);
}

function closeCurrentTab() {
  if (currentTabId !== null) {
    const tabToClose = currentTabId;
    currentTabId = null;
    chrome.tabs.remove(tabToClose, () => {
      if (chrome.runtime.lastError) {
        // Tab closed by user
      }
    });
  }
}

function processNextQueueItem() {
  if (queueStatus !== 'running') return;
  
  checkAndResetLimits();
  
  // Enforce limits
  if (limits.hourlyCount >= currentConfig.limitHourly) {
    const minutesLeft = Math.ceil((limits.hourlyResetTime - Date.now()) / 60000);
    pauseQueue('paused', `Hourly unfollow limit reached (${currentConfig.limitHourly}). Pausing for ${minutesLeft} minutes. Automation will auto-resume if you leave this tab open.`);
    
    // Auto-resume timer
    const delay = limits.hourlyResetTime - Date.now() + 5000;
    queueTimeoutId = setTimeout(() => {
      startQueue();
    }, delay);
    return;
  }

  if (limits.dailyCount >= currentConfig.limitDaily) {
    const hoursLeft = Math.ceil((limits.dailyResetTime - Date.now()) / (3600 * 1000));
    pauseQueue('paused', `Daily unfollow limit reached (${currentConfig.limitDaily}). Session suspended for ${hoursLeft} hours. Please try again tomorrow.`);
    return;
  }

  let nextIndex = currentIndex;
  while (nextIndex < nonFollowersList.length && (nonFollowersList[nextIndex].status === 'success' || nonFollowersList[nextIndex].status === 'skipped')) {
    nextIndex++;
  }
  currentIndex = nextIndex;

  if (currentIndex >= nonFollowersList.length) {
    queueStatus = 'idle';
    addLog("Successfully completed all accounts in the queue!", "success");
    nextActionTime = null;
    updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
    saveSessionState();
    return;
  }

  const targetUser = nonFollowersList[currentIndex];
  targetUser.status = 'processing';
  
  saveSessionState(() => {
    updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
    renderTable(searchInput.value);
    addLog(`Loading profile for @${targetUser.username}...`, 'info');
    
    const targetState = {
      username: targetUser.username,
      mode: currentConfig.mode,
      labels: currentConfig.labels
    };
    
    chrome.storage.local.set({ currentTarget: targetState }, () => {
      chrome.tabs.create({ url: targetUser.href, active: true }, (tab) => {
        currentTabId = tab.id;
        
        if (watchdogTimeoutId) clearTimeout(watchdogTimeoutId);
        watchdogTimeoutId = setTimeout(() => {
          handleActionFailure("Watchdog timeout (profile did not report success in 45s). Skipping to avoid stall.");
        }, 45000);
      });
    });
  });
}

function handleActionSuccess() {
  if (watchdogTimeoutId) {
    clearTimeout(watchdogTimeoutId);
    watchdogTimeoutId = null;
  }
  
  closeCurrentTab();
  
  const targetUser = nonFollowersList[currentIndex];
  if (targetUser) {
    targetUser.status = 'success';
  }
  unfollowedCount++;
  currentIndex++;
  
  limits.hourlyCount++;
  limits.dailyCount++;
  
  addLog(`Successfully unfollowed @${targetUser ? targetUser.username : 'unknown'}! Total unfollowed: ${unfollowedCount}`, 'success');
  
  const minDelay = currentConfig.minDelay;
  const maxDelay = currentConfig.maxDelay;
  const delaySec = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;
  
  nextActionTime = Date.now() + (delaySec * 1000);
  
  updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
  renderTable(searchInput.value);
  startCountdownTimer(nextActionTime);
  saveSessionState();
  
  addLog(`Waiting for ${delaySec} seconds before the next account (Safety Delay)...`, 'muted');
  
  if (queueTimeoutId) clearTimeout(queueTimeoutId);
  queueTimeoutId = setTimeout(() => {
    processNextQueueItem();
  }, delaySec * 1000);
}

function handleActionFailure(reason) {
  if (watchdogTimeoutId) {
    clearTimeout(watchdogTimeoutId);
    watchdogTimeoutId = null;
  }
  
  closeCurrentTab();
  
  const targetUser = nonFollowersList[currentIndex];
  if (targetUser) {
    targetUser.status = 'skipped';
  }
  currentIndex++;
  
  addLog(`Failed to unfollow @${targetUser ? targetUser.username : 'unknown'}: ${reason}`, 'danger');
  
  const delaySec = Math.floor(Math.random() * 11) + 10; // 10-20 seconds
  nextActionTime = Date.now() + (delaySec * 1000);
  
  updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
  renderTable(searchInput.value);
  startCountdownTimer(nextActionTime);
  saveSessionState();
  
  addLog(`Waiting ${delaySec}s before trying next queue item...`, 'muted');
  
  if (queueTimeoutId) clearTimeout(queueTimeoutId);
  queueTimeoutId = setTimeout(() => {
    processNextQueueItem();
  }, delaySec * 1000);
}

function saveSessionState(callback) {
  const state = {
    followingCount: followingList.length,
    followersCount: followersList.length,
    nonFollowers: nonFollowersList,
    unfollowedCount: unfollowedCount,
    currentIndex: currentIndex,
    queueStatus: queueStatus,
    nextActionTime: nextActionTime,
    limits: limits,
    currentConfig: currentConfig,
    logs: getLogs()
  };
  chrome.storage.local.set({ unfollowSession: state }, () => {
    if (callback) callback();
  });
}

// Restore State from chrome.storage on Startup
function restoreSession() {
  chrome.storage.local.get(['unfollowSession'], (result) => {
    if (result && result.unfollowSession) {
      const session = result.unfollowSession;
      nonFollowersList = session.nonFollowers || [];
      
      statFollowing.textContent = session.followingCount || '0';
      statFollowers.textContent = session.followersCount || '0';
      statNonFollowers.textContent = nonFollowersList.length;
      statUnfollowed.textContent = session.unfollowedCount || '0';
      
      // Populate lists count to enable buttons
      followingList = new Array(session.followingCount || 0);
      followersList = new Array(session.followersCount || 0);
      
      currentIndex = session.currentIndex || 0;
      unfollowedCount = session.unfollowedCount || 0;
      queueStatus = session.queueStatus || 'idle';
      limits = session.limits || limits;
      currentConfig = session.currentConfig || currentConfig;
      nextActionTime = session.nextActionTime || null;

      // Restore logs
      if (session.logs && session.logs.length > 0) {
        systemLogs.innerHTML = '';
        session.logs.forEach(log => {
          const div = document.createElement('div');
          div.className = log.className;
          div.textContent = log.text;
          systemLogs.appendChild(div);
        });
        systemLogs.scrollTop = systemLogs.scrollHeight;
      }

      renderTable();
      updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
      
      if (nonFollowersList.length > 0) {
        btnStart.disabled = false;
        btnReset.disabled = false;
      }

      // Resume timer if page was reloaded mid-queue
      if (queueStatus === 'running') {
        if (nextActionTime && nextActionTime > Date.now()) {
          startCountdownTimer(nextActionTime);
          const delay = nextActionTime - Date.now();
          if (queueTimeoutId) clearTimeout(queueTimeoutId);
          queueTimeoutId = setTimeout(() => {
            processNextQueueItem();
          }, delay);
        } else {
          processNextQueueItem();
        }
      }
    }
  });
}

// Function to update the controller buttons and states
function updateUIStatus(status, currentIndex, total, unfollowed) {
  extensionStatus.textContent = status.charAt(0).toUpperCase() + status.slice(1);
  extensionStatus.className = `status-badge ${status}`;

  statUnfollowed.textContent = unfollowed;

  if (total > 0) {
    sessionProgressText.textContent = `${currentIndex} / ${total}`;
    const pct = (currentIndex / total) * 100;
    sessionProgressBar.style.width = `${pct}%`;
  }

  if (status === 'running') {
    btnStart.disabled = true;
    btnPause.disabled = false;
    btnCompare.disabled = true;
  } else if (status === 'paused' || status === 'idle' || status === 'error') {
    btnStart.disabled = nonFollowersList.length === 0;
    btnPause.disabled = true;
    btnCompare.disabled = false;
  }
}

// Countdown timer display helper
let countdownInterval = null;
function startCountdownTimer(endTimeStamp) {
  if (countdownInterval) clearInterval(countdownInterval);
  timerDisplay.style.display = 'flex';

  function updateTimer() {
    const now = Date.now();
    const diff = Math.ceil((endTimeStamp - now) / 1000);
    if (diff <= 0) {
      timerCountdown.textContent = '00s';
      clearInterval(countdownInterval);
    } else {
      const mins = Math.floor(diff / 60);
      const secs = diff % 60;
      timerCountdown.textContent = `${mins > 0 ? mins + 'm ' : ''}${secs}s`;
    }
  }

  updateTimer();
  countdownInterval = setInterval(updateTimer, 1000);
}

// Handle runtime messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'UNFOLLOW_SUCCESS') {
    if (queueStatus === 'running' && nonFollowersList[currentIndex] && message.username === nonFollowersList[currentIndex].username) {
      handleActionSuccess();
    } else {
      // Single request success
      if (watchdogTimeoutId) clearTimeout(watchdogTimeoutId);
      closeCurrentTab();
      addLog(`Successfully unfollowed @${message.username} (Immediate request)!`, 'success');
      
      const matched = nonFollowersList.find(u => u.username === message.username);
      if (matched && matched.status !== 'success') {
        matched.status = 'success';
        unfollowedCount++;
        saveSessionState();
        updateUIStatus(queueStatus, currentIndex, nonFollowersList.length, unfollowedCount);
        renderTable(searchInput.value);
      }
    }
    sendResponse({ success: true });
  } else if (message.action === 'UNFOLLOW_FAILED') {
    if (queueStatus === 'running' && nonFollowersList[currentIndex] && message.username === nonFollowersList[currentIndex].username) {
      handleActionFailure(message.reason);
    } else {
      // Single request failed
      if (watchdogTimeoutId) clearTimeout(watchdogTimeoutId);
      closeCurrentTab();
      addLog(`Failed immediate unfollow for @${message.username}: ${message.reason}`, 'danger');
    }
    sendResponse({ success: true });
  }
});

// Run restoration on load
document.addEventListener('DOMContentLoaded', restoreSession);
