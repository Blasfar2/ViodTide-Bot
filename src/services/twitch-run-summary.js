const explanations = {
  disabled: ['DISABLED — no live check ran', 'Set the repository variable VOIDTIDE_OFFLINE_TWITCH_ENABLED to true after configuration.'],
  offline: ['NO LIVE STREAM DETECTED — nothing sent', 'Twitch returned no live stream for this login at the time of this check. Verify the login and test while the public stream is live.'],
  duplicate: ['ALREADY ANNOUNCED — no repeat sent', 'The same stream already has a bot-owned announcement in the configured channel. Open the existing message below.'],
  cooldown: ['WAITING FOR COOLDOWN — nothing new sent', 'A recent Twitch alert is inside the configured cooldown. A later check can retry.'],
  posted: ['DISCORD MESSAGE SENT', 'Discord accepted the live announcement. Open the message below to verify its destination.'],
  failed: ['CHECK FAILED — delivery was not confirmed', 'Open the notifier step and inspect its safe error message. A failed or green workflow by itself does not prove a message was delivered.'],
};
const id = (value) => typeof value === 'string' && /^[1-9]\d{16,19}$/.test(value);

/** Explicit allowlist: never serialize environment, tokens, provider bodies or raw errors. */
export function twitchRunSummary(result = {}) {
  const [title, explanation] = explanations[result.status] ?? explanations.failed;
  const lines = [`## Twitch alert result: ${title}`, '', explanation, ''];
  if (typeof result.account === 'string' && /^[a-z0-9_]{1,25}$/.test(result.account)) lines.push(`- Twitch account: [${result.account}](https://www.twitch.tv/${result.account})`);
  if (Number.isInteger(result.cooldownMinutes) && result.cooldownMinutes >= 1 && result.cooldownMinutes <= 1440) lines.push(`- Configured cooldown: ${result.cooldownMinutes} minute(s)`);
  if (id(result.guildId) && id(result.channelId)) {
    const destination = `https://discord.com/channels/${result.guildId}/${result.channelId}`;
    lines.push(`- Configured destination: [Open Discord channel](${destination})`);
    if (id(result.messageId)) lines.push(`- Announcement: [Open Discord message](${destination}/${result.messageId})`);
  }
  lines.push('', '**Scheduling:** GitHub cron is best effort. A five-minute cron expression does not guarantee a check every five minutes. Streams between actual runs can be missed.', '');
  return lines.join('\n');
}
