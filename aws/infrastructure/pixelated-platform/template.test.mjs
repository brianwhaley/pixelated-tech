import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { strict as assert } from "node:assert";

const templateNames = [
	"template-us-east-1.yaml",
	"template-us-east-1-import.yaml",
	"template-us-east-1-budget-import.yaml",
];

test("declares foundational GuardDuty in every platform template", async () => {
	for (const templateName of templateNames) {
		const template = await readFile(new URL(`./${templateName}`, import.meta.url), "utf8");
		assert.match(template, /GuardDutyDetector:/, `${templateName} must declare GuardDuty`);
		assert.match(template, /Type: AWS::GuardDuty::Detector/, `${templateName} must use the GuardDuty detector resource`);
		assert.match(template, /Enable: true/, `${templateName} must enable foundational GuardDuty`);
		assert.match(template, /FindingPublishingFrequency: FIFTEEN_MINUTES/, `${templateName} must publish findings every fifteen minutes`);
		assert.match(template, /Name: S3_DATA_EVENTS\s+Status: DISABLED/, `${templateName} must leave S3 protection disabled`);
		assert.match(template, /Name: LAMBDA_NETWORK_LOGS\s+Status: DISABLED/, `${templateName} must leave Lambda network logs disabled`);
	}
});
