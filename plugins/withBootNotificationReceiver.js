const fs = require('node:fs');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

const RECEIVER_CLASS = 'LedgerBootReceiver';

const RECEIVER_SOURCE = `package com.personal.ledger

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Bundle
import expo.modules.notifications.service.delegates.FirebaseMessagingDelegate

class LedgerBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    if (
      action == Intent.ACTION_BOOT_COMPLETED ||
      action == Intent.ACTION_REBOOT ||
      action == Intent.ACTION_MY_PACKAGE_REPLACED ||
      action == "android.intent.action.QUICKBOOT_POWERON" ||
      action == "com.htc.intent.action.QUICKBOOT_POWERON"
    ) {
      try {
        val bundle = Bundle().apply {
          putString("actionIdentifier", "ledger.boot_repost")
        }
        FirebaseMessagingDelegate.runTaskManagerTasks(context.applicationContext, bundle)
      } catch (_: Throwable) {
      }
    }
  }
}
`;

function withBootNotificationReceiver(config) {
  config = withDangerousMod(config, [
    'android',
    async (modConfig) => {
      const pkg = modConfig.android?.package || 'com.personal.ledger';
      const pkgPath = pkg.replace(/\./g, path.sep);
      const targetDir = path.join(
        modConfig.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'java',
        pkgPath
      );
      fs.mkdirSync(targetDir, { recursive: true });
      const content = RECEIVER_SOURCE.replace('package com.personal.ledger', `package ${pkg}`);
      fs.writeFileSync(path.join(targetDir, `${RECEIVER_CLASS}.kt`), content, 'utf8');
      return modConfig;
    },
  ]);

  config = withAndroidManifest(config, (modConfig) => {
    const app = modConfig.modResults.manifest.application?.[0];
    if (!app) {
      return modConfig;
    }

    app.receiver = app.receiver || [];
    const receiverName = `.${RECEIVER_CLASS}`;
    const alreadyExists = app.receiver.some((r) => r.$?.['android:name'] === receiverName);

    if (!alreadyExists) {
      app.receiver.push({
        $: {
          'android:name': receiverName,
          'android:enabled': 'true',
          'android:exported': 'false',
        },
        'intent-filter': [
          {
            action: [
              { $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } },
              { $: { 'android:name': 'android.intent.action.REBOOT' } },
              { $: { 'android:name': 'android.intent.action.QUICKBOOT_POWERON' } },
              { $: { 'android:name': 'com.htc.intent.action.QUICKBOOT_POWERON' } },
              { $: { 'android:name': 'android.intent.action.MY_PACKAGE_REPLACED' } },
            ],
          },
        ],
      });
    }

    return modConfig;
  });

  return config;
}

module.exports = withBootNotificationReceiver;
