import assert from 'node:assert/strict';
import test from 'node:test';
import { twitchRunSummary } from '../src/services/twitch-run-summary.js';

const location = { account: 'voidtideus', guildId: '100000000000000001', channelId: '100000000000000002', messageId: '100000000000000003', cooldownMinutes: 5 };

test('Twitch run summaries distinguish a successful check from actual Discord delivery', () => {
  assert.match(twitchRunSummary({ status: 'offline' }), /NO LIVE STREAM DETECTED/);
  assert.match(twitchRunSummary({ status: 'duplicate' }), /ALREADY ANNOUNCED/);
  assert.match(twitchRunSummary({ status: 'cooldown' }), /WAITING FOR COOLDOWN/);
  assert.match(twitchRunSummary({ status: 'disabled' }), /no live check ran/);
  assert.match(twitchRunSummary({ status: 'posted' }), /DISCORD MESSAGE SENT/);
  assert.match(twitchRunSummary({ status: 'failed' }), /delivery was not confirmed/);
  assert.match(twitchRunSummary({}), /CHECK FAILED/);
});

test('delivery and duplicate summaries link to the actual Discord destination and message', () => {
  for (const status of ['posted', 'duplicate']) {
    const report = twitchRunSummary({ status, ...location });
    assert.ok(report.includes('https://discord.com/channels/100000000000000001/100000000000000002/100000000000000003'));
    assert.ok(report.includes('https://www.twitch.tv/voidtideus'));
    assert.match(report, /Configured cooldown: 5 minute/);
    assert.match(report, /Streams between actual runs can be missed/);
  }
});

test('run reports never serialize credentials, raw errors or unsafe links', () => {
  const report = twitchRunSummary({ status: 'failed', ...location, token: 'fake-private-token', error: new Error('fake-secret-body'),
    environment: { DISCORD_TOKEN: 'fake-env-token' }, providerResponse: { access_token: 'fake-oauth-token' } });
  for (const secret of ['fake-private-token', 'fake-secret-body', 'fake-env-token', 'fake-oauth-token']) assert.equal(report.includes(secret), false);
  const unsafe = twitchRunSummary({ status: 'posted', account: '[bad](https://attacker.example)', guildId: '../../bad', channelId: 'bad', messageId: 'bad' });
  assert.equal(unsafe.includes('attacker.example'), false); assert.equal(unsafe.includes('discord.com/channels'), false);
});
