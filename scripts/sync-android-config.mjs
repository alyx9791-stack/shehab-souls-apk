import { execSync } from 'node:child_process';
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

function resolveVersionMeta() {
  const pkgPath = path.resolve('package.json');
  const pkgVersion = fs.existsSync(pkgPath)
    ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version
    : '';

  const commitCountRaw = Number.parseInt(readSafeGit('git rev-list --count HEAD'), 10);
  const commitCount = Number.isFinite(commitCountRaw) && commitCountRaw > 0 ? commitCountRaw : 1;

  const runNumRaw = Number.parseInt(process.env.GITHUB_RUN_NUMBER || '', 10);
  const runNumber = Number.isFinite(runNumRaw) && runNumRaw > 0 ? runNumRaw : 1;

  const envCodeRaw = Number.parseInt(process.env.ANDROID_VERSION_CODE || '', 10);
  // Guarantee strictly > 1 so versionCode is never stuck at 1
  const versionCode =
    Number.isFinite(envCodeRaw) && envCodeRaw > 1
      ? envCodeRaw
      : Math.max(2, commitCount + runNumber);

  const envName = normalizeVersionName(process.env.ANDROID_VERSION_NAME || '');
  const gitTag = normalizeVersionName(readSafeGit('git describe --tags --abbrev=0'));
  const pkgFallback =
    pkgVersion && pkgVersion !== '0.0.0' ? normalizeVersionName(pkgVersion) : '';
  const versionName = envName || gitTag || pkgFallback || `1.0.${commitCount}`;

  return { versionCode, versionName };
}

function patchBuildGradle(versionCode, versionName) {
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
    console.log(`[android-config] Synced ${groovyPath}: versionCode=${versionCode}, versionName=${versionName}`);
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
    console.log(`[android-config] Synced ${ktsPath}: versionCode=${versionCode}, versionName=${versionName}`);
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

const { versionCode, versionName } = resolveVersionMeta();
patchManifest();
patchStyles();
patchMainActivity();
patchBuildGradle(versionCode, versionName);
