import { existsSync, readFileSync } from 'node:fs';

function requireGate(condition, message) {
  if (!condition) throw new Error(message);
}

const config = JSON.parse(readFileSync('capacitor.config.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const bridge = readFileSync('src/mobile-native-entry.js', 'utf8');
const androidGradle = readFileSync('android/app/build.gradle', 'utf8');
const iosProject = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');

requireGate(config.appId === 'com.mercatax.ivupr', 'Capacitor appId mismatch');
requireGate(config.appName === 'MercaTax IVU PR', 'Capacitor appName mismatch');
requireGate(config.webDir === 'www', 'Capacitor webDir must be local www');
requireGate(!config.server?.url, 'Remote server.url is prohibited');
const ota = config.plugins?.OtaKit;
requireGate(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ota?.appId || ''), 'Set the dedicated MercaTax IVU PR OtaKit appId before native distribution');
requireGate(ota.appId !== 'e1cbdd55-89ff-4a94-ab0f-14471f9a22b2', 'Never use the UpPaidPR OtaKit app ID');
requireGate(ota.runtimeVersion === '1.0.2' && ota.channel === 'production' && ota.launchPolicy === 'apply-staged' && ota.resumePolicy === 'shadow' && ota.runtimePolicy === 'apply-staged', 'OTA compatibility or safe launch policy mismatch');
requireGate(pkg.dependencies?.['@otakit/capacitor-updater'] === '3.4.0', 'OTA plugin version mismatch');
requireGate(bridge.includes('OtaKit.notifyAppReady()') && bridge.includes('mercatax-vnext-ready'), 'OTA healthy boot handshake missing');
requireGate(existsSync('android/app/src/main/AndroidManifest.xml'), 'Android project missing');
requireGate(existsSync('ios/App/App/Info.plist'), 'iOS project missing');
requireGate(/applicationId\s*(?:=\s*)?["']com\.mercatax\.ivupr["']/.test(androidGradle), 'Android applicationId mismatch');
requireGate(/versionCode\s*(?:=\s*)?3\b/.test(androidGradle), 'Android versionCode must be 3');
requireGate(/versionName\s*(?:=\s*)?["']1\.0\.2["']/.test(androidGradle), 'Android versionName must be 1.0.2');
requireGate(/PRODUCT_BUNDLE_IDENTIFIER = com\.mercatax\.ivupr;/.test(iosProject), 'iOS bundle identifier mismatch');
requireGate(/MARKETING_VERSION = 1\.0\.0;/.test(iosProject), 'iOS marketing version must be 1.0.0');
requireGate(/CURRENT_PROJECT_VERSION = 2;/.test(iosProject), 'iOS build number must be 2');

for (const name of [
  '@capacitor/core',
  '@capacitor/android',
  '@capacitor/ios',
  '@capacitor/app',
  '@capacitor/browser',
  '@capacitor/filesystem',
  '@capacitor/local-notifications',
  '@capacitor/network',
  '@capacitor/preferences',
  '@capacitor/share',
  '@capacitor/splash-screen'
]) {
  requireGate(pkg.dependencies?.[name] || pkg.devDependencies?.[name], `Missing ${name}`);
}

for (const forbidden of ['firebase', '@supabase/supabase-js', '@capacitor/push-notifications']) {
  requireGate(!pkg.dependencies?.[forbidden] && !pkg.devDependencies?.[forbidden], `Forbidden dependency present: ${forbidden}`);
}

for (const marker of [
  'indexedDB.open',
  'Preferences.get',
  'LocalNotifications.checkPermissions',
  'LocalNotifications.requestPermissions',
  'permission-denied',
  'Filesystem.writeFile',
  'Filesystem.readFile',
  'Share.share',
  'Browser.open',
  "App.addListener('appStateChange'",
  "Network.addListener('networkStatusChange'",
  'openWhatsAppMessage',
  'downloadReportHtml'
]) {
  requireGate(bridge.includes(marker), `Bridge capability missing: ${marker}`);
}

requireGate(existsSync('android/app/src/main/res/mipmap-hdpi'), 'Android native icon assets missing');
requireGate(existsSync('ios/App/App/Assets.xcassets/AppIcon.appiconset'), 'iOS native icon assets missing');
requireGate(existsSync('ios/App/App/Assets.xcassets/Splash.imageset'), 'iOS splash assets missing');

console.log('Mobile R1-B foundation gate PASS');
