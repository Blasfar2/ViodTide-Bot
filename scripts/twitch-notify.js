import { fileURLToPath, URL } from 'node:url';
import { appendFile } from 'node:fs/promises';
import dotenv from 'dotenv';
import { ConfigError } from '../src/config/env.js';
import { UserError } from '../src/services/management-utils.js';
import { createLogger } from '../src/services/logger.js';
import { notifyOfflineTwitch } from '../src/services/offline-twitch.js';
import { twitchRunSummary } from '../src/services/twitch-run-summary.js';

const logger = createLogger();
let result = { status: 'failed' };
try {
  const loaded = dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
  if (loaded.error && loaded.error.code !== 'ENOENT') throw new ConfigError('Could not read the local .env file.');
  const { status } = await notifyOfflineTwitch({ onResult: (value) => { result = value; } });
  const messages = { disabled: 'Offline Twitch alerts are disabled. Enable only after configuring GitHub Actions secrets and variables.',
    offline: 'Twitch is offline. No alert sent.', duplicate: 'This stream was already announced. No duplicate sent.',
    cooldown: 'Twitch alert cooldown active. The next scheduled run can retry.', posted: 'Twitch live alert posted as VOIDTIDE Bot.' };
  logger.info(messages[status]);
} catch (error) {
  if (error instanceof ConfigError || error instanceof UserError) logger.error(error.message);
  else logger.error('Twitch notifier failed. Check Actions secrets, provider access and Discord channel permissions; request details are withheld.', error);
  process.exitCode = 1;
} finally {
  if (process.env.GITHUB_STEP_SUMMARY) {
    try { await appendFile(process.env.GITHUB_STEP_SUMMARY, twitchRunSummary(result)); }
    catch (error) { logger.error('Could not write the run summary. Check the notifier log for its result.', error); }
  }
}
