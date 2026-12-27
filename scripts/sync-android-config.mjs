import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function readSafeGit(cmd) {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString('utf8')
      .trim();
  } catch {
    return '';
  }
}

function normalizeVersionName(raw) {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^refs\/tags\//i, '')
    .replace(/^v(?=\d)/i, '');
  return cleaned;
}

function readExistingVersionCode() {
  const groovyPath = path.join('android', 'app', 'build.gradle');
  const ktsPath = path.join('android', 'app', 'build.gradle.kts');
  for (const filePath of [groovyPath, ktsPath]) {
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    // Match marker-injected default first if present, then literal versionCode
    const markerMatch = raw.match(/ANDROID_VERSION_CODE['"]?\s*\)\s*\?\:\s*['"](\d+)['"]/);
    if (markerMatch) {
      const n = Number.parseInt(markerMatch[1], 10);
      if (Number.isFinite(n) && n > 0) return n;
    }
    const directMatch = raw.match(/^\s*versionCode\s*=?\s*(\d+)\s*$/m);
    if (directMatch) {
      const n = Number.parseInt(directMatch[1], 10);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return 0;
}

function compareSemver(a, b) {
  const pa = String(a || '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  const pb = String(b || '').split('.').map((n) => Number.parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] || 0;
    const vb = pb[i] || 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

function resolveVersionMeta() {
  const pkgPath = path.resolve('package.json');
  const pkgVersion = fs.existsSync(pkgPath)
    ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version
    : '';

  const commitCountRaw = Number.parseInt(readSafeGit('git rev-list --count HEAD'), 10);
  const commitCount = Number.isFinite(commitCountRaw) && commitCountRaw > 0 ? commitCountRaw : 1;

  const runNumRaw = Number.parseInt(process.env.GITHUB_RUN_NUMBER || '', 10);
  const runNumber = Number.isFinite(runNumRaw) && runNumRaw > 0 ? runNumRaw : 1;

  const existingCode = readExistingVersionCode();
  const envCodeRaw = Number.parseInt(process.env.ANDROID_VERSION_CODE || '', 10);
  const versionCode =
    Number.isFinite(envCodeRaw) && envCodeRaw > 1
      ? Math.max(envCodeRaw, existingCode + 1, 5)
      : Math.max(5, existingCode + 1, commitCount + runNumber);

  const envName = normalizeVersionName(process.env.ANDROID_VERSION_NAME || '');
  const gitTag = normalizeVersionName(readSafeGit('git describe --tags --abbrev=0'));
  const pkgFallback =
    pkgVersion && pkgVersion !== '0.0.0' ? normalizeVersionName(pkgVersion) : '';
  // Never allow an older git tag (e.g. 1.0.3) to downgrade a newer package.json version (e.g. 1.0.4)
  const preferredPkgOrTag =
    pkgFallback && gitTag
      ? compareSemver(pkgFallback, gitTag) >= 0
        ? pkgFallback
        : gitTag
      : pkgFallback || gitTag;
  const versionName =
    envName && pkgFallback && compareSemver(pkgFallback, envName) > 0 && !process.env.GITHUB_REF_NAME?.startsWith('v')
      ? pkgFallback
      : envName || preferredPkgOrTag || '1.0.4';

  return { existingCode, versionCode, versionName };
}

function patchBuildGradle(existingCode, versionCode, versionName) {
  const groovyPath = path.join('android', 'app', 'build.gradle');
  const ktsPath = path.join('android', 'app', 'build.gradle.kts');
  const safeGroovyName = versionName.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const safeKtsName = versionName.replace(/\\/g, '\\\\').replace(/"/g, '\\"');

  if (fs.existsSync(groovyPath)) {
    let gradle = fs.readFileSync(groovyPath, 'utf8');
    const block = [
      '        // BEGIN SHEHAB_SOULS_VERSIONING',
      `        def resolvedVersionCode = (project.findProperty('versionCode') ?: System.getenv('ANDROID_VERSION_CODE') ?: '${versionCode}').toString().toInteger()`,
      `        def resolvedVersionName = (project.findProperty('versionName') ?: System.getenv('ANDROID_VERSION_NAME') ?: '${safeGroovyName}').toString()`,
      '        versionCode resolvedVersionCode',
      '        versionName resolvedVersionName',
      '        // END SHEHAB_SOULS_VERSIONING',
    ].join('\n');

    const markerRe = /\s*\/\/ BEGIN SHEHAB_SOULS_VERSIONING[\s\S]*?\/\/ END SHEHAB_SOULS_VERSIONING/;
    if (markerRe.test(gradle)) {
      gradle = gradle.replace(markerRe, `\n${block}`);
    } else {
      const hasCode = /^\s*versionCode\s+.+$/m.test(gradle);
      const hasName = /^\s*versionName\s+.+$/m.test(gradle);
      if (!hasCode || !hasName) {
        throw new Error(`Could not locate versionCode/versionName inside ${groovyPath}`);
      }
      gradle = gradle.replace(/^\s*versionCode\s+[^\r\n]+\r?\n?/m, '');
      gradle = gradle.replace(/^\s*versionName\s+.+$/m, block);
    }

    const signingBlock = [
      '    // BEGIN SHEHAB_SOULS_SIGNING',
      '    signingConfigs {',
      '        shehabPersistent {',
      "            def ksPath = (project.findProperty('androidKeystorePath') ?: System.getenv('ANDROID_KEYSTORE_PATH') ?: \"${System.getProperty('user.home')}/.android/debug.keystore\").toString()",
      '            def ksFile = file(ksPath)',
      '            if (ksFile.exists()) {',
      '                storeFile ksFile',
      "                storePassword ((project.findProperty('androidKeystorePassword') ?: System.getenv('ANDROID_KEYSTORE_PASSWORD') ?: 'android').toString())",
      "                keyAlias ((project.findProperty('androidKeyAlias') ?: System.getenv('ANDROID_KEY_ALIAS') ?: 'androiddebugkey').toString())",
      "                keyPassword ((project.findProperty('androidKeyPassword') ?: System.getenv('ANDROID_KEY_PASSWORD') ?: 'android').toString())",
      '            }',
      '        }',
      '        shehabRelease {',
      "            def relPath = (project.findProperty('releaseStoreFile') ?: System.getenv('ANDROID_RELEASE_KEYSTORE_PATH') ?: '').toString()",
      '            if (relPath) {',
      '                def relFile = file(relPath)',
      '                if (relFile.exists()) {',
      '                    storeFile relFile',
      "                    storePassword ((project.findProperty('releaseStorePassword') ?: System.getenv('ANDROID_RELEASE_STORE_PASSWORD') ?: '').toString())",
      "                    keyAlias ((project.findProperty('releaseKeyAlias') ?: System.getenv('ANDROID_RELEASE_KEY_ALIAS') ?: '').toString())",
      "                    keyPassword ((project.findProperty('releaseKeyPassword') ?: System.getenv('ANDROID_RELEASE_KEY_PASSWORD') ?: '').toString())",
      '                }',
      '            }',
      '        }',
      '    }',
      '    // END SHEHAB_SOULS_SIGNING',
    ].join('\n');

    const signingMarkerRe = /\s*\/\/ BEGIN SHEHAB_SOULS_SIGNING[\s\S]*?\/\/ END SHEHAB_SOULS_SIGNING/;
    if (signingMarkerRe.test(gradle)) {
      gradle = gradle.replace(signingMarkerRe, `\n${signingBlock}`);
    } else if (/^\s*buildTypes\s*\{/m.test(gradle)) {
      gradle = gradle.replace(/^\s*buildTypes\s*\{/m, `${signingBlock}\n    buildTypes {`);
    }

    const buildTypeHook = [
      '    // BEGIN SHEHAB_SOULS_SIGNING_ASSIGNMENT',
      '    buildTypes {',
      '        debug {',
      '            if (signingConfigs.shehabPersistent.storeFile != null) {',
      '                signingConfig signingConfigs.shehabPersistent',
      '            }',
      '        }',
      '        release {',
      '            if (signingConfigs.shehabRelease.storeFile != null) {',
      '                signingConfig signingConfigs.shehabRelease',
      '            } else if (signingConfigs.shehabPersistent.storeFile != null) {',
      '                signingConfig signingConfigs.shehabPersistent',
      '            }',
      '        }',
      '    }',
      '    // END SHEHAB_SOULS_SIGNING_ASSIGNMENT',
    ].join('\n');

    const assignMarkerRe = /\s*\/\/ BEGIN SHEHAB_SOULS_SIGNING_ASSIGNMENT[\s\S]*?\/\/ END SHEHAB_SOULS_SIGNING_ASSIGNMENT/;
    if (assignMarkerRe.test(gradle)) {
      gradle = gradle.replace(assignMarkerRe, `\n${buildTypeHook}`);
    } else {
      const androidCloseRe = /^(\s*\}\s*\r?\n\s*(?:repositories|dependencies)\s*\{)/m;
      if (androidCloseRe.test(gradle)) {
        gradle = gradle.replace(androidCloseRe, `${buildTypeHook}\n$1`);
      }
    }

    fs.writeFileSync(groovyPath, gradle, 'utf8');
    console.log(
      `[android-config] Synced ${groovyPath}: versionCode ${existingCode || 'unset'} -> ${versionCode}, versionName=${versionName}`
    );
    return;
  }

  if (fs.existsSync(ktsPath)) {
    let gradleKts = fs.readFileSync(ktsPath, 'utf8');
    const block = [
      '        // BEGIN SHEHAB_SOULS_VERSIONING',
      `        val resolvedVersionCode = (project.findProperty("versionCode")?.toString() ?: System.getenv("ANDROID_VERSION_CODE") ?: "${versionCode}").toInt()`,
      `        val resolvedVersionName = (project.findProperty("versionName")?.toString() ?: System.getenv("ANDROID_VERSION_NAME") ?: "${safeKtsName}")`,
      '        versionCode = resolvedVersionCode',
      '        versionName = resolvedVersionName',
      '        // END SHEHAB_SOULS_VERSIONING',
    ].join('\n');

    const markerRe = /\s*\/\/ BEGIN SHEHAB_SOULS_VERSIONING[\s\S]*?\/\/ END SHEHAB_SOULS_VERSIONING/;
    if (markerRe.test(gradleKts)) {
      gradleKts = gradleKts.replace(markerRe, `\n${block}`);
    } else {
      const hasCode = /^\s*versionCode\s*=\s*.+$/m.test(gradleKts);
      const hasName = /^\s*versionName\s*=\s*.+$/m.test(gradleKts);
      if (!hasCode || !hasName) {
        throw new Error(`Could not locate versionCode/versionName inside ${ktsPath}`);
      }
      gradleKts = gradleKts.replace(/^\s*versionCode\s*=\s*[^\r\n]+\r?\n?/m, '');
      gradleKts = gradleKts.replace(/^\s*versionName\s*=\s*.+$/m, block);
    }

    const ktsSigningBlock = [
      '    // BEGIN SHEHAB_SOULS_SIGNING',
      '    signingConfigs {',
      '        create("shehabPersistent") {',
      '            val ksPath = (project.findProperty("androidKeystorePath")?.toString() ?: System.getenv("ANDROID_KEYSTORE_PATH") ?: "${System.getProperty("user.home")}/.android/debug.keystore")',
      '            val ksFile = file(ksPath)',
      '            if (ksFile.exists()) {',
      '                storeFile = ksFile',
      '                storePassword = (project.findProperty("androidKeystorePassword")?.toString() ?: System.getenv("ANDROID_KEYSTORE_PASSWORD") ?: "android")',
      '                keyAlias = (project.findProperty("androidKeyAlias")?.toString() ?: System.getenv("ANDROID_KEY_ALIAS") ?: "androiddebugkey")',
      '                keyPassword = (project.findProperty("androidKeyPassword")?.toString() ?: System.getenv("ANDROID_KEY_PASSWORD") ?: "android")',
      '            }',
      '        }',
      '        create("shehabRelease") {',
      '            val relPath = (project.findProperty("releaseStoreFile")?.toString() ?: System.getenv("ANDROID_RELEASE_KEYSTORE_PATH") ?: "")',
      '            if (relPath.isNotEmpty()) {',
      '                val relFile = file(relPath)',
      '                if (relFile.exists()) {',
      '                    storeFile = relFile',
      '                    storePassword = (project.findProperty("releaseStorePassword")?.toString() ?: System.getenv("ANDROID_RELEASE_STORE_PASSWORD") ?: "")',
      '                    keyAlias = (project.findProperty("releaseKeyAlias")?.toString() ?: System.getenv("ANDROID_RELEASE_KEY_ALIAS") ?: "")',
      '                    keyPassword = (project.findProperty("releaseKeyPassword")?.toString() ?: System.getenv("ANDROID_RELEASE_KEY_PASSWORD") ?: "")',
      '                }',
      '            }',
      '        }',
      '    }',
      '    // END SHEHAB_SOULS_SIGNING',
    ].join('\n');

    const ktsSigningMarkerRe = /\s*\/\/ BEGIN SHEHAB_SOULS_SIGNING[\s\S]*?\/\/ END SHEHAB_SOULS_SIGNING/;
    if (ktsSigningMarkerRe.test(gradleKts)) {
      gradleKts = gradleKts.replace(ktsSigningMarkerRe, `\n${ktsSigningBlock}`);
    } else if (/^\s*buildTypes\s*\{/m.test(gradleKts)) {
      gradleKts = gradleKts.replace(/^\s*buildTypes\s*\{/m, `${ktsSigningBlock}\n    buildTypes {`);
    }

    fs.writeFileSync(ktsPath, gradleKts, 'utf8');
    console.log(
      `[android-config] Synced ${ktsPath}: versionCode ${existingCode || 'unset'} -> ${versionCode}, versionName=${versionName}`
    );
    return;
  }

  throw new Error('Neither android/app/build.gradle nor android/app/build.gradle.kts was found.');
}

function patchManifest() {
  const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!fs.existsSync(manifestPath)) return;
  let xml = fs.readFileSync(manifestPath, 'utf8');
  if (xml.includes('android:screenOrientation=')) {
    xml = xml.replace(
      /android:screenOrientation="[^"]*"/g,
      'android:screenOrientation="sensorLandscape"'
    );
  } else {
    xml = xml.replace(
      /(<activity[^>]*android:name="[^"]*MainActivity"[^>]*)/,
      '$1\n            android:screenOrientation="sensorLandscape"'
    );
  }
  fs.writeFileSync(manifestPath, xml, 'utf8');
}

function patchStyles() {
  const stylesPath = path.join('android', 'app', 'src', 'main', 'res', 'values', 'styles.xml');
  if (!fs.existsSync(stylesPath)) return;
  let sxml = fs.readFileSync(stylesPath, 'utf8');
  if (!sxml.includes('android:windowFullscreen')) {
    sxml = sxml.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      '$1\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowContentOverlay">@null</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>'
    );
    fs.writeFileSync(stylesPath, sxml, 'utf8');
  }
}

function patchAndroidIcons() {
  const resRoot = path.join('android', 'app', 'src', 'main', 'res');
  if (!fs.existsSync(resRoot)) return;

  const fullIcon = path.resolve('public', 'icon.png');
  const fgIcon = path.resolve('public', 'icon-foreground.png');
  const bgIcon = path.resolve('public', 'icon-background.png');

  // Remove stale default WebP launcher assets so Android never prefers old icons
  const densities = [
    { dir: 'mipmap-mdpi', launcher: 48, adaptive: 108 },
    { dir: 'mipmap-hdpi', launcher: 72, adaptive: 162 },
    { dir: 'mipmap-xhdpi', launcher: 96, adaptive: 216 },
    { dir: 'mipmap-xxhdpi', launcher: 144, adaptive: 324 },
    { dir: 'mipmap-xxxhdpi', launcher: 192, adaptive: 432 },
  ];

  for (const { dir } of densities) {
    const outDir = path.join(resRoot, dir);
    if (!fs.existsSync(outDir)) continue;
    for (const stale of ['ic_launcher.webp', 'ic_launcher_round.webp', 'ic_launcher_foreground.webp']) {
      const p = path.join(outDir, stale);
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  }

  // Adaptive Icon background color + v26 descriptors
  const valuesDir = path.join(resRoot, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  fs.writeFileSync(
    path.join(valuesDir, 'ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0B1018</color>\n</resources>\n',
    'utf8'
  );

  const anydpiDir = path.join(resRoot, 'mipmap-anydpi-v26');
  fs.mkdirSync(anydpiDir, { recursive: true });
  const adaptiveXml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">',
    '    <background android:drawable="@mipmap/ic_launcher_background" />',
    '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />',
    '</adaptive-icon>',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher.xml'), adaptiveXml, 'utf8');
  fs.writeFileSync(path.join(anydpiDir, 'ic_launcher_round.xml'), adaptiveXml, 'utf8');

  if (!fs.existsSync(fullIcon)) return;

  let hasConvert = false;
  try {
    execFileSync('convert', ['-version'], { stdio: 'ignore' });
    hasConvert = true;
  } catch {
    hasConvert = false;
  }

  if (!hasConvert) {
    console.log('[android-config] Updated adaptive icon XMLs; ImageMagick not found for local mipmap PNG resize (CI will generate mipmap PNGs).');
    return;
  }

  for (const { dir, launcher, adaptive } of densities) {
    const outDir = path.join(resRoot, dir);
    fs.mkdirSync(outDir, { recursive: true });
    execFileSync('convert', [fullIcon, '-resize', `${launcher}x${launcher}`, '-strip', path.join(outDir, 'ic_launcher.png')]);
    execFileSync('convert', [fullIcon, '-resize', `${launcher}x${launcher}`, '-strip', path.join(outDir, 'ic_launcher_round.png')]);
    execFileSync('convert', [
      fs.existsSync(fgIcon) ? fgIcon : fullIcon,
      '-resize',
      `${adaptive}x${adaptive}`,
      '-strip',
      path.join(outDir, 'ic_launcher_foreground.png'),
    ]);
    execFileSync('convert', [
      fs.existsSync(bgIcon) ? bgIcon : fullIcon,
      '-resize',
      `${adaptive}x${adaptive}`,
      '-strip',
      path.join(outDir, 'ic_launcher_background.png'),
    ]);
  }
  console.log('[android-config] Synced adaptive & legacy launcher mipmaps from public/icon*.png');
}

function patchMainActivity() {
  const mainActPath = path.join(
    'android',
    'app',
    'src',
    'main',
    'java',
    'com',
    'shehab',
    'souls',
    'MainActivity.java'
  );
  if (!fs.existsSync(mainActPath)) return;
  const immersiveMain = [
    'package com.shehab.souls;',
    '',
    'import android.os.Build;',
    'import android.os.Bundle;',
    'import android.view.View;',
    'import android.view.WindowManager;',
    'import androidx.core.view.WindowCompat;',
    'import androidx.core.view.WindowInsetsCompat;',
    'import androidx.core.view.WindowInsetsControllerCompat;',
    'import com.getcapacitor.BridgeActivity;',
    '',
    'public class MainActivity extends BridgeActivity {',
    '    @Override',
    '    protected void onCreate(Bundle savedInstanceState) {',
    '        super.onCreate(savedInstanceState);',
    '        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {',
    '            getWindow().getAttributes().layoutInDisplayCutoutMode =',
    '                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;',
    '        }',
    '        applyImmersiveFullscreen();',
    '    }',
    '',
    '    @Override',
    '    public void onWindowFocusChanged(boolean hasFocus) {',
    '        super.onWindowFocusChanged(hasFocus);',
    '        if (hasFocus) {',
    '            applyImmersiveFullscreen();',
    '        }',
    '    }',
    '',
    '    private void applyImmersiveFullscreen() {',
    '        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);',
    '        WindowInsetsControllerCompat controller =',
    '            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());',
    '        if (controller != null) {',
    '            controller.hide(WindowInsetsCompat.Type.systemBars());',
    '            controller.setSystemBarsBehavior(',
    '                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE',
    '            );',
    '        }',
    '        getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);',
    '        getWindow().getDecorView().setSystemUiVisibility(',
    '            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY',
    '                | View.SYSTEM_UI_FLAG_FULLSCREEN',
    '                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION',
    '                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN',
    '                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION',
    '                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE',
    '        );',
    '    }',
    '}',
  ].join('\n');
  fs.writeFileSync(mainActPath, immersiveMain, 'utf8');
}

if (!fs.existsSync('android')) {
  console.log('[android-config] android/ directory not found yet (Capacitor adds this during CI build). Skipping sync.');
  process.exit(0);
}

const { existingCode, versionCode, versionName } = resolveVersionMeta();
patchManifest();
patchStyles();
patchAndroidIcons();
patchMainActivity();
patchBuildGradle(existingCode, versionCode, versionName);
