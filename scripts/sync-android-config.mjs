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
  const bumpedMinCode = existingCode > 0 ? existingCode + 1 : 4;
  const versionCode =
    Number.isFinite(envCodeRaw) && envCodeRaw > 1
      ? Math.max(envCodeRaw, existingCode > 0 ? existingCode + 1 : envCodeRaw)
      : Math.max(bumpedMinCode, commitCount + runNumber);

  const envName = normalizeVersionName(process.env.ANDROID_VERSION_NAME || '');
  const gitTag = normalizeVersionName(readSafeGit('git describe --tags --abbrev=0'));
  const pkgFallback =
    pkgVersion && pkgVersion !== '0.0.0' ? normalizeVersionName(pkgVersion) : '';
  const versionName = envName || pkgFallback || gitTag || '1.0.4';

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
