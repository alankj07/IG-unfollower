// Content Script - Safe Instagram Automation Client
(function() {
  // Prevent double injection
  if (window.hasInstaSafeRun) return;
  window.hasInstaSafeRun = true;

  // Extract username from current profile URL
  // Format: https://www.instagram.com/username/
  function getProfileUsername() {
    const pathParts = window.location.pathname.split('/').filter(p => p.length > 0);
    if (pathParts.length > 0) {
      // Ignore main paths like 'direct', 'explore', 'developer', etc.
      const excluded = ['explore', 'reels', 'stories', 'direct', 'emails', 'accounts', 'developer', 'about', 'legal'];
      if (!excluded.includes(pathParts[0])) {
        return pathParts[0];
      }
    }
    return null;
  }

  // Inject beautiful status overlay
  let overlayEl = null;
  function injectStatusOverlay(username, mode) {
    if (overlayEl) overlayEl.remove();

    overlayEl = document.createElement('div');
    overlayEl.id = 'instasafe-status-overlay';
    
    // Modern Glassmorphism styling injected inline
    overlayEl.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 999999;
      background: rgba(15, 15, 20, 0.85);
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 12px;
      padding: 16px 20px;
      width: 320px;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5), 0 0 15px rgba(139, 92, 246, 0.15);
      color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 14px;
      line-height: 1.4;
      pointer-events: none;
      transition: opacity 0.3s;
    `;

    const modeText = mode === 'auto' ? 'Automated Mode (Stealth Clicks)' : 'Manual Assisted Mode';
    const modeBadgeColor = mode === 'auto' ? '#8b5cf6' : '#f59e0b';
    
    overlayEl.innerHTML = `
      <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 10px;">
        <span style="font-size: 18px;">🛡️</span>
        <strong style="font-size: 15px; font-weight: 700; background: linear-gradient(135deg, #a78bfa, #ec4899); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">InstaSafe Assistant</strong>
      </div>
      <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; padding: 2px 6px; border-radius: 4px; background: ${modeBadgeColor}; color: #fff; display: inline-block; margin-bottom: 12px; font-weight: 700;">
        ${modeText}
      </div>
      <div style="margin-bottom: 8px;">Target: <strong style="color: #c084fc;">@${username}</strong></div>
      <div id="instasafe-step-text" style="color: #a1a1aa; font-size: 13px; font-style: italic;">
        Initializing safety checks...
      </div>
    `;

    document.body.appendChild(overlayEl);
  }

  function updateStatusStep(text, isAlert = false) {
    const stepTextEl = document.getElementById('instasafe-step-text');
    if (stepTextEl) {
      stepTextEl.textContent = text;
      stepTextEl.style.color = isAlert ? '#f87171' : '#a1a1aa';
    }
  }

  // Locate Following button on the profile page
  function findFollowingButton(followingLabel) {
    const buttons = Array.from(document.querySelectorAll('button'));
    
    // Match exact text (case insensitive)
    for (const btn of buttons) {
      const text = btn.textContent.trim();
      if (text.toLowerCase() === followingLabel.toLowerCase()) {
        return btn;
      }
    }
    
    // Match partial text (e.g. contains label)
    for (const btn of buttons) {
      const text = btn.textContent.trim();
      if (text.toLowerCase().includes(followingLabel.toLowerCase())) {
        return btn;
      }
    }

    // Try finding the button that contains a checkmark SVG or user-check icon 
    // commonly associated with "Following" or profile relations
    for (const btn of buttons) {
      const svg = btn.querySelector('svg');
      if (svg) {
        const ariaLabel = btn.getAttribute('aria-label') || '';
        const title = btn.getAttribute('title') || '';
        if (ariaLabel.toLowerCase().includes('following') || title.toLowerCase().includes('following')) {
          return btn;
        }
      }
    }
    
    return null;
  }

  // Locate the confirmation Unfollow button inside the dialog
  function findUnfollowButton(unfollowLabel) {
    // Look inside modals / role="dialog" elements first
    const dialog = document.querySelector('[role="dialog"]') || document.body;
    
    // Query a broad range of elements since Instagram's popup menu uses div/span instead of standard buttons
    const candidates = Array.from(dialog.querySelectorAll('button, [role="button"], span, div, li'));
    
    // 1. First pass: look for exact text match
    for (const el of candidates) {
      const text = el.textContent.trim();
      if (text.toLowerCase() === unfollowLabel.toLowerCase()) {
        return el;
      }
    }

    // 2. Second pass: look for partial text match
    for (const el of candidates) {
      const text = el.textContent.trim();
      if (text.toLowerCase().includes(unfollowLabel.toLowerCase())) {
        return el;
      }
    }

    return null;
  }

  // Check if we are already NOT following this user
  function isAlreadyUnfollowed() {
    const buttons = Array.from(document.querySelectorAll('button'));
    for (const btn of buttons) {
      const text = btn.textContent.trim().toLowerCase();
      if (text === 'follow' || text === 'follow back' || text === 'requested') {
        return true;
      }
    }
    return false;
  }

  // Simulate human-like scrolling
  async function simulateHumanScroll() {
    return new Promise((resolve) => {
      updateStatusStep("Simulating human review (scrolling)...");
      const scrollAmt = Math.floor(Math.random() * 150) + 150; // Scroll 150-300px
      
      // Scroll down
      window.scrollBy({ top: scrollAmt, behavior: 'smooth' });
      
      setTimeout(() => {
        // Scroll back up
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(resolve, 1500);
      }, 1800);
    });
  }

  // Main Orchestrator
  async function init() {
    const currentUsername = getProfileUsername();
    if (!currentUsername) return;

    // Check if background worker registered a target for this tab
    chrome.storage.local.get(['currentTarget'], async (result) => {
      if (!result || !result.currentTarget) return;
      
      const target = result.currentTarget;
      
      // Safety safeguard: only execute if the active page matches the targets name
      if (target.username.toLowerCase() !== currentUsername.toLowerCase()) {
        return; 
      }

      console.log(`[InstaSafe] Active target matched: @${target.username}`);
      injectStatusOverlay(target.username, target.mode);

      // Verify if already unfollowed
      if (isAlreadyUnfollowed()) {
        updateStatusStep("Already not following this user. Skipping!");
        setTimeout(() => {
          chrome.runtime.sendMessage({ action: 'UNFOLLOW_SUCCESS', username: target.username });
        }, 2000);
        return;
      }

      // Safe Delay before starting actions
      updateStatusStep("Waiting safety page-load buffer...");
      await new Promise(r => setTimeout(r, Math.random() * 2000 + 2000));

      if (target.mode === 'auto') {
        runAutoMode(target);
      } else {
        runManualMode(target);
      }
    });
  }

  // Fully Automated Automation Mode
  async function runAutoMode(target) {
    try {
      // 1. Scroll page to simulate reading
      await simulateHumanScroll();

      // 2. Locate Following Button
      updateStatusStep("Searching for 'Following' button...");
      const followingBtn = findFollowingButton(target.labels.labelFollowing);
      
      if (!followingBtn) {
        // Re-check already unfollowed to see if state changed
        if (isAlreadyUnfollowed()) {
          updateStatusStep("Already unfollowed.");
          chrome.runtime.sendMessage({ action: 'UNFOLLOW_SUCCESS', username: target.username });
          return;
        }
        throw new Error("Could not locate 'Following' button. Text labels may need updates.");
      }

      // Human-like pause before click
      updateStatusStep("Hovering on button...");
      followingBtn.style.outline = "2px solid #a78bfa";
      await new Promise(r => setTimeout(r, Math.random() * 1500 + 1000));

      // Click "Following"
      updateStatusStep("Clicking 'Following'...");
      followingBtn.click();

      // 3. Wait for Dialog Confirm to pop up
      updateStatusStep("Waiting for confirmation popup...");
      let unfollowConfirmBtn = null;
      for (let i = 0; i < 10; i++) { // Poll for up to 5 seconds
        await new Promise(r => setTimeout(r, 500));
        unfollowConfirmBtn = findUnfollowButton(target.labels.labelUnfollow);
        if (unfollowConfirmBtn) break;
      }

      if (!unfollowConfirmBtn) {
        throw new Error("Confirmation dialog did not appear.");
      }

      // Human-like pause on popup
      updateStatusStep("Selecting 'Unfollow'...");
      unfollowConfirmBtn.style.outline = "2px solid #ef4444";
      await new Promise(r => setTimeout(r, Math.random() * 1200 + 800));

      // Click confirmation button
      unfollowConfirmBtn.click();
      updateStatusStep("Confirming unfollow request...");

      // 4. Verification Check
      await new Promise(r => setTimeout(r, 3000)); // Wait for server to process
      if (isAlreadyUnfollowed()) {
        updateStatusStep("Successfully unfollowed!", false);
        chrome.runtime.sendMessage({ action: 'UNFOLLOW_SUCCESS', username: target.username });
      } else {
        throw new Error("Action completed but profile status did not change to Unfollowed.");
      }

    } catch (error) {
      updateStatusStep(error.message, true);
      console.error("[InstaSafe Error]", error);
      setTimeout(() => {
        chrome.runtime.sendMessage({
          action: 'UNFOLLOW_FAILED',
          username: target.username,
          reason: error.message
        });
      }, 3000);
    }
  }

  // Assisted Manual Mode
  function runManualMode(target) {
    updateStatusStep("Awaiting manual unfollow click. The extension will resume when complete...");
    
    // Visual indicators for manual clicking
    const followingBtn = findFollowingButton(target.labels.labelFollowing);
    if (followingBtn) {
      followingBtn.style.animation = "instasafe-glow 1.5s infinite alternate";
      
      // Inject keyframe animation for visual guidance
      const style = document.createElement('style');
      style.innerHTML = `
        @keyframes instasafe-glow {
          from { box-shadow: 0 0 4px #8b5cf6, inset 0 0 4px #8b5cf6; }
          to { box-shadow: 0 0 16px #db2777, inset 0 0 8px #db2777; outline: 2px solid #ec4899; }
        }
      `;
      document.head.appendChild(style);
    }

    // Set up check loop (every 1 second) to detect when the status updates to Follow
    const checkInterval = setInterval(() => {
      if (isAlreadyUnfollowed()) {
        clearInterval(checkInterval);
        updateStatusStep("Detected manual unfollow! Advancing...");
        
        setTimeout(() => {
          chrome.runtime.sendMessage({ action: 'UNFOLLOW_SUCCESS', username: target.username });
        }, 1500);
      }
    }, 1000);

    // Safety timeout: stop checking if page left open and user inactive
    setTimeout(() => {
      clearInterval(checkInterval);
    }, 180000); // 3 minutes timeout
  }

  // Run initialization
  init();
})();
