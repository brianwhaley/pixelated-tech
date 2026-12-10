export function GET() {
	return new Response('OK', {
		status: 200,
		headers: {
			'Cache-Control': 'private, no-store, no-cache, max-age=0, s-maxage=0, must-revalidate',
			'Content-Type': 'text/plain; charset=utf-8',
			'Pragma': 'no-cache',
			'Expires': '0',
		},
	});
}
