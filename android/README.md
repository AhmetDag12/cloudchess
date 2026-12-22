# Build CloudChess for Android

CloudChess uses the Android system WebView to run the installed React client. The APK bundles the board, study materials, local puzzles, opening database and Stockfish. It works on Android 7.0 (API 24) or later with an updated Android System WebView. Target SDK is 35. The binary is architecture-independent.

| Setting | Value |
| --- | --- |
| Application ID | `online.cloudchess.app` |
| Version | 5.5.0 (50500) |
| Android permission | `android.permission.INTERNET` |
| Signing certificate SHA-256 | `bc59df36a2bae993cda9e665369704e159ba781444cc743f0472c9940a88cf3c` |

## Build from source

Use Linux, JDK 17 or 21, Node.js 22.18+ or 24, npm, zip, Android SDK Platform 35 and Build Tools 35.0.0. Run these commands at the repository root. Supply the actual SDK path on your machine.

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
npm ci
npm run typecheck
bash android/build.sh
```

The build compiles the Android client and native activity using Vite, AAPT2, javac and D8. The unsigned APK is under `android/build`. Never distribute an unsigned APK. For a release, set `CLOUDCHESS_KEYSTORE` and `CLOUDCHESS_PASSWORD_FILE` to private absolute paths outside this repository and run the build again. The PKCS12 alias is `cloudchess`. Store an independent, encrypted backup. Android updates require the original key and an increasing version code. Independent distributors should create their own key and publish their certificate fingerprint.

```sh
cd android/build
sha256sum -c CloudChess-5.5.0.apk.sha256
"$ANDROID_HOME/build-tools/35.0.0/apksigner" verify --verbose --print-certs CloudChess-5.5.0.apk
adb install -r CloudChess-5.5.0.apk
```

To check the APK contents and run guest navigation, offline puzzle and file transfer tests against its packaged assets, install Python Playwright and Chromium. From the repository root, run the following command.

```sh
python android/check-apk.py android/build/CloudChess-5.5.0.apk
```

The browser checks run against a local HTTP fixture. Test native navigation and the Android document picker on a device or emulator as well.

## Offline and account behavior

The client serves its installed assets on the CloudChess HTTPS origin. The system picker handles local PGN, image and backup transfers. No general filesystem or camera permissions are requested. Android system backup is disabled. Export a local backup before uninstalling. Keep private backups out of public repositories.

An internet connection is required for account access, live play, remote databases and TV. Maia's ONNX weights are excluded from the package because the model card has no separate license label. When requested, the model is downloaded from CloudChess and checked against a pinned digest. Offline bot play uses Stockfish. The APK supports password login. Use a personal Lichess token for the board integration. Google login and browser-based OAuth remain available on the website.

## Distributing via Droid-ify

Droid-ify reads signed F-Droid repositories. A standalone APK or GitHub download URL is insufficient as a repository URL. To operate your own feed, follow the [F-Droid repository guide](https://f-droid.org/en/docs/Setup_an_F-Droid_App_Repo/). Keep the repository signing key separate from the APK signing key. Put the signed APK into the repository's `repo/` directory, add localized metadata from [fastlane](../fastlane/metadata/android), generate and sign the index with `fdroid update`, then publish the public repository directory over HTTPS. Share the repository URL and its **index certificate fingerprint**. Keep private keys, passwords, backups and configuration files offline.

An independent feed does not imply inclusion in F-Droid's official catalog. Review dependencies and licensing and follow [F-Droid's inclusion policy](https://f-droid.org/en/docs/Inclusion_Policy/) before submitting to that catalog.

## Troubleshooting startup

The APK relies on a functioning Android System WebView. If the first screen is still empty after 20 seconds, the app displays native controls to wait, retry or open CloudChess in the default browser. On Android 8 or later the same controls are available when Android reports a renderer crash. Update Android System WebView before retrying. Browser storage is separate and opening the website requires a network connection.
