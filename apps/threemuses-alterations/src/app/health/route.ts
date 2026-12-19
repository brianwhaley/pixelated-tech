import { getHealthCheck } from '@pixelated-tech/components/server';

export function GET() {
	return getHealthCheck();
}
