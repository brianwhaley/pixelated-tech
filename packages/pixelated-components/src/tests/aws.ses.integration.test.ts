import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pixelatedConfig } from '../test/test-data';

const sendMock = vi.hoisted(() => vi.fn());
const commands = vi.hoisted(() => ({
	CreateEmailIdentityCommand: vi.fn(function(this: any, input: any) { this.input = input; }),
	GetEmailIdentityCommand: vi.fn(function(this: any, input: any) { this.input = input; }),
	SendEmailCommand: vi.fn(function(this: any, input: any) { this.input = input; }),
}));
let clientConfig: any;

vi.mock('@aws-sdk/client-sesv2', () => ({
	SESv2Client: vi.fn(function(config: any) { clientConfig = config; return { send: sendMock }; }),
	DkimSigningKeyLength: { RSA_2048_BIT: 'RSA_2048_BIT' },
	...commands,
}));

vi.mock('../components/config/config', () => ({
	getFullPixelatedConfig: () => ({ integrations: { aws: pixelatedConfig.integrations?.aws } }),
}));

import { createSesEmailIdentity, getSesEmailIdentity, sendSesMail } from '../components/integrations/aws.ses.integration';

describe('aws ses integration', () => {
	beforeEach(() => {
		sendMock.mockReset();
		Object.values(commands).forEach((command) => command.mockClear());
		clientConfig = undefined;
	});

	it('gets an SES email identity', async () => {
		sendMock.mockResolvedValueOnce({ VerificationStatus: 'SUCCESS' });

		await getSesEmailIdentity('us-east-1', 'example.com');

		expect(commands.GetEmailIdentityCommand).toHaveBeenCalledWith({ EmailIdentity: 'example.com' });
		expect(clientConfig).toMatchObject({ region: 'us-east-1' });
		expect(clientConfig.credentials).toMatchObject({
			accessKeyId: pixelatedConfig.integrations?.aws?.access_key_id,
			secretAccessKey: pixelatedConfig.integrations?.aws?.secret_access_key,
			sessionToken: pixelatedConfig.integrations?.aws?.session_token,
		});
	});

	it('creates an SES email identity with easy DKIM 2048', async () => {
		sendMock.mockResolvedValueOnce({});

		await createSesEmailIdentity('us-east-1', 'example.com');

		expect(commands.CreateEmailIdentityCommand).toHaveBeenCalledWith({
			EmailIdentity: 'example.com',
			DkimSigningAttributes: { NextSigningKeyLength: 'RSA_2048_BIT' },
		});
	});

	it('sends through SES with the verified platform sender and reply-to envelope', async () => {
		sendMock.mockResolvedValueOnce({ MessageId: 'message-1' });

		await expect(sendSesMail({
			from: 'brian@pixelated.tech',
			to: 'recipient@example.com',
			subject: 'Subject',
			text: 'Body',
		})).resolves.toMatchObject({ hasSesConfig: true, info: { MessageId: 'message-1' } });

		expect(commands.SendEmailCommand).toHaveBeenCalledWith({
			FromEmailAddress: 'info@pixelated.tech',
			Destination: { ToAddresses: ['recipient@example.com'], CcAddresses: undefined, BccAddresses: undefined },
			ReplyToAddresses: ['brian@pixelated.tech'],
			Content: { Simple: {
				Subject: { Data: 'Subject' },
				Body: { Text: { Data: 'Body' }, Html: undefined },
				Attachments: undefined,
			} },
		});
	});

	it('maps attachment content into the SES envelope', async () => {
		sendMock.mockResolvedValueOnce({ MessageId: 'message-2' });

		await sendSesMail({
			to: 'recipient@example.com',
			subject: 'Invoice',
			text: 'Attached',
			attachments: [{ filename: 'invoice.pdf', content: Buffer.from('pdf'), contentType: 'application/pdf' }],
		});

		expect(commands.SendEmailCommand).toHaveBeenCalledWith(expect.objectContaining({
			Content: { Simple: expect.objectContaining({
				Attachments: [{
					FileName: 'invoice.pdf',
					RawContent: Buffer.from('pdf'),
					ContentType: 'application/pdf',
					ContentDisposition: 'ATTACHMENT',
					ContentTransferEncoding: 'BASE64',
				}],
			}) },
		}));
	});

});
