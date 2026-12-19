import assert from 'node:assert/strict';
import test from 'node:test';
import { S3Client } from '@aws-sdk/client-s3';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { SESClient } from '@aws-sdk/client-ses';

const { handler, isDeliveryStatusMessage, summarizeDeliveryStatus } = await import('./src/index.mjs');

test('ignores an event without an SES record', async () => {
	const response = await handler({});

	assert.equal(response, undefined);
});

test('recognizes delivery-status reports addressed to the relay', () => {
	const rawEmail = [
		'Content-Type: multipart/report; report-type="delivery-status"',
		'',
		'Content-Type: message/delivery-status',
		'',
		'Final-Recipient: rfc822; manningmetalworks@gmail.com',
		'Action: failed',
		'Diagnostic-Code: SMTP; 552 message blocked for potential security issue'
	].join('\r\n');

	assert.equal(isDeliveryStatusMessage(rawEmail, ['relay@forwarding.pixelated.tech']), true);
	assert.deepEqual(summarizeDeliveryStatus(rawEmail), {
		finalRecipient: 'manningmetalworks@gmail.com',
		deliveryStatus: 'rejected',
		smtpStatus: '552'
	});
});

test('does not classify a delivery-status report for a tenant recipient as a relay report', () => {
	const rawEmail = 'Content-Type: message/delivery-status\r\n';

	assert.equal(isDeliveryStatusMessage(rawEmail, ['info@manningmetalworks.com']), false);
});

test('repairs an unquoted attachment filename containing @ before forwarding', async (t) => {
	const sentCommands = [];
	t.mock.method(S3Client.prototype, 'send', async (command) => {
		if (command.input.Key) return { Body: { transformToString: async () => 'Content-Disposition: attachment; filename=23abc@pc27.png\r\n\r\nbody' } };
		return {};
	});
	t.mock.method(DynamoDBDocumentClient.prototype, 'send', async (command) => (
		command.input.Key.recipient === '@example.com' ? { Item: { targetEmail: 'target@example.com' } } : {}
	));
	t.mock.method(SESClient.prototype, 'send', async (command) => {
		sentCommands.push(command);
	});

	await handler({
		Records: [{
			ses: {
				mail: { messageId: 'message-id' },
				receipt: { recipients: ['web@example.com'] }
			}
		}]
	});

	assert.equal(sentCommands.length, 1);
	assert.match(Buffer.from(sentCommands[0].input.RawMessage.Data).toString(), /filename="23abc@pc27\.png"/);
});

test('forwards to every destination in a DynamoDB list', async (t) => {
	const sentCommands = [];
	t.mock.method(S3Client.prototype, 'send', async (command) => {
		if (command.input.Key) return { Body: { transformToString: async () => 'From: sender@example.com\r\n\r\nbody' } };
		return {};
	});
	t.mock.method(DynamoDBDocumentClient.prototype, 'send', async (command) => (
		command.input.Key.recipient === 'web@example.com'
			? { Item: { targetEmail: ['one@example.com', 'two@example.com'] } }
			: {}
	));
	t.mock.method(SESClient.prototype, 'send', async (command) => {
		sentCommands.push(command);
	});

	await handler({
		Records: [{
			ses: {
				mail: { messageId: 'message-id' },
				receipt: { recipients: ['web@example.com'] }
			}
		}]
	});

	assert.deepEqual(sentCommands[0].input.Destinations, ['one@example.com', 'two@example.com']);
});

test('keeps a scalar destination compatible for oversized-message alerts', async (t) => {
	const sentCommands = [];
	t.mock.method(S3Client.prototype, 'send', async (command) => (
		command.input.Key
			? { ContentLength: 11 * 1024 * 1024, Body: { transformToString: async () => '' } }
			: {}
	));
	t.mock.method(DynamoDBDocumentClient.prototype, 'send', async (command) => (
		command.input.Key.recipient === 'web@example.com' ? { Item: { targetEmail: 'one@example.com' } } : {}
	));
	t.mock.method(SESClient.prototype, 'send', async (command) => {
		sentCommands.push(command);
	});

	await handler({
		Records: [{
			ses: {
				mail: { messageId: 'message-id', commonHeaders: { from: ['sender@example.com'], subject: 'subject' } },
				receipt: { recipients: ['web@example.com'] }
			}
		}]
	});

	assert.deepEqual(sentCommands[0].input.Destination.ToAddresses, ['one@example.com']);
});