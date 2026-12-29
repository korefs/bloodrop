<h1 align="center">Bloodrop</h1>

<p align="center">
  <strong>Send a file straight from your computer. The other person only needs a browser.</strong><br>
  No account, and no copy left in the cloud. Written in <a href="https://github.com/anomalyco/blood">Blood</a>.
</p>

<p align="center">
  <a href="#share-a-file">Share a file</a> ·
  <a href="#when-to-use-the-cloud">When to use the cloud</a> ·
  <a href="#privacy">Privacy</a> ·
  <a href="#development">Development</a>
</p>

![The Bloodrop panel sharing a file, next to the recipient's browser with the button that starts the download](docs/bloodrop.png)

The app runs on **64-bit Windows 10 and 11**. The recipient can use any system with a current browser. It was tested on Windows 11 and Chrome.

Both the app and the download page support **English, Português (Brasil), Español and 简体中文**. The app follows Windows and the download page follows your browser. Both default to English if your language is unavailable. Choose **Settings → Language** in the app or use the menu at the top of the download page. Each side remembers its own choice.

[Download Bloodrop for Windows x64](https://github.com/korefs/bloodrop/releases/latest/download/Bloodrop-windows-x64.zip) or [build it yourself](#development). Extract the entire ZIP and run `Bloodrop.exe`. Keep `datachannel.dll` next to it.

## Share a file

1. **Pick the file.** Open Bloodrop from its icon next to the clock and drag a file onto the panel, or click **Select files**.
2. **Send the link.** Click **Share**, then **Copy link**. Every share has its own link.
3. **Receive it in the browser.** The other person opens the link, clicks **Receive via P2P** and, at the end, **Save file**.

> [!IMPORTANT]
> **Keep Bloodrop running until the other person finishes.** You can close the panel, because sharing continues from the tray icon. Don't move or edit the file in the meantime.

### If the transfer doesn't start

| What you see | What to do |
| --- | --- |
| **You need a link** | The address is incomplete. Copy the link again and send all of it, including `#magnet=…`. |
| **No peers** | Nobody has connected yet. Check that the other person clicked **Receive via P2P**. |
| **Connection interrupted** | Check that Bloodrop is still running, then click **Try again**. Some networks block direct connections. In that case, use the cloud. |

Folders and empty files can't be shared. Zip a folder before sending it.

## When to use the cloud

Use the cloud if you need to turn your computer off before the download, or if the network blocks direct connections. Click **Cloud** on the file, choose a provider and confirm with **Upload copy**. Bloodrop never uploads a copy without that confirmation.

- **If the upload works**, direct sharing stops and you need to send the **new link**. The old one no longer works.
- **If it fails**, direct sharing carries on as before.

Set providers up in **Settings → Connections**:

<details>
<summary><strong>Google Drive</strong> · connect an account</summary>

1. In Google Cloud, enable the Google Drive API, set up the consent screen and create an OAuth client of type **Desktop app**.
2. In Bloodrop, open **Google Drive** and enter the **Client ID** and **Client secret**. They can also come from the `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` environment variables.
3. Click **Connect Google Drive** and authorize it in the browser.

The app can only reach files that it uploads itself (`drive.file` scope), and it lets anyone with the link read them. Your organization may block that permission.

</details>

<details>
<summary><strong>S3-compatible storage and Supabase</strong> · set up a bucket</summary>

Use a separate bucket with public read access, and keys that can only reach that bucket. S3-compatible services need their HTTPS endpoint. Supabase needs the project identifier. If another domain serves the files, fill in **Public base URL (optional)**.

**Test connection** writes and deletes a small file when the service refuses a plain query.

</details>

<details>
<summary><strong>0x0.st</strong> · public hosting, no account</summary>

Don't send anything private this way. Check the [service's limits and retention period](https://0x0.st/) first.

</details>

## Privacy

**Anyone with the link can download the file.** Protect sensitive files with a password and send the password through another channel.

- **Route:** direct shares go from your computer to the browser over WebRTC, encrypted in transit. Public trackers only introduce the two sides.
- **IP address:** participants, the trackers and the STUN server used to connect can see your IP address.
- **Link:** the file's name and identifier come after the `#`, a part that browsers don't send to the server.
- **Ending a share:** Click **Stop**, remove the file from the list or quit the app to disable a direct link. Copies already in the cloud stay there.
- **Settings:** they are stored in `%USERPROFILE%\.bloodrop\config.json`. Windows encrypts the Google authorization. **S3 keys and the Google client secret are not encrypted**, so don't share that file. If there is an `%USERPROFILE%\.fastdrop\config.json`, the first launch imports its history and settings.

## Limitations

- **The program isn't signed.** Windows may show a warning the first time you open it. During development, Microsoft Defender also blocked a test build after **Start with Windows** was turned on (`Behavior:Win32/Persistence.A!ml`). Sign the program before distributing it.
- **Updates are manual.** The app tells you about a new version and opens the download page.
- **Blood is still experimental**, especially on Windows, so tool versions are pinned.

## Development

You need Windows, Git, CMake, Visual Studio 2022 with the C++ tools, [Blood 0.0.26](https://github.com/anomalyco/blood) and LLVM (tested with 23.1.7).

```powershell
.\tools\setup.ps1    # once: builds the WebRTC library into app\vendor
.\tools\build.ps1    # creates build\bloodrop and build\receiver
.\build\bloodrop\Bloodrop.exe
```

To distribute the app, send the whole `build\bloodrop` folder. `datachannel.dll` must stay next to the program.

| Command | Result |
| --- | --- |
| `blood check` | Type-checks the whole project. |
| `blood test core --engine native` | Tests links, the BitTorrent protocol, S3 signatures and Google sign-in. |
| `blood test app --engine native` | Tests the panel, language preferences, history and imported settings. |
| `node --test tools/languages.test.mjs` | Checks the download page translations and locale selection (Node.js 22.7+). |
| `.\tools\build.ps1 app` | Builds only the app. |
| `.\tools\build.ps1 receiver` | Builds only the receiver. |

### Project layout

| Folder | Contents |
| --- | --- |
| [`core`](core) | Links, protocol and signatures. Pure code shared by the app and the receiver. |
| [`app`](app) | The Windows app: panel, tray icon, P2P sharing and cloud providers. |
| [`receiver`](receiver) | The page that receives files, compiled to WebAssembly. Browsers only offer WebRTC and storage to JavaScript, so [`host.js`](receiver/web/host.js) connects the two. |
| [`tools`](tools) | Setup and build scripts. |

The app uses [libdatachannel](https://github.com/paullouisageneau/libdatachannel) for WebRTC. Library licenses ship with the app in `licenses`.

### Test both sides on one computer

```powershell
python -m http.server 5174 --directory build\receiver
```

Share a file and, in the copied link, replace `https://bdrop.kore.rest/receiver` with `http://localhost:5174/`, keeping `#magnet=…`. This still uses the public trackers.

<details>
<summary><strong>Publish the receiver on Cloudflare Workers</strong></summary>

Build the receiver on Windows and deploy only the static files in `build\receiver` to the `bloodrop` Worker.

```powershell
.\tools\build.ps1 receiver
npx wrangler deploy --name bloodrop --assets build\receiver --domain bdrop.kore.rest --compatibility-date 2026-12-01
```

The build includes `receiver.html` so the download page is available at `/receiver`. To use another domain, change both `--domain` and `RECEIVER_URL` in [`core/share.blood`](core/share.blood) and rebuild the app. If you change the trackers, also update the security policy in [`receiver/web/_headers`](receiver/web/_headers).

</details>

---

[Repository](https://github.com/korefs/bloodrop) · MIT License
