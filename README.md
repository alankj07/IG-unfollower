# 🛡️ InstaSafe Unfollow Assistant

InstaSafe is a privacy-first, secure Chrome Extension designed to identify accounts you follow that do not follow you back on Instagram, and help you unfollow them safely.

Unlike third-party sites or Python command-line tools (which require sharing your password, or use flagged automated browsers that trigger immediate bans), InstaSafe runs **entirely inside your regular, logged-in Google Chrome browser**. It looks to Instagram exactly like a human reviewing profiles on their desktop.

---

## ✨ Features

- **100% Local & Private**: Your credentials are never shared. Your follower lists are parsed client-side in your own browser.
- **Two Safety Modes**:
  - **Fully Automated Mode**: Opens profiles in tabs, simulates human reading (scrolling), hovers and clicks buttons, and handles timeouts automatically.
  - **Assisted Manual Mode**: Automatically manages the queue and opens tabs, but prompts you to click "Following" -> "Unfollow" manually, then automatically closes the tab and proceeds. (Completely undetectable!).
- **Dynamic Safety Delays**: Random intervals (e.g. 45–90 seconds) between actions to break robotic footprints.
- **Strict Limiters**: Custom hourly and daily limits to stay under Instagram's rate thresholds.
- **Localization Resilience**: Supports translations. Works on Instagram interfaces in English, Spanish, French, Arabic, Hindi, etc., by typing your local button labels.

---

## 🚀 Setup Instructions

### Step 1: Download Your Instagram Information
To generate the lists of followers and following, request your data from Instagram:
1. Open Instagram on your phone or desktop, go to your **Settings** -> **Accounts Center**.
2. Click **Your information and permissions** -> **Download your information**.
3. Choose **Download or transfer information**.
4. Select **Some of your information**.
5. Scroll down to the *Connections* category and select **Followers and following** (this ensures the file download is small and generated in minutes).
6. Select **Download to device**.
7. Change the **Format** from HTML to **JSON** (Important!).
8. Set the Date Range to **All time** and click **Submit Request**.
9. Instagram will generate the ZIP file in a few minutes. Check your email or return to the page to download the ZIP file. Extract it on your computer.

### Step 2: Install the Chrome Extension
1. Open Google Chrome.
2. In the URL bar, go to `chrome://extensions/`.
3. Toggle the **Developer mode** switch in the top-right corner to **ON**.
4. Click the **Load unpacked** button in the top-left corner.
5. Select the folder where you saved this project (`c:\Users\LENOVO\OneDrive\Desktop\I unfollow`).
6. The extension **InstaSafe Unfollow Assistant** will appear on your list.

### Step 3: Run the Dashboard
1. Click the Puzzle icon (Extensions list) in Chrome and find **InstaSafe Unfollow Assistant**.
2. Click it. A new browser tab will open containing the **InstaSafe Dashboard**.
3. *Recommendation: Pin this dashboard tab.*

---

## ⚙️ How to Use

1. **Upload Files**:
   - Drag and drop your extracted `following.json` file (found in `connections/followers_and_following/following.json`) to the left dropzone.
   - Drag and drop your `followers_1.json` file (found in `connections/followers_and_following/followers_1.json`) to the right dropzone. *(If you have multiple followers files like `followers_2.json`, select all of them together and drag them in).*
2. **Compare Lists**: Click the purple **Compare Lists** button. The statistics cards and list table will immediately populate with all users who do not follow you back.
3. **Configure Safety Limits**:
   - **Min Delay / Max Delay**: Recommended: `45` to `90` seconds. (Do not set lower than `30` seconds).
   - **Max / Hour**: Recommended: `12`. (Never go above `30` per hour).
   - **Max / Day**: Recommended: `60`. (Never go above `150` per day).
4. **Choose Execution Mode**:
   - *Assisted Manual* is the absolute safest mode as it handles everything except the final click.
   - *Fully Automated* handles the clicks for you.
5. **Start Session**: Click **▶ Start Session**.
   - A new tab will open for the first profile.
   - The extension will wait, scroll, and click unfollow (or wait for your click).
   - Once completed, the tab will close, a countdown timer will show on the dashboard, and after the safety delay, the next user will load.
   - You can pause or reset the session at any time.

---

## 🛡️ Recommended Safety Practices

To protect your Instagram account from warning flags:
1. **Never rush**: It is better to unfollow 50 accounts a day over 5 days than 250 in a single day.
2. **Do not browse Instagram on your phone** while the automated extension is running. Simultaneous requests from different user-agents/devices look highly suspicious.
3. **Keep the tab visible**: If you run Chrome in the background, don't minimize Chrome entirely. Keep the dashboard tab open in an active browser window. You can drag the browser window to a secondary monitor or resize it so it does not interfere with your work.
4. **Language Check**: If your Instagram is not in English, click the *Language & Button Settings* accordion and type the exact translations for "Following" and "Unfollow" matching what appears in your browser.
